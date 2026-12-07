export type DeviceFrame =
  | 'macbook-black'
  | 'macbook-silver'
  | 'studio-display'
  | 'safari-window'
  | 'minimal-bar'
  | 'iphone'
  | 'frameless';
export type LayoutMode =
  | 'single'
  | 'duo-desktop-mobile'
  | 'duo-side-by-side'
  | 'duo-stack';
export type SafariTheme = 'light' | 'dark';
export type AspectRatioId = '16:9' | 'og' | '16:10' | '4:3' | '4:5' | '1:1' | '9:16';
export type TiltPreset = 'flat' | 'left' | 'right' | 'perspective';
export type ExportResolution = '2k' | '4k';
export type ExportFormat = 'png' | 'webp' | 'jpeg';
export type LoadMode = 'proxy' | 'direct';

export interface BackgroundPreset {
  id: string;
  name: string;
  css: string;
  isDarkText?: boolean;
  isTransparent?: boolean;
}

export interface AspectRatioPreset {
  id: AspectRatioId;
  label: string;
  ratio: number;
}

export interface LaunchTemplate {
  id: string;
  name: string;
  patch: Partial<StudioConfig>;
}

export interface StudioConfig {
  url: string;
  device: DeviceFrame;
  layoutMode: LayoutMode;
  safariTheme: SafariTheme;
  aspectRatio: AspectRatioId;
  backgroundId: string;
  customBg: string;
  customBgImage: string | null;
  showNoise: boolean;
  padding: number;
  shadow: number;
  scale: number;
  borderRadius: number;
  tilt: TiltPreset;
  showNotch: boolean;
  headline: string;
  subheadline: string;
  brandName: string;
  brandLogo: string | null;
  showQr: boolean;
  viewportWidth: number;
  scrollY: number;
}

export const ASPECT_RATIOS: AspectRatioPreset[] = [
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: 'og', label: 'OG 1200×630', ratio: 1200 / 630 },
  { id: '16:10', label: '16:10', ratio: 16 / 10 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
];

export const VIEWPORT_PRESETS: { width: number; label: string }[] = [
  { width: 1440, label: 'Desktop 1440' },
  { width: 1280, label: 'Laptop 1280' },
  { width: 1024, label: 'Tablet 1024' },
  { width: 390, label: 'Mobile 390' },
];

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'alabaster',
    name: 'Alabaster',
    css: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
    isDarkText: true,
  },
  {
    id: 'sky',
    name: 'Sky Mist',
    css: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 50%, #bfdbfe 100%)',
    isDarkText: true,
  },
  {
    id: 'sage',
    name: 'Sage',
    css: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 55%, #bbf7d0 100%)',
    isDarkText: true,
  },
  {
    id: 'warm',
    name: 'Warm Sand',
    css: 'linear-gradient(135deg, #fafaf9 0%, #f5f5f4 50%, #e7e5e4 100%)',
    isDarkText: true,
  },
  {
    id: 'lavender',
    name: 'Lavender',
    css: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 55%, #ddd6fe 100%)',
    isDarkText: true,
  },
  {
    id: 'aurora',
    name: 'Aurora Mesh',
    css: 'radial-gradient(at 15% 20%, #dbeafe 0px, transparent 50%), radial-gradient(at 85% 15%, #fae8ff 0px, transparent 50%), radial-gradient(at 70% 85%, #dcfce7 0px, transparent 55%), #f8fafc',
    isDarkText: true,
  },
  {
    id: 'sunset',
    name: 'Sunset Mesh',
    css: 'radial-gradient(at 20% 25%, #fed7aa 0px, transparent 55%), radial-gradient(at 80% 75%, #fecdd3 0px, transparent 55%), #fff7ed',
    isDarkText: true,
  },
  {
    id: 'graphite',
    name: 'Graphite',
    css: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)',
  },
  {
    id: 'cobalt',
    name: 'Cobalt',
    css: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 55%, #60a5fa 100%)',
  },
  {
    id: 'transparent',
    name: 'Transparent',
    css: 'transparent',
    isDarkText: true,
    isTransparent: true,
  },
];

export const LAUNCH_TEMPLATES: LaunchTemplate[] = [
  {
    id: 'studio',
    name: 'Studio',
    patch: {
      device: 'macbook-black',
      layoutMode: 'single',
      aspectRatio: '16:9',
      backgroundId: 'sky',
      padding: 56,
      scale: 88,
      tilt: 'flat',
      safariTheme: 'light',
    },
  },
  {
    id: 'product-hunt',
    name: 'Product Hunt',
    patch: {
      device: 'macbook-silver',
      layoutMode: 'duo-desktop-mobile',
      aspectRatio: '16:9',
      backgroundId: 'aurora',
      padding: 48,
      scale: 92,
      tilt: 'flat',
      safariTheme: 'light',
      showQr: true,
    },
  },
  {
    id: 'og-card',
    name: 'OG Banner',
    patch: {
      device: 'minimal-bar',
      layoutMode: 'single',
      aspectRatio: 'og',
      backgroundId: 'alabaster',
      padding: 44,
      scale: 94,
      tilt: 'flat',
      safariTheme: 'dark',
    },
  },
  {
    id: 'x-launch',
    name: 'X Launch',
    patch: {
      device: 'studio-display',
      layoutMode: 'single',
      aspectRatio: '16:9',
      backgroundId: 'cobalt',
      padding: 52,
      scale: 88,
      tilt: 'left',
      safariTheme: 'dark',
    },
  },
  {
    id: 'mobile-story',
    name: 'Mobile',
    patch: {
      device: 'iphone',
      layoutMode: 'single',
      aspectRatio: '4:5',
      backgroundId: 'sunset',
      padding: 48,
      scale: 90,
      tilt: 'flat',
      viewportWidth: 390,
    },
  },
];

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  url: 'https://example.com',
  device: 'minimal-bar',
  layoutMode: 'single',
  safariTheme: 'dark',
  aspectRatio: 'og',
  backgroundId: 'alabaster',
  customBg: '#e2e8f0',
  customBgImage: null,
  showNoise: false,
  padding: 24,
  shadow: 45,
  scale: 97,
  borderRadius: 14,
  tilt: 'flat',
  showNotch: true,
  headline: '',
  subheadline: '',
  brandName: '',
  brandLogo: null,
  showQr: false,
  viewportWidth: 1440,
  scrollY: 0,
};

export function getExportDimensions(
  resolution: ExportResolution,
  aspectRatioId: AspectRatioId
): { width: number; height: number } {
  const width = resolution === '4k' ? 3840 : 2560;
  const preset = ASPECT_RATIOS.find((a) => a.id === aspectRatioId) ?? ASPECT_RATIOS[0];
  const height = Math.round(width / preset.ratio);
  return { width, height };
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://example.com';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('localhost') || trimmed.startsWith('127.0.0.1')) {
    return `http://${trimmed}`;
  }
  return `https://${trimmed}`;
}

export function getDisplayHost(rawUrl: string): string {
  try {
    const parsed = new URL(normalizeUrl(rawUrl));
    return parsed.host.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export function getTiltTransform(tilt: TiltPreset): string {
  switch (tilt) {
    case 'left':
      return 'perspective(1800px) rotateY(8deg) rotateX(2deg)';
    case 'right':
      return 'perspective(1800px) rotateY(-8deg) rotateX(2deg)';
    case 'perspective':
      return 'perspective(1600px) rotateX(10deg) rotateY(-6deg) rotateZ(1deg)';
    default:
      return 'none';
  }
}
