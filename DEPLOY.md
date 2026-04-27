# Deploy to Render (free) + Turso (free SQLite)

Total time: ~10 minutes. Both services are free forever.

---

## Step 1 — Push to GitHub

```bash
cd peptide-tracker
git init
git add .
git commit -m "initial commit"
gh repo create peptide-tracker --public --push
# or: create a repo on github.com and push manually
```

---

## Step 2 — Set up Turso (free persistent SQLite)

```bash
# Install Turso CLI
curl -sSfL https://get.tur.so/install.sh | bash

# Login / sign up (free, no credit card)
turso auth login

# Create your database
turso db create peptide-tracker

# Get your database URL
turso db show peptide-tracker --url
# → libsql://peptide-tracker-<you>.turso.io

# Create an auth token
turso db tokens create peptide-tracker
# → copy this token
```

Save these two values — you'll need them in Step 3.

---

## Step 3 — Deploy to Render

1. Go to https://render.com and sign in (free account)
2. Click **New → Web Service**
3. Connect your GitHub repo (`peptide-tracker`)
4. Render detects `render.yaml` automatically — confirm settings:
   - **Build command:** `npm run build`
   - **Start command:** `npm start`
   - **Plan:** Free
5. Under **Environment Variables**, add:
   - `TURSO_URL` → the URL from Step 2 (e.g. `libsql://peptide-tracker-you.turso.io`)
   - `TURSO_TOKEN` → the token from Step 2
6. Click **Create Web Service**

Render will build and deploy. In ~3 minutes you'll get a URL like:
`https://peptide-tracker.onrender.com`

**Bookmark that on your phone!**

---

## Notes

- **Free tier sleep:** Render free services sleep after 15 min of inactivity. First load after a sleep takes ~30 seconds to wake up. Upgrade to Starter ($7/mo) to avoid this.
- **Data persistence:** Turso stores your data in the cloud — it persists across all deploys and restarts.
- **Updates:** Push a new commit to GitHub → Render auto-redeploys.

---

## Local development

```bash
npm install
cd client && npm install && cd ..
# Terminal 1:
node server.js
# Terminal 2:
cd client && npm run dev
# Open http://localhost:5173
```
