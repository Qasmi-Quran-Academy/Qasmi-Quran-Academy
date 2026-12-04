# WhatsApp fee reminder – setup (ek baar)

Ye hissa optional hai. Iske bina bhi panel me har student ke saamne "WhatsApp reminder" link se haath se message bhej sakte hain.

## 1. Meta WhatsApp Business
1. developers.facebook.com par app banayein (type: Business) aur "WhatsApp" product jodein.
2. WhatsApp > API Setup se **Phone number ID** aur **Permanent access token** (System User se) lein.
3. WhatsApp Manager > Message templates > naya template banayein:
   - Name: `fee_reminder` · Category: Utility · Language: Hindi (`hi`)
   - Body: `अस्सलामु अलैकुम! {{1}} की {{2}} रुपये फीस {{3}} की बाकी है। कृपया जमा करें। – क़ासमी क़ुरआन एकेडमी`
   - Button (optional, voice ke liye): Quick reply, text `आवाज़ में सुनें`
   - Meta se approval aane me kuch ghante lagte hain.

## 2. Supabase Edge Functions
Supabase > Edge Functions > Deploy a new function > Via Editor. Teeno me "Verify JWT" **OFF** rakhein.
| Function name | File | Secrets |
|---|---|---|
| fee-reminder | fee-reminder.ts | WA_TOKEN, WA_PHONE_ID, CRON_SECRET |
| wa-webhook | wa-webhook.ts | WA_TOKEN, WA_PHONE_ID, WA_VERIFY_TOKEN, OPENAI_API_KEY, (optional) ANTHROPIC_API_KEY |
| staff-admin | staff-admin.ts | (koi extra nahi) |

Secrets: Edge Functions > Secrets. `CRON_SECRET` aur `WA_VERIFY_TOKEN` apni marzi ka lamba random text rakhein.

## 3. Webhook (sirf Voice button ke liye)
Meta > WhatsApp > Configuration > Webhook: URL `https://YOUR-PROJECT.supabase.co/functions/v1/wa-webhook`, Verify token = `WA_VERIFY_TOKEN`, aur "messages" subscribe karein. Voice nahi chahiye to panel me "Voice sunein" band rakhein, ye step chhod dein.

## 4. Chalana
- Panel > Reminders > "Abhi bhejein" se test karein.
- Roz apne aap: `update3.sql` ke neeche wali `cron.schedule` line me YOUR-PROJECT aur SECRET badalkar Run karein (pg_cron aur pg_net extension ON hone chahiye). Phir Reminders me "Auto reminder ON" karke tarikh chunein.

Har family ko mahine me ek hi message jaata hai (bhai-behen ka kul baki ek saath).
