# MacBook Framer

Browse any live website inside an Apple-inspired MacBook Pro, Studio Display, Safari, Minimal, or iPhone frame and export **2K** (`2560px`) and **4K** (`3840px`) images. Built to run 100% locally with **no login**, **no database**, and **no saved user data**.

---

## Features

- **Live Website Browsing Inside the Frame**
  - Paste any public URL or `localhost` URL and browse, scroll, and click links directly inside the frame.
  - Built-in `/api/proxy` route strips frame-blocking headers (`X-Frame-Options` / `CSP` meta tags) and wraps `History.pushState` / `replaceState` so React and Next.js SPAs navigate cleanly inside the preview.
  - Switch between **Proxy** and **Direct** loading modes at any time.
- **True Desktop Rendering by Default**
  - Renders live websites at `1440px` desktop width (scaled smoothly to fit the frame), with instant viewport switching between `Desktop 1440`, `Laptop 1280`, `Tablet 1024`, and `Mobile 390`.
- **State-Synced 2K & 4K Export + Clipboard Copy**
  - Export **2K** (`2560px` wide) or **4K** (`3840px` wide) images in **PNG**, **WebP**, or **JPEG**, or copy a 2K PNG straight to your clipboard.
  - Records in-frame clicks (e.g. closing a welcome modal or switching tabs) and exact scroll position (`scrollY`) and replays them in headless Chromium so the downloaded image matches what you see.
- **Device Frames & Duo Layouts**
  - **Frames**: `MacBook Dark`, `MacBook Silver`, `Studio Display`, `Safari`, `Minimal`, `iPhone`, and `Frameless` (with Light/Dark toolbar and optional camera notch).
  - **Layouts**: `Single`, `Duo + iPhone` (Desktop + Mobile), `Side by Side`, and `Stack`.
- **Templates, Backgrounds & Branding**
  - **Launch Templates**: `Studio`, `Product Hunt`, `OG Banner`, `X Launch`, and `Mobile`.
  - **Canvas Presets**: `16:9`, `OG 1200×630`, `16:10`, `4:3`, `4:5`, `1:1`, and `9:16`.
  - **Backgrounds**: Curated studio gradients, Aurora/Sunset mesh gradients, transparent mode, custom color picker, custom wallpaper upload, and subtle film grain.
  - **Brand & Copy**: Upload a brand logo, add a brand name, headline, subheadline (or click **Fill from URL** to extract page `<title>` and `<meta description>` locally via `/api/meta`), and toggle a scannable QR code badge.
- **Local Screenshot Mode**
  - Drag and drop or paste (`Cmd+V` / `Ctrl+V`) any local screenshot directly onto the primary or secondary frame.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 (Apple HIG Light Mode studio UI)
- **Rendering & Export**: Playwright (`playwright` locally, `playwright-core` + `@sparticuz/chromium` on Vercel serverless)
- **QR Generation**: `qrcode`
- **Icons**: `lucide-react`

---

## Getting Started (Local Development)

### Prerequisites

- Node.js `20+` (tested on `v26.12.0`)
- npm

### Installation

```bash
git clone https://github.com/abhimanyu-chaudhary/macbook-framer.git
cd macbook-framer
npm install
npx playwright install chromium
```

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run lint
npm run build
npm run start
```

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── export/route.ts   # Headless Chromium 2K/4K compositor & interaction replay
│   │   ├── meta/route.ts     # Local URL title & meta description extractor
│   │   └── proxy/route.ts    # Frame-safe reverse proxy & SPA history/scroll/click bridge
│   ├── globals.css           # Light mode tokens & tactile range slider styles
│   ├── layout.tsx            # Root metadata & layout
│   └── page.tsx              # Studio entry page
├── components/
│   ├── MacBookFrame.tsx      # Interactive MacBook/Studio Display/Safari/iPhone frame
│   ├── StudioApp.tsx         # Main workspace, toolbar, canvas stage & export handler
│   └── StudioSidebar.tsx     # Templates, layout, frame, background, and copy controls
└── lib/
    ├── browser.ts            # Shared Chromium launcher (local Playwright + Vercel @sparticuz/chromium)
    └── studio.ts             # Shared presets, templates, aspect ratios, and defaults
```

---

## Privacy

- No accounts or authentication
- No database or server-side storage
- All URL proxying, metadata extraction, QR generation, and 2K/4K rendering happen on demand without persisting user data.
