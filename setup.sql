-- Qasmi Quran Academy: Supabase > SQL Editor mein ISE POORA paste karke ek baar Run karein

-- ===== Staff & access =====
create table staff(
  user_id uuid primary key references auth.users on delete cascade,
  email text unique not null, name text, post text,
  access text not null default 'teacher' check (access in ('owner','admin','teacher')),
  fees_access text not null default 'none' check (fees_access in ('none','view','edit')),
  created_at timestamptz default now());
create function is_owner() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from staff where user_id=auth.uid() and access='owner') $$;
create function is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from staff where user_id=auth.uid() and access in ('owner','admin')) $$;
create function is_teacher() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from staff where user_id=auth.uid()) $$;
create function fees_level() returns text language sql stable security definer set search_path=public as $$
  select case when access in ('owner','admin') then 'edit' else fees_access end from staff where user_id=auth.uid() $$;
alter table staff enable row level security;
create policy "staff read" on staff for select using (user_id=auth.uid() or is_admin());
create policy "owner write" on staff for all using (is_owner()) with check (is_owner());

-- ===== Core tables =====
create table classes(id uuid primary key default gen_random_uuid(), name text not null unique, sort int not null default 0);
insert into classes(name,sort) values ('Urdu - Beginner',1),('Urdu - Advanced',2),('Arabic - Beginner',3),('Arabic - Advanced',4);
create table students(
  id uuid primary key default gen_random_uuid(), name text not null, class text not null, subject text,
  roll int, father_name text, phone text, address text, photo_url text,
  status text not null default 'active' check (status in ('active','left','passout')),
  created_at timestamptz default now());
create unique index students_roll_uq on students(roll) where roll is not null;
create table student_attendance(id uuid primary key default gen_random_uuid(), student_id uuid references students on delete cascade, date date not null, status text not null check (status in ('P','A','L')), unique(student_id,date));
create table teachers(id uuid primary key default gen_random_uuid(), name text not null, subject text, qualification text, photo_url text, phone text, show_public boolean default true, created_at timestamptz default now());
create table notices(id uuid primary key default gen_random_uuid(), title text not null, body text, date date default current_date, created_at timestamptz default now());
create table gallery(id uuid primary key default gen_random_uuid(), url text not null, caption text, created_at timestamptz default now());
create table site_settings(key text primary key, value text, updated_at timestamptz default now());

-- ===== Fees =====
create table accounts(student_id uuid primary key references students on delete cascade, monthly_amount numeric(12,2) not null default 0, start_month date);
create table ledger(
  id uuid primary key default gen_random_uuid(), student_id uuid not null references students on delete cascade,
  kind text not null check (kind in ('charge','payment','discount')), amount numeric(12,2) not null check (amount>0),
  month date, paid_on date default current_date, note text, auto boolean not null default false, created_at timestamptz default now());
create unique index ledger_auto_uq on ledger(student_id,month) where auto;
create index ledger_sid on ledger(student_id);

-- ===== Security (RLS) =====
alter table classes enable row level security; alter table students enable row level security;
alter table student_attendance enable row level security; alter table teachers enable row level security;
alter table notices enable row level security; alter table gallery enable row level security;
alter table site_settings enable row level security; alter table accounts enable row level security; alter table ledger enable row level security;
create policy "staff read" on classes for select using (is_teacher());
create policy "admin write" on classes for all using (is_admin()) with check (is_admin());
create policy "teacher read" on students for select using (is_teacher());
create policy "admin write" on students for all using (is_admin()) with check (is_admin());
create policy "teacher all" on student_attendance for all using (is_teacher()) with check (is_teacher());
create policy "admin all" on teachers for all using (is_admin()) with check (is_admin());
create policy "public read" on notices for select using (true);
create policy "teacher write" on notices for all using (is_teacher()) with check (is_teacher());
create policy "public read" on gallery for select using (true);
create policy "admin write" on gallery for all using (is_admin()) with check (is_admin());
create policy "public read" on site_settings for select using (true);
create policy "admin write" on site_settings for all using (is_admin()) with check (is_admin());
create policy "fees read" on accounts for select using (coalesce(fees_level(),'none') in ('view','edit'));
create policy "fees write" on accounts for all using (fees_level()='edit') with check (fees_level()='edit');
create policy "fees read" on ledger for select using (coalesce(fees_level(),'none') in ('view','edit'));
create policy "fees insert" on ledger for insert with check (fees_level()='edit' and not auto);
create policy "fees update" on ledger for update using (fees_level()='edit' and not auto) with check (fees_level()='edit' and not auto);
create policy "fees delete" on ledger for delete using (fees_level()='edit' and not auto);

-- Website par sirf safe teacher info (phone nahi)
create view teachers_public as select id,name,subject,qualification,photo_url from teachers where show_public;
grant select on teachers_public to anon, authenticated;

-- ===== Auto monthly fee: har mahine ki 1 tarikh ko judti hai =====
create or replace function run_accrual() returns int language plpgsql security definer set search_path=public as $$
declare td date := (now() at time zone 'Asia/Kolkata')::date; r record; m date; c int; n int := 0;
begin
  if auth.uid() is not null and coalesce(fees_level(),'none')='none' then raise exception 'no access'; end if;
  for r in select a.*, s.status st from accounts a join students s on s.id=a.student_id
           where a.monthly_amount>0 and a.start_month is not null and s.status='active' loop
    m := date_trunc('month', r.start_month)::date;
    while m <= td loop
      insert into ledger(student_id,kind,amount,month,note,auto) values (r.student_id,'charge',r.monthly_amount,m,'Monthly (auto)',true) on conflict do nothing;
      get diagnostics c = row_count; n := n + c; m := (m + interval '1 month')::date;
    end loop;
  end loop;
  return n;
end $$;
revoke execute on function run_accrual() from public, anon; grant execute on function run_accrual() to authenticated;

create or replace function balances() returns table(sid uuid, charged numeric, paid numeric, discounted numeric, monthly numeric)
language sql stable security definer set search_path=public as $$
  select s.id,
    coalesce(sum(l.amount) filter (where l.kind='charge'),0), coalesce(sum(l.amount) filter (where l.kind='payment'),0),
    coalesce(sum(l.amount) filter (where l.kind='discount'),0), max(a.monthly_amount)
  from students s left join ledger l on l.student_id=s.id left join accounts a on a.student_id=s.id
  where coalesce(fees_level(),'none')<>'none' group by s.id $$;
revoke execute on function balances() from public, anon; grant execute on function balances() to authenticated;

-- ===== Parents: Roll no + phone se fee/hazri dekhein =====
create table fee_attempts(id bigserial primary key, roll int, ok boolean not null, at timestamptz not null default now());
alter table fee_attempts enable row level security;
create or replace function fee_lookup(r int, ph text) returns json language plpgsql security definer set search_path=public as $$
declare s students; p text; fails int; res json;
begin
  p := right(regexp_replace(coalesce(ph,''),'\D','','g'),10);
  if r is null or length(p)<10 then return json_build_object('error','bad'); end if;
  select count(*) into fails from fee_attempts where roll=r and not ok and at>now()-interval '15 minutes';
  if fails>=8 then return json_build_object('error','locked'); end if;
  select * into s from students where roll=r;
  insert into fee_attempts(roll,ok) values (r, found and right(regexp_replace(coalesce(s.phone,''),'\D','','g'),10)=p);
  delete from fee_attempts where at<now()-interval '2 days';
  if not found or right(regexp_replace(coalesce(s.phone,''),'\D','','g'),10)<>p then return json_build_object('error','nomatch'); end if;
  begin perform run_accrual(); exception when others then null; end;
  return json_build_object('name',s.name,'class',s.class,'roll',s.roll,'photo',s.photo_url,
    'due', greatest(coalesce((select sum(case when kind='charge' then amount else -amount end) from ledger where student_id=s.id),0),0),
    'pays', (select coalesce(json_agg(json_build_object('d',x.paid_on,'a',x.amount)),'[]'::json) from (select paid_on,amount from ledger where student_id=s.id and kind='payment' order by paid_on desc limit 5) x),
    'att', (select json_build_object('p',count(*) filter (where status='P'),'a',count(*) filter (where status='A'),'l',count(*) filter (where status='L'))
            from student_attendance where student_id=s.id and date>=date_trunc('month',now() at time zone 'Asia/Kolkata')::date));
end $$;
grant execute on function fee_lookup(int,text) to anon, authenticated;

-- ===== Photo upload =====
insert into storage.buckets (id,name,public) values ('photos','photos',true) on conflict (id) do nothing;
create policy "photos public read" on storage.objects for select using (bucket_id='photos');
create policy "photos admin upload" on storage.objects for insert with check (bucket_id='photos' and is_admin());
create policy "photos admin delete" on storage.objects for delete using (bucket_id='photos' and is_admin());

-- ===== Apna Owner login (Authentication > Users mein user banane ke BAAD ye alag se Run karein) =====
-- insert into staff(user_id,email,name,post,access) select id,email,'Shaban Qasmi','Owner','owner' from auth.users where email='shabanqasmi@gmail.com';
-- Roz raat fees judne ke liye (optional, pg_cron ON karke):
-- select cron.schedule('daily-accrual','30 18 * * *','select public.run_accrual()');

-- ===== Owner panel se staff jodne ke liye =====
create or replace function add_staff(em text, nm text, acc text, fa text) returns text language plpgsql security definer set search_path=public as $$
declare uid uuid;
begin
  if not is_owner() then return 'Sirf Owner kar sakta hai'; end if;
  if acc not in ('teacher','admin') then return 'Galat access'; end if;
  select id into uid from auth.users where lower(email)=lower(em);
  if uid is null then return 'Pehle Supabase > Authentication > Users me ye email banayein'; end if;
  insert into staff(user_id,email,name,post,access,fees_access) values (uid,lower(em),nm,acc,acc,fa)
    on conflict (user_id) do update set name=excluded.name, access=excluded.access, fees_access=excluded.fees_access;
  return 'ok';
end $$;
revoke execute on function add_staff(text,text,text,text) from public, anon; grant execute on function add_staff(text,text,text,text) to authenticated;
