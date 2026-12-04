# Versalo — Shopify Store Translation Landing Page

A single-page static landing page for **Versalo**, a fictional product that translates Shopify stores into 30 languages in one click. Built with clean vanilla HTML, CSS, and JavaScript with zero external render-blocking assets for fast mobile performance.

## Requirements Covered

- **Exact headline (`<h1>`)**: `Sell in 30 languages by Friday`
- **Three benefit blocks**: One-click 30-language translation, built-in international SEO (`hreflang`, localized URLs, meta tags), and always-on 24/7 catalog sync.
- **Pricing card**: `Starter`, `$19/month`.
- **Signup form (`Name` + `Email`)**:
  - Blank name or invalid email displays an accessible error message next to the field without reloading.
  - Valid submission displays a success message without reloading the page.
- **Analytics**: On successful signup, runs exactly:
  ```js
  window.dataLayer.push({event: "generate_lead", plan: "starter"});
  ```
- **SEO & Open Graph**: `<title>`, `<meta name="description">`, `og:title`, `og:description`, `og:image` (`1200×630` PNG), `og:url`, `<link rel="canonical">`, `robots.txt`.
- **Mobile layout**: Works cleanly at **390 px** viewport width with zero horizontal scrolling.
- **Performance**: Engineered for **Mobile PageSpeed ≥ 90** (system font stack with zero FOIT/CLS, lightweight CSS, inline SVGs, deferred JS).

## Repository Structure

```text
.
├── index.html                   # Semantic HTML, SEO, Open Graph, signup form
├── styles.css                   # Mobile-first responsive styles (390px+)
├── app.js                       # Validation, ARIA sync, dataLayer event, interactive preview
├── og-image.png                 # 1200×630 Open Graph preview image
├── favicon.svg                  # Site icon
├── robots.txt                   # Indexing policy
└── .github/workflows/deploy.yml # Automated GitHub Pages deployment
```

## Local Preview

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080` in your browser.

## Free Deployment

### Option 1: GitHub Pages (recommended — pre-configured)

1. Push this repository to a **public** GitHub repo:
   ```bash
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. The included workflow `.github/workflows/deploy.yml` publishes the site automatically and replaces the placeholder domain in `<link rel="canonical">`, `og:url`, and `og:image` with your live GitHub Pages URL.

### Option 2: Netlify / Vercel / Cloudflare Pages

Connect the public repository with no build command (Publish directory: `.`).  
After deployment, replace `https://versalo-shopify.pages.dev` in `index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`) with your live URL and push the update.
