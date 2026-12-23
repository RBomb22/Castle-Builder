# 11+ Word Quiz — Version 1.0.0

A clean, mobile-first 11+ vocabulary quiz app built for iPhone and web browsers.

## Features (v1.0.0)

- **500 11+ Vocabulary Words** (`js/vocab-data.js`) with original child-friendly meanings and short example sentences.
- **10-Question Rounds:** Shows a meaning and 4 word choices below, with instant feedback, example sentences, and an end-of-round Summary screen.
- **Missed Words Practice:** Missed words are automatically saved so you can retry them anytime.
- **Star Rewards:** Earn **+2 ⭐** for each correct answer and lose **-1 ⭐** for each wrong answer (minimum 0).
- **Hybrid Upgradeable Cartoony Castle (`js/castle-art.js`):**
  - **5 Sequential Main Castle Stages** (`10 ⭐` → `100 ⭐`): Starter Camp → Stone Walls & Gate → Watchtower & Flags → Grand Royal Keep → Wizard's Spire → Golden Citadel.
  - **5 Any-Order Surround Add-Ons** (`20 ⭐` → `75 ⭐`): Moat & Drawbridge, Royal Garden, Pet Dragon, Floating Crystals, and Sky Rainbow.
- **Offline & Kid-Safe:** All progress saves locally on the device (`localStorage`), with zero accounts and zero tracking.

## Running Locally (Windows)

```powershell
.\serve.ps1
```

Then open `http://localhost:8080` in your browser.

## Publishing to GitHub & iPhone (GitHub Pages)

1. Open **GitHub Desktop** (or Git CLI), add `C:\Users\richh\Documents\GitHub\Learning App` as a repository, commit all files (`*.pdf` files are automatically excluded by `.gitignore`), and publish to GitHub.
2. In your GitHub repo, go to **Settings → Pages**, set **Source** to `Deploy from a branch` (`main` / `/ (root)`), and save.
3. Open your live `https://<username>.github.io/<repo>/` URL in **iPhone Safari** and tap **Share → Add to Home Screen**!

## Versions

- `versions/v1.0.0/` — Saved snapshot of Version 1.0.0.
