# Qasmi Quran Academy – Website + Staff Panel

Subjects: Urdu & Arabic · Languages: Hindi, English, Hinglish, Urdu (RTL) · Owner: shabanqasmi@gmail.com

Files: index.html (public site), admin.html (staff panel), config.js, defaults.js, setup.sql, sw.js, manifest.json, vercel.json, logo + icons

## Setup (ek baar)
1. supabase.com par NAYA project banayein (purane NextGen wale project ko use na karein).
2. SQL Editor me `setup.sql` poora paste karke Run karein.
3. Authentication > Users > Add user: email `shabanqasmi@gmail.com` + apna password. Phir Authentication > Sign In / Providers me "Allow new users to sign up" band karein.
4. SQL Editor me ye Run karein (Owner login ban jayega):
   insert into staff(user_id,email,name,post,access) select id,email,'Shaban Qasmi','Owner','owner' from auth.users where email='shabanqasmi@gmail.com';
5. Project Settings > API se Project URL aur publishable key copy karke `config.js` me daalein.
6. GitHub par naya repo banayein aur ye saari files upload karein.
7. vercel.com > Add New Project > GitHub repo chunein > Deploy.
8. Apni site kholein, neeche "Staff login" par jakar login karein. Website tab se address, phone, fees aur text badlein.

## Roz ka kaam
- Students: naam, roll, phone, monthly fee. Parents "Fee dekhein" me Roll no + phone daalkar baki fee aur hazri dekh lete hain.
- Attendance: date chunein, P / A / L dabayein.
- Fees: har mahine ki 1 tarikh ko fee apne aap judti hai. "Fee lein" se payment likhein, WhatsApp reminder bhi bhej sakte hain.
- Naya teacher login: Supabase me user banayein, phir panel ke Staff tab me wahi email add karein.

## Optional
Roz raat fees apne aap judne ke liye Database > Extensions me pg_cron ON karke:
select cron.schedule('daily-accrual','30 18 * * *','select public.run_accrual()');
