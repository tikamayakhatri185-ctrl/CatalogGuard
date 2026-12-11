# Installation Guide

Follow these steps to run CatalogGuard on your local computer.

## Prerequisites

- **Node.js**: Version 20.x or newer ([nodejs.org](https://nodejs.org/))
- **npm**: Included automatically with Node.js

Verify your installation in a terminal:

```bash
node -v
npm -v
```

## Step-by-Step Setup

1. **Download or clone the repository**
   ```bash
   git clone <your-repository-url>
   cd catalogguard
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```
   No database, API key, or environment file is required to run CatalogGuard.

3. **Start the local development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Verify tests and production build**
   ```bash
   npm test
   npm run lint
   npm run build
   ```
