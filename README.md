# Qasmi Quran Academy – Website + Staff Panel

Subjects: Urdu & Arabic · Languages: Hindi, English, Hinglish, Urdu (RTL) · Owner: shabanqasmi@gmail.com

Files: index.html (public site), admin.html + admin-more.js (staff panel), profile.html (parents ka progress page), exam.html (bachchon ka online test), update2.sql, update3.sql, functions: fee-reminder.ts, wa-webhook.ts, staff-admin.ts, WHATSAPP-SETUP.md, config.js, defaults.js, setup.sql, sw.js, manifest.json, vercel.json, logo + icons

## Setup (ek baar)
1. supabase.com par NAYA project banayein (purane NextGen wale project ko use na karein).
2. SQL Editor me `setup.sql` poora paste karke Run karein.
3. Authentication > Users > Add user: email `shabanqasmi@gmail.com` + apna password. Phir Authentication > Sign In / Providers me "Allow new users to sign up" band karein.
4. SQL Editor me ye Run karein (Owner login ban jayega):
   insert into staff(user_id,email,name,post,access) select id,email,'Shaban Qasmi','Owner','owner' from auth.users where email='shabanqasmi@gmail.com';
5. `update2.sql` ko bhi SQL Editor me paste karke Run karein (batches, teacher salary, exams, tracker, holidays, families, profile link).
6. `update3.sql` bhi Run karein (WhatsApp reminder, online exam).
7. Project Settings > API se Project URL aur publishable key copy karke `config.js` me daalein.
8. GitHub par naya repo banayein aur ye saari files upload karein.
9. vercel.com > Add New Project > GitHub repo chunein > Deploy.
10. Apni site kholein, neeche "Staff login" par jakar login karein. Website tab se address, phone, fees aur text badlein.

## Naya staff login banane ke liye
Supabase > Edge Functions me `staff-admin.ts` deploy karein (WHATSAPP-SETUP.md ki table dekhein). Phir panel > Staff me email + password daalkar teacher/admin banayein.

## Panel ke tabs
Home (aaj ka summary) · Students (profile, skills, progress notes, extra phone, parents ko progress link) · Attendance (batch filter, holiday band) · Fees (jama, discount, register me likha tick) · Reminders (WhatsApp auto fee message) · Exams (marks entry ya online MCQ test, parents ko result) · Notices · Teachers · Teacher Att. (hazri + salary) · Setup (batches, holidays, families) · Gallery · Website · Staff

## Roz ka kaam
- Students: naam, roll, phone, monthly fee. Parents "Fee dekhein" me Roll no + phone daalkar baki fee aur hazri dekh lete hain.
- Attendance: date chunein, P / A / L dabayein.
- Fees: har mahine ki 1 tarikh ko fee apne aap judti hai. "Fee lein" se payment likhein, WhatsApp reminder bhi bhej sakte hain.
- Naya teacher login: Supabase me user banayein, phir panel ke Staff tab me wahi email add karein.

## Optional
Roz raat fees apne aap judne ke liye Database > Extensions me pg_cron ON karke:
select cron.schedule('daily-accrual','30 18 * * *','select public.run_accrual()');
