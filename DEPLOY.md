# RJ Shoes — 100% Free Forever Live Deployment Guide

Aap bilkul sahi samjhe: **Railway** ka free tier sirf \$1/month credit deta hai jo 1–2 hafton me khatam ho jata hai.
Is liye ab aapka project **100% FREE FOREVER (Unlimited Time, No Credit Card Required)** stack ke liye upgrade kar diya gaya hai:

- **Website Hosting:** Render Free Web Service (`plan: free`) — **Unlimited time, \$0/month, Free SSL & up to 2 Free Custom Domains**
- **Cloud Database + Uploaded Photos:** Turso Cloud SQLite — **5 GB Storage Free Forever (Kabhi 30 din me delete nahi hoti, bina credit card ke)**
- *(Admin ki upload ki hui shoe photos bhi ab Turso database me save hoti hain, taake server restart hone par bhi kabhi delete na hon!)*

---

## Step 1: Project ko Apne GitHub Repo me Push / Upload Karein

Aapka repo: `https://github.com/muhammadfaizan01-DEV/rj-shoes.git`

### Option A — Sab se Aasan (Browser Upload — Bina Git Install Kiye, 1 Minute)
1. Apne browser me `https://github.com/muhammadfaizan01-DEV/rj-shoes` kholein aur page par **"uploading an existing file"** link par click karein.
2. Apne project folder (`C:\Users\out2sol\OneDrive\Desktop\Muhammad Faizan\e-commerce`) se saari files & folders select kar ke drag-and-drop karein **SIWAYE in 4 folders ke**:
   - `node_modules` *(upload NA karein)*
   - `dist` *(upload NA karein)*
   - `data` *(upload NA karein)*
   - `public/uploads` *(upload NA karein)*
3. Sirf ~71 lightweight files hain — ek hi baar me upload ho jayengi. Neeche **"Commit changes"** par click karein.

### Option B — Git CLI ke Zariye (Agar Command Line Use Karni Ho)
Kyunke abhi is PC par `git` installed nahi hai, pehle PowerShell me Git install karein:
```powershell
winget install --id Git.Git -e --source winget
```
Phir **nayi PowerShell window** open karein, project folder me jayein, aur yeh commands chalayein:
```powershell
cd "C:\Users\out2sol\OneDrive\Desktop\Muhammad Faizan\e-commerce"
git init
git add .
git commit -m "RJ Shoes ready for free forever live hosting"
git branch -M main
git remote add origin https://github.com/muhammadfaizan01-DEV/rj-shoes.git
git push -u origin main
```

---

## Step 2: Free Forever Database Banayein (Turso — 2 Minutes, No Credit Card)

1. [turso.tech](https://turso.tech) par jayein aur **Sign in with GitHub** karein.
2. Dashboard par **Create Database** par click karein (Name: `rj-shoes`) → **Create**.
3. **Database URL** copy karein (shuru me `libsql://...` hoga — jaise `libsql://rj-shoes-muhammadfaizan01.turso.io`).
4. Usi screen par **Create Token** par click karein → Expiration **Never** rakhein → generated **Auth Token** copy kar ke save rakh lein.

---

## Step 3: Free Forever Website Live Karein (Render Free — 3 Minutes, No Credit Card)

1. [dashboard.render.com](https://dashboard.render.com) par **Sign in with GitHub** karein.
2. Top-right **New + → Blueprint** par click karein.
3. Apna repository `muhammadfaizan01-DEV/rj-shoes` connect/select karein (`render.yaml` automatically load ho jayega with `plan: free`).
4. Blueprint screen par yeh 3 values paste karein:
   - `TURSO_DATABASE_URL`: Step 2 wala `libsql://...` URL
   - `TURSO_AUTH_TOKEN`: Step 2 wala Auth Token
   - `ADMIN_PASSWORD`: Apna strong admin password
5. **Apply** par click karein! 3–4 minute me Docker build complete hoga aur aapko **24/7 lifetime free HTTPS link** mil jayega (e.g., `https://rj-shoes.onrender.com`).

> **Ek zaroori sach baat (Render Free Tier ke bare me):**
> Render Free par agar **15 minute tak koi bhi visitor site na khole**, to server sleep mode me chala jata hai aur agla visitor jab open karta hai to **~30–40 second** me dubara wake up ho jata hai — lekin **unlimited months/years tak free chalta rehta hai** aur aapka sara data (orders, products, uploaded shoe photos) **Turso me 100% safe rehta hai**, kabhi reset nahi hota!

---

## Step 4: Custom Domain Connect Karein (Optional — Free on Render!)

Render Free plan par aap **up to 2 custom domains** (jaise `rjshoes.pk` / `www.rjshoes.pk`) **bilkul free** connect kar sakte hain with auto SSL:
1. Render service me **Settings → Custom Domains → Add Custom Domain**.
2. Apne domain provider (PKNIC / Namecheap / Cloudflare) me dikhaye gaye `CNAME` / `A` DNS records add karein.

---

## Option 2: Zero-Sleep Paid Hosting (Future Scaling — Railway)

Jab aapka business grow kare aur aapko **zero sleep delay** chahiye ho (~ \$5/month), to aap same project `railway.json` ke sath **Railway** par deploy kar sakte hain (Volume `/data` + `DATA_DIR=/data` ya same `TURSO_*` env vars ke sath).

---

## Post-Launch Checklist
1. `https://YOUR-LIVE-URL/api/health` kholein — `{ "status": "ok", "db": "turso" }` aana chahiye.
2. Storefront par Cash on Delivery test order place karein.
3. `https://YOUR-LIVE-URL/admin/login` par apni `ADMIN_EMAIL` (`admin@rjshoes.pk`) aur `ADMIN_PASSWORD` se login karein aur naya product + photo upload test karein.
