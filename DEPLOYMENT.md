# Deployment Guide (Zero-Cost Static Hosting)

CatalogGuard builds into a pure static web bundle (`dist/`) with no backend server or database required. You can host it for free on Cloudflare Pages, Netlify, Vercel, or GitHub Pages.

## Option 1: Cloudflare Pages (Recommended)

1. Push your repository to **GitHub**.
2. Log in to **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select your repository and configure the build settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Click **Save and Deploy**. No environment variables are required.

## Option 2: Vercel or Netlify

- **Build command**: `npm run build`
- **Publish / Output directory**: `dist`
- **Environment variables**: None required.

## Verifying the Production Bundle Locally

```bash
npm run build
npm run preview
```
