import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getBrowser } from '@/lib/browser';
import {
  BACKGROUND_PRESETS,
  getDisplayHost,
  getExportDimensions,
  getTiltTransform,
  normalizeUrl,
  type ExportFormat,
  type ExportResolution,
  type StudioConfig,
} from '@/lib/studio';

export const maxDuration = 60;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildDeviceMarkup(params: {
  device: StudioConfig['device'];
  config: StudioConfig;
  screenshotDataUrl: string;
  scaleFactor: number;
  widthPx: number;
  isEdgeToEdge?: boolean;
  edgeHeightPx?: number;
}): string {
  const { device, config, screenshotDataUrl, scaleFactor, widthPx, isEdgeToEdge, edgeHeightPx } =
    params;

  const displayHost = escapeHtml(getDisplayHost(config.url));
  const isSafariDark = config.safariTheme === 'dark';
  const chromeBg = isSafariDark ? '#262629' : '#f5f5f7';
  const chromeBorder = isSafariDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const urlBarBg = isSafariDark ? '#1c1c1e' : '#e8e8ec';
  const urlBarText = isSafariDark ? '#e4e4e7' : '#27272a';
  const iconColor = isSafariDark ? '#a1a1aa' : '#71717a';
  const shadowAlpha = (config.shadow / 100) * 0.52;
  const shadowBlur = Math.round(90 * scaleFactor);
  const shadowY = Math.round(40 * scaleFactor);

  if (device === 'iphone') {
    const bezel = Math.round(10 * scaleFactor);
    const outerR = Math.round(38 * scaleFactor);
    const innerR = Math.round(30 * scaleFactor);
    const islandW = Math.round(76 * scaleFactor);
    const islandH = Math.round(20 * scaleFactor);
    return `
      <div style="width:${widthPx}px;background:linear-gradient(180deg,#27272a 0%,#18181b 100%);padding:${bezel}px;border-radius:${outerR}px;border:${Math.max(1.5, Math.round(2 * scaleFactor))}px solid #52525b;box-shadow:0 ${shadowY}px ${shadowBlur}px rgba(0,0,0,${shadowAlpha.toFixed(3)});position:relative;">
        <div style="width:100%;aspect-ratio:9/19.2;border-radius:${innerR}px;overflow:hidden;background:#ffffff;position:relative;">
          <div style="position:absolute;top:${Math.round(8 * scaleFactor)}px;left:50%;transform:translateX(-50%);width:${islandW}px;height:${islandH}px;border-radius:999px;background:#09090b;z-index:10;"></div>
          <img src="${screenshotDataUrl}" style="width:100%;height:100%;object-fit:cover;object-position:top center;display:block;" alt="Mobile capture" />
          <div style="position:absolute;bottom:${Math.round(7 * scaleFactor)}px;left:50%;transform:translateX(-50%);width:34%;height:${Math.round(4 * scaleFactor)}px;border-radius:999px;background:rgba(0,0,0,0.28);"></div>
        </div>
      </div>`;
  }

  const isMacBook = device === 'macbook-black' || device === 'macbook-silver';
  const isStudioDisplay = device === 'studio-display';
  const isMinimalBar = device === 'minimal-bar';
  const isFrameless = device === 'frameless';
  const isSilver = device === 'macbook-silver';

  const bezelBg = isSilver
    ? 'linear-gradient(180deg, #1f1f22 0%, #141416 100%)'
    : 'linear-gradient(180deg, #18181b 0%, #09090b 100%)';
  const outerRim = isSilver ? '#d4d4d8' : isStudioDisplay ? '#3f3f46' : '#2e2e32';
  const chromeHeight = isMinimalBar ? Math.round(32 * scaleFactor) : Math.round(38 * scaleFactor);
  const bezelPad = isMacBook || isStudioDisplay ? Math.round(14 * scaleFactor) : 0;
  const customRadius = Math.round((config.borderRadius ?? 14) * scaleFactor);
  const outerRadius = isMacBook || isStudioDisplay ? Math.round(22 * scaleFactor) : customRadius;
  const innerRadius = isMacBook || isStudioDisplay ? Math.round(11 * scaleFactor) : customRadius;

  const barHtml = isFrameless
    ? ''
    : isMinimalBar
      ? `<div style="height:${chromeHeight}px;background:${isSafariDark ? 'linear-gradient(180deg,#1c1c20 0%,#141418 100%)' : 'rgba(248,248,250,0.96)'};border-bottom:1px solid ${chromeBorder};display:flex;align-items:center;justify-content:center;position:relative;padding:0 ${Math.round(14 * scaleFactor)}px;">
          <div style="position:absolute;left:${Math.round(14 * scaleFactor)}px;display:flex;align-items:center;gap:${Math.round(7 * scaleFactor)}px;">
            <span style="width:${Math.round(10 * scaleFactor)}px;height:${Math.round(10 * scaleFactor)}px;border-radius:999px;background:#ff5f57;display:block;"></span>
            <span style="width:${Math.round(10 * scaleFactor)}px;height:${Math.round(10 * scaleFactor)}px;border-radius:999px;background:#febc2e;display:block;"></span>
            <span style="width:${Math.round(10 * scaleFactor)}px;height:${Math.round(10 * scaleFactor)}px;border-radius:999px;background:#28c840;display:block;"></span>
          </div>
          <span style="font-size:${Math.round(11.5 * scaleFactor)}px;font-weight:500;color:${urlBarText};opacity:0.78;">${escapeHtml(normalizeUrl(config.url))}</span>
        </div>`
      : `<div style="height:${chromeHeight}px;background:${chromeBg};border-bottom:1px solid ${chromeBorder};display:flex;align-items:center;justify-content:space-between;padding:0 ${Math.round(14 * scaleFactor)}px;gap:${Math.round(12 * scaleFactor)}px;">
          <div style="display:flex;align-items:center;gap:${Math.round(7 * scaleFactor)}px;width:${Math.round(96 * scaleFactor)}px;">
            <span style="width:${Math.round(10 * scaleFactor)}px;height:${Math.round(10 * scaleFactor)}px;border-radius:999px;background:#ff5f57;display:block;"></span>
            <span style="width:${Math.round(10 * scaleFactor)}px;height:${Math.round(10 * scaleFactor)}px;border-radius:999px;background:#febc2e;display:block;"></span>
            <span style="width:${Math.round(10 * scaleFactor)}px;height:${Math.round(10 * scaleFactor)}px;border-radius:999px;background:#28c840;display:block;"></span>
          </div>
          <div style="flex:1;max-width:${Math.round(420 * scaleFactor)}px;height:${Math.round(24 * scaleFactor)}px;background:${urlBarBg};border-radius:${Math.round(6 * scaleFactor)}px;display:flex;align-items:center;justify-content:center;gap:${Math.round(6 * scaleFactor)}px;padding:0 ${Math.round(12 * scaleFactor)}px;color:${urlBarText};font-size:${Math.round(11.5 * scaleFactor)}px;font-weight:500;">
            <span>${displayHost}</span>
          </div>
          <div style="width:${Math.round(96 * scaleFactor)}px;display:flex;justify-content:flex-end;color:${iconColor};"></div>
        </div>`;

  const lidHtml = `
    <div style="width:100%;${isEdgeToEdge ? 'flex:1;min-height:0;display:flex;flex-direction:column;' : ''}background:${isMacBook || isStudioDisplay ? bezelBg : 'transparent'};padding:${bezelPad}px ${bezelPad}px ${isMacBook ? Math.round(18 * scaleFactor) : isStudioDisplay ? Math.round(14 * scaleFactor) : 0}px;border-radius:${isEdgeToEdge ? 0 : outerRadius}px ${isEdgeToEdge ? 0 : outerRadius}px ${isEdgeToEdge ? 0 : isMacBook ? Math.round(10 * scaleFactor) : outerRadius}px ${isEdgeToEdge ? 0 : isMacBook ? Math.round(10 * scaleFactor) : outerRadius}px;border:${isEdgeToEdge ? 'none' : isMacBook || isStudioDisplay ? `${Math.max(1, Math.round(1.5 * scaleFactor))}px solid ${outerRim}` : `1px solid ${chromeBorder}`};box-shadow:${isEdgeToEdge ? 'none' : `0 ${shadowY}px ${shadowBlur}px rgba(0,0,0,${shadowAlpha.toFixed(3)})`};position:relative;overflow:hidden;">
      ${
        isMacBook && config.showNotch
          ? `<div style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:${Math.round(128 * scaleFactor)}px;height:${Math.round(18 * scaleFactor)}px;background:#09090b;border-bottom-left-radius:${Math.round(9 * scaleFactor)}px;border-bottom-right-radius:${Math.round(9 * scaleFactor)}px;display:flex;align-items:center;justify-content:center;z-index:10;"><div style="width:${Math.round(5 * scaleFactor)}px;height:${Math.round(5 * scaleFactor)}px;border-radius:999px;background:radial-gradient(circle at 35% 35%,#3b82f6 0%,#1e293b 60%,#09090b 100%);"></div></div>`
          : ''
      }
      <div style="width:100%;${isEdgeToEdge ? 'flex:1;min-height:0;' : ''}border-radius:${isEdgeToEdge ? 0 : innerRadius}px;overflow:hidden;background:${isSafariDark ? '#18181b' : '#ffffff'};display:flex;flex-direction:column;">
        ${barHtml}
        <div style="width:100%;${isEdgeToEdge ? 'flex:1;min-height:0;' : 'aspect-ratio:16/10;'}overflow:hidden;background:#ffffff;">
          <img src="${screenshotDataUrl}" style="width:100%;height:100%;object-fit:cover;object-position:top center;display:block;" alt="Website capture" />
        </div>
      </div>
    </div>`;

  const baseHtml = isMacBook
    ? `<div style="width:112%;height:${Math.round(15 * scaleFactor)}px;background:${isSilver ? 'linear-gradient(180deg,#e4e4e7 0%,#c4c4c9 55%,#a1a1aa 100%)' : 'linear-gradient(180deg,#3f3f46 0%,#27272a 55%,#18181b 100%)'};border-bottom-left-radius:${Math.round(12 * scaleFactor)}px;border-bottom-right-radius:${Math.round(12 * scaleFactor)}px;box-shadow:0 ${Math.round(18 * scaleFactor)}px ${Math.round(36 * scaleFactor)}px rgba(0,0,0,0.3);display:flex;justify-content:center;"><div style="width:${Math.round(110 * scaleFactor)}px;height:${Math.round(5 * scaleFactor)}px;background:${isSilver ? '#a1a1aa' : '#18181b'};border-bottom-left-radius:${Math.round(5 * scaleFactor)}px;border-bottom-right-radius:${Math.round(5 * scaleFactor)}px;opacity:0.7;"></div></div>`
    : isStudioDisplay
      ? `<div style="width:${Math.round(110 * scaleFactor)}px;height:${Math.round(54 * scaleFactor)}px;background:linear-gradient(180deg,#a1a1aa 0%,#e4e4e7 50%,#d4d4d8 100%);"></div><div style="width:${Math.round(210 * scaleFactor)}px;height:${Math.round(10 * scaleFactor)}px;background:linear-gradient(180deg,#e4e4e7 0%,#a1a1aa 100%);border-radius:${Math.round(4 * scaleFactor)}px;box-shadow:0 ${Math.round(10 * scaleFactor)}px ${Math.round(24 * scaleFactor)}px rgba(0,0,0,0.22);"></div>`
      : '';

  return `
    <div style="width:${widthPx}px;${isEdgeToEdge && edgeHeightPx ? `height:${edgeHeightPx}px;` : ''}display:flex;flex-direction:column;align-items:center;">
      ${lidHtml}
      ${baseHtml}
    </div>`;
}

function buildExportHtml(params: {
  width: number;
  height: number;
  config: StudioConfig;
  screenshotDataUrl: string;
  secondaryScreenshotDataUrl: string;
  qrDataUrl: string | null;
}): string {
  const { width, height, config, screenshotDataUrl, secondaryScreenshotDataUrl, qrDataUrl } =
    params;
  const preset = BACKGROUND_PRESETS.find((b) => b.id === config.backgroundId);
  const isTransparent = Boolean(preset?.isTransparent) && !config.customBgImage;
  const bgCss = config.customBgImage
    ? `url("${config.customBgImage}") center / cover no-repeat`
    : config.backgroundId === 'custom'
      ? config.customBg
      : preset?.css ?? BACKGROUND_PRESETS[0].css;
  const isDarkText =
    config.backgroundId === 'custom' || config.customBgImage ? true : Boolean(preset?.isDarkText);

  const scaleFactor = width / 1280;
  const padPx = Math.round(config.padding * scaleFactor);
  const frameScale = config.scale / 100;
  const tiltTransform = getTiltTransform(config.tilt);
  const displayHost = escapeHtml(getDisplayHost(config.url));

  const hasBrand = Boolean(config.brandLogo || config.brandName.trim());
  const hasHeader = Boolean(config.headline.trim() || config.subheadline.trim() || hasBrand);

  const availW = width - padPx * 2;
  const headerReserve = hasHeader ? Math.round(110 * scaleFactor) : 0;
  const availH = height - padPx * 2 - headerReserve;

  const isSingle = config.layoutMode === 'single';
  const isMacBook =
    config.device === 'macbook-black' || config.device === 'macbook-silver';
  const isStudioDisplay = config.device === 'studio-display';
  const isIphone = config.device === 'iphone';
  const isEdgeToEdge =
    isSingle && padPx === 0 && !isMacBook && !isStudioDisplay && !isIphone && !hasHeader && config.tilt === 'flat';

  let stageContent = '';

  if (isSingle) {
    let fittedW = availW;
    if (!isEdgeToEdge) {
      if (isIphone) {
        fittedW = Math.min(availW, Math.round(availH * 0.44));
      } else {
        const extraH =
          Math.round(38 * scaleFactor) +
          (isMacBook ? Math.round(48 * scaleFactor) : isStudioDisplay ? Math.round(92 * scaleFactor) : 0);
        const maxVpH = Math.max(120, availH - extraH);
        const maxByH = Math.round(maxVpH * 1.6);
        fittedW = Math.min(availW, maxByH);
      }
    }
    const targetW = Math.round(fittedW * frameScale);
    const deviceHtml = buildDeviceMarkup({
      device: config.device,
      config,
      screenshotDataUrl,
      scaleFactor,
      widthPx: targetW,
      isEdgeToEdge,
      edgeHeightPx: Math.round(availH * frameScale),
    });
    stageContent = `<div style="transform:${tiltTransform};transform-style:preserve-3d;">${deviceHtml}</div>`;
  } else if (config.layoutMode === 'duo-desktop-mobile') {
    const primaryW = Math.round(Math.min(availW * 0.82, availH * 1.38) * frameScale);
    const mobileW = Math.round(primaryW * 0.27);
    const primaryHtml = buildDeviceMarkup({
      device: isIphone ? 'macbook-black' : config.device,
      config,
      screenshotDataUrl,
      scaleFactor,
      widthPx: primaryW,
    });
    const mobileHtml = buildDeviceMarkup({
      device: 'iphone',
      config,
      screenshotDataUrl: secondaryScreenshotDataUrl,
      scaleFactor,
      widthPx: mobileW,
    });
    stageContent = `
      <div style="position:relative;display:flex;align-items:flex-end;transform:${tiltTransform};transform-style:preserve-3d;">
        ${primaryHtml}
        <div style="margin-left:-${Math.round(mobileW * 0.45)}px;margin-bottom:-${Math.round(8 * scaleFactor)}px;z-index:10;">
          ${mobileHtml}
        </div>
      </div>`;
  } else if (config.layoutMode === 'duo-side-by-side') {
    const eachW = Math.round(Math.min(availW * 0.47, availH * 1.35) * frameScale);
    const leftHtml = buildDeviceMarkup({
      device: config.device === 'iphone' ? 'safari-window' : config.device,
      config,
      screenshotDataUrl,
      scaleFactor,
      widthPx: eachW,
    });
    const rightHtml = buildDeviceMarkup({
      device: config.device === 'iphone' ? 'safari-window' : config.device,
      config,
      screenshotDataUrl: secondaryScreenshotDataUrl,
      scaleFactor,
      widthPx: eachW,
    });
    stageContent = `
      <div style="display:flex;align-items:center;gap:${Math.round(24 * scaleFactor)}px;transform:${tiltTransform};transform-style:preserve-3d;">
        ${leftHtml}
        ${rightHtml}
      </div>`;
  } else {
    // duo-stack
    const frontW = Math.round(Math.min(availW * 0.72, availH * 1.25) * frameScale);
    const backHtml = buildDeviceMarkup({
      device: 'minimal-bar',
      config,
      screenshotDataUrl: secondaryScreenshotDataUrl,
      scaleFactor,
      widthPx: Math.round(frontW * 0.92),
    });
    const frontHtml = buildDeviceMarkup({
      device: config.device === 'iphone' ? 'safari-window' : config.device,
      config,
      screenshotDataUrl,
      scaleFactor,
      widthPx: frontW,
    });
    stageContent = `
      <div style="position:relative;display:flex;align-items:center;justify-content:center;transform:${tiltTransform};transform-style:preserve-3d;">
        <div style="transform:translate(${Math.round(52 * scaleFactor)}px,-${Math.round(32 * scaleFactor)}px);opacity:0.92;">
          ${backHtml}
        </div>
        <div style="position:absolute;transform:translate(-${Math.round(36 * scaleFactor)}px,${Math.round(24 * scaleFactor)}px);z-index:10;">
          ${frontHtml}
        </div>
      </div>`;
  }

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background: ${isTransparent ? 'transparent' : bgCss};
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    width: ${width}px;
    height: ${height}px;
    padding: ${padPx}px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
    gap: ${Math.round(24 * scaleFactor)}px;
  }
  .noise {
    position: absolute;
    inset: 0;
    opacity: 0.055;
    pointer-events: none;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  }
  .header {
    text-align: center;
    max-width: ${Math.round(860 * scaleFactor)}px;
    color: ${isDarkText ? '#1d1d1f' : '#fafafa'};
    z-index: 2;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: ${Math.round(8 * scaleFactor)}px;
    margin-bottom: ${Math.round(8 * scaleFactor)}px;
    font-size: ${Math.round(14 * scaleFactor)}px;
    font-weight: 600;
  }
  .brand img {
    height: ${Math.round(24 * scaleFactor)}px;
    width: auto;
    border-radius: ${Math.round(6 * scaleFactor)}px;
  }
  .headline {
    font-size: ${Math.round(34 * scaleFactor)}px;
    font-weight: 650;
    letter-spacing: -0.025em;
    line-height: 1.15;
  }
  .subheadline {
    margin-top: ${Math.round(8 * scaleFactor)}px;
    font-size: ${Math.round(16 * scaleFactor)}px;
    font-weight: 450;
    opacity: 0.72;
    line-height: 1.4;
  }
  .stage {
    width: 100%;
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2;
  }
  .qr-badge {
    position: absolute;
    bottom: ${Math.round(24 * scaleFactor)}px;
    right: ${Math.round(24 * scaleFactor)}px;
    background: rgba(255, 255, 255, 0.94);
    padding: ${Math.round(8 * scaleFactor)}px;
    border-radius: ${Math.round(12 * scaleFactor)}px;
    box-shadow: 0 ${Math.round(10 * scaleFactor)}px ${Math.round(28 * scaleFactor)}px rgba(0,0,0,0.16);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${Math.round(4 * scaleFactor)}px;
    z-index: 20;
  }
  .qr-badge img {
    width: ${Math.round(64 * scaleFactor)}px;
    height: ${Math.round(64 * scaleFactor)}px;
    display: block;
  }
  .qr-badge span {
    font-size: ${Math.round(9.5 * scaleFactor)}px;
    font-weight: 600;
    color: #18181b;
  }
</style>
</head>
<body>
  <div class="canvas">
    ${config.showNoise ? '<div class="noise"></div>' : ''}
    ${
      hasHeader
        ? `<div class="header">
            ${
              hasBrand
                ? `<div class="brand">
                    ${config.brandLogo ? `<img src="${config.brandLogo}" alt="Logo" />` : ''}
                    ${config.brandName.trim() ? `<span>${escapeHtml(config.brandName.trim())}</span>` : ''}
                   </div>`
                : ''
            }
            ${config.headline.trim() ? `<div class="headline">${escapeHtml(config.headline.trim())}</div>` : ''}
            ${config.subheadline.trim() ? `<div class="subheadline">${escapeHtml(config.subheadline.trim())}</div>` : ''}
           </div>`
        : ''
    }
    <div class="stage">
      ${stageContent}
    </div>
    ${
      qrDataUrl
        ? `<div class="qr-badge">
            <img src="${qrDataUrl}" alt="QR Code" />
            <span>${displayHost}</span>
           </div>`
        : ''
    }
  </div>
</body>
</html>`;
}

interface InteractionEvent {
  text?: string;
  ariaLabel?: string;
  id?: string;
}

async function replayInteractions(
  page: import('playwright-core').Page,
  interactions: InteractionEvent[]
) {
  for (const item of interactions) {
    try {
      if (item.id) {
        const byId = page.locator(`#${CSS.escape(item.id)}`).first();
        if (await byId.isVisible({ timeout: 600 })) {
          await byId.click({ timeout: 1000 });
          await page.waitForTimeout(250);
          continue;
        }
      }
      if (item.ariaLabel) {
        const byLabel = page.getByLabel(item.ariaLabel, { exact: false }).first();
        if (await byLabel.isVisible({ timeout: 600 })) {
          await byLabel.click({ timeout: 1000 });
          await page.waitForTimeout(250);
          continue;
        }
      }
      if (item.text) {
        const byRole = page.getByRole('button', { name: item.text, exact: false }).first();
        if (await byRole.isVisible({ timeout: 600 })) {
          await byRole.click({ timeout: 1000 });
          await page.waitForTimeout(250);
          continue;
        }
        const byText = page.getByText(item.text, { exact: false }).first();
        if (await byText.isVisible({ timeout: 600 })) {
          await byText.click({ timeout: 1000 });
          await page.waitForTimeout(250);
        }
      }
    } catch {
      // Ignore if element is no longer present or not clickable
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      config: StudioConfig;
      resolution: ExportResolution;
      format: ExportFormat;
      localImageDataUrl?: string | null;
      secondaryImageDataUrl?: string | null;
      interactions?: InteractionEvent[];
    };

    const config = body.config;
    const resolution: ExportResolution = body.resolution === '4k' ? '4k' : '2k';
    const format: ExportFormat =
      body.format === 'webp' || body.format === 'jpeg' ? body.format : 'png';
    const interactions = Array.isArray(body.interactions) ? body.interactions : [];

    const { width, height } = getExportDimensions(resolution, config.aspectRatio);
    const browser = await getBrowser();

    let screenshotDataUrl = body.localImageDataUrl || '';
    const targetUrl = normalizeUrl(config.url);

    if (!screenshotDataUrl) {
      const vpWidth =
        config.device === 'iphone'
          ? 390
          : Math.min(1920, Math.max(360, config.viewportWidth || 1440));
      const vpHeight = config.device === 'iphone' ? 844 : Math.round(vpWidth * (10 / 16));
      const dpr = resolution === '4k' ? 2 : 1.5;

      const captureContext = await browser.newContext({
        viewport: { width: vpWidth, height: vpHeight },
        deviceScaleFactor: dpr,
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
      });
      const capturePage = await captureContext.newPage();

      try {
        await capturePage.goto(targetUrl, {
          waitUntil: 'networkidle',
          timeout: 15000,
        });
      } catch {
        await capturePage.waitForTimeout(1200);
      }

      if (interactions.length > 0 && config.device !== 'iphone') {
        await replayInteractions(capturePage, interactions);
      }

      if (config.scrollY > 0) {
        await capturePage.evaluate((y) => window.scrollTo(0, y), config.scrollY);
        await capturePage.waitForTimeout(250);
      }

      const shotBuffer = await capturePage.screenshot({ type: 'png' });
      screenshotDataUrl = `data:image/png;base64,${shotBuffer.toString('base64')}`;
      await captureContext.close();
    }

    let secondaryScreenshotDataUrl = body.secondaryImageDataUrl || '';
    if (config.layoutMode !== 'single' && !secondaryScreenshotDataUrl) {
      if (config.layoutMode === 'duo-desktop-mobile' && !body.localImageDataUrl) {
        const mobContext = await browser.newContext({
          viewport: { width: 390, height: 844 },
          deviceScaleFactor: 2,
          userAgent:
            'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        });
        const mobPage = await mobContext.newPage();
        try {
          await mobPage.goto(targetUrl, { waitUntil: 'networkidle', timeout: 12000 });
        } catch {
          await mobPage.waitForTimeout(1000);
        }
        const mobBuffer = await mobPage.screenshot({ type: 'png' });
        secondaryScreenshotDataUrl = `data:image/png;base64,${mobBuffer.toString('base64')}`;
        await mobContext.close();
      } else {
        secondaryScreenshotDataUrl = screenshotDataUrl;
      }
    }

    let qrDataUrl: string | null = null;
    if (config.showQr) {
      qrDataUrl = await QRCode.toDataURL(targetUrl, {
        margin: 1,
        width: 256,
        color: { dark: '#09090b', light: '#ffffff' },
      });
    }

    const preset = BACKGROUND_PRESETS.find((b) => b.id === config.backgroundId);
    const isTransparent =
      Boolean(preset?.isTransparent) && !config.customBgImage && format === 'png';

    const renderContext = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    const renderPage = await renderContext.newPage();
    const html = buildExportHtml({
      width,
      height,
      config,
      screenshotDataUrl,
      secondaryScreenshotDataUrl,
      qrDataUrl,
    });

    await renderPage.setContent(html, { waitUntil: 'load' });
    const outputBuffer = await renderPage.screenshot({
      type: format,
      quality: format === 'png' ? undefined : 94,
      omitBackground: isTransparent,
    });
    await renderContext.close();

    const mimeMap: Record<ExportFormat, string> = {
      png: 'image/png',
      webp: 'image/webp',
      jpeg: 'image/jpeg',
    };

    const hostSlug = getDisplayHost(config.url).replace(/[^a-z0-9.-]/gi, '-');
    const filename = `${hostSlug}-${resolution}.${format}`;

    return new NextResponse(new Uint8Array(outputBuffer), {
      status: 200,
      headers: {
        'Content-Type': mimeMap[format],
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Export failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
