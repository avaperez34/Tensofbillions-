# TensOfBillions — Inscription Service
## Omega Genesis | Bitcoin Last Block Prediction Platform

This service receives payment confirmations from Manus and inscribes predictions on Bitcoin via the Hiro API.

---

## Step 1 — GitHub Setup

1. Create a free account at github.com if you don't have one
2. Create a new repository called `tensofbillions-inscription` (private recommended)
3. Upload these 3 files:
   - `index.js`
   - `package.json`
   - `.env.example` (rename to `.env.example` — never upload `.env` itself)

---

## Step 2 — Railway Setup

1. Go to railway.app and create a free account
2. Click **New Project** → **Deploy from GitHub**
3. Connect your GitHub account and select `tensofbillions-inscription`
4. Railway will auto-detect Node.js and deploy automatically

---

## Step 3 — Add Environment Variables in Railway

In Railway dashboard → your service → **Variables**, add:

| Variable | Value |
|----------|-------|
| HIRO_API_KEY | Get from platform.hiro.so |
| WEBHOOK_SECRET | Any random string (share with Manus) |
| NETWORK | testnet (change to mainnet later) |
| BTC_WALLET_ADDRESS | Your Bitcoin hot wallet address |

---

## Step 4 — Get Your Railway URL

Railway gives you a public URL like:
```
https://tensofbillions-inscription.up.railway.app
```

Give this URL to Manus as the webhook endpoint:
```
https://tensofbillions-inscription.up.railway.app/inscribe
```

---

## Step 5 — Configure Webhook in Manus

- **Webhook URL:** `https://your-railway-url.up.railway.app/inscribe`
- **Webhook Secret:** the same value you put in WEBHOOK_SECRET
- **Header to send:** `x-webhook-secret: your_secret`

---

## Step 6 — Test on Testnet

1. Make a test prediction on your site
2. Check Railway logs — you should see "Processing inscription"
3. Verify the inscription appears on: https://explorer.hiro.so (testnet)
4. When working perfectly → change NETWORK to `mainnet`

---

## Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/` | GET | Health check |
| `/inscribe` | POST | Receive payment webhook, inscribe on Bitcoin |
| `/status/:inscriptionId` | GET | Check inscription status |
| `/balance` | GET | Check hot wallet BTC balance |

---

## Important Security Rules

- **NEVER** put your real `.env` file on GitHub
- **NEVER** put large amounts of BTC in the Railway hot wallet
- Keep Railway wallet topped up with ~$200-300 max at a time
- Monitor Railway logs regularly for failed inscriptions

---

## Low Balance Alert

Call `/balance` endpoint regularly or set up a cron job.

When balance is low, buy BTC and send to your `BTC_WALLET_ADDRESS`.

---

*TensOfBillions.com — The Final Countdown*
*Omega Genesis — Prediction #1 to #2,100,000*
