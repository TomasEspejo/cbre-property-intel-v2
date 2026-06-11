# CBRE PropertyIntel — Deployment Guide

How to go from these files to a live website. Estimated time: 30–60 minutes.

---

## What You Need First

1. A **GitHub account** — free at github.com
2. A **Render account** — free at render.com (easier than Vercel for beginners)
3. Your **Anthropic API key** — get it at console.anthropic.com

---

## Step 1 — Put the Files on GitHub

1. Go to github.com and sign in
2. Click the **+** button in the top right → **New repository**
3. Name it `cbre-propertyintel`
4. Keep it **Private** (recommended)
5. Click **Create repository**
6. On the next screen, click **uploading an existing file**
7. Drag and drop the entire `propertyintel` folder contents
8. Click **Commit changes**

---

## Step 2 — Deploy on Render

1. Go to render.com and sign in (connect with your GitHub account)
2. Click **New +** → **Web Service**
3. Click **Connect account** and authorize GitHub
4. Find and select your `cbre-propertyintel` repository
5. Fill in these settings:
   - **Name:** cbre-propertyintel
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** Free
6. Click **Advanced** → **Add Environment Variable**
   - Key: `ANTHROPIC_API_KEY`
   - Value: your actual API key (starts with `sk-ant-...`)
7. Click **Create Web Service**

Render will build and deploy automatically. Takes about 2 minutes.

---

## Step 3 — Get Your Live URL

Once deployed, Render gives you a URL like:
`https://cbre-propertyintel.onrender.com`

That's your live website. Share it with your team.

---

## Custom Domain (Optional)

If you want a cleaner URL like `propertyintel.yourcbredomain.com`:

1. In Render, go to your service → **Settings** → **Custom Domains**
2. Add your domain
3. Update your DNS records as instructed (your IT team can do this)

---

## Making Updates Later

When you want to change anything (add features, update the design):

1. Edit the files locally
2. Upload the changed files to GitHub (same way as Step 1)
3. Render automatically re-deploys within 2 minutes

---

## Costs

- **GitHub:** Free
- **Render free tier:** Free (site sleeps after 15 min of inactivity — wakes up in ~30 seconds on first visit)
- **Render paid tier ($7/mo):** Always-on, no sleep delay — recommended for daily team use
- **Anthropic API:** ~$0.01–0.03 per research query (very cheap)

---

## Troubleshooting

**Site shows an error when searching:**
- Check that `ANTHROPIC_API_KEY` is set correctly in Render environment variables
- Make sure the key hasn't expired or been revoked

**Site won't load at all:**
- Go to Render dashboard → your service → **Logs**
- Look for red error messages and send them to your developer

**Slow first load:**
- Normal on the free tier — the server is waking up. Upgrade to paid for instant loads.

---

## File Structure Reference

```
propertyintel/
  server.js          ← Backend (handles API key, calls Anthropic)
  package.json       ← Node dependencies
  .env.example       ← Template for environment variables
  .gitignore         ← Keeps .env off GitHub (important!)
  public/
    index.html       ← The website HTML
    css/
      style.css      ← All styling (CBRE colors, fonts)
    js/
      app.js         ← Frontend logic (search, render, tabs)
```

---

Questions? Have your developer review `server.js` — it's well-commented and straightforward.
