'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Globe,
  Laptop,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  BACKGROUND_PRESETS,
  DEFAULT_STUDIO_CONFIG,
  getDisplayHost,
  getExportDimensions,
  normalizeUrl,
  type ExportFormat,
  type ExportResolution,
  type LoadMode,
  type StudioConfig,
} from '@/lib/studio';
import { MacBookFrame, type InteractionEvent } from './MacBookFrame';
import { StudioSidebar } from './StudioSidebar';

const QUICK_URLS = [
  'https://example.com',
  'https://stripe.com',
  'https://linear.app',
  'https://vercel.com',
];

export function StudioApp() {
  const [config, setConfig] = useState<StudioConfig>(DEFAULT_STUDIO_CONFIG);
  const [urlInput, setUrlInput] = useState(DEFAULT_STUDIO_CONFIG.url);
  const [history, setHistory] = useState<string[]>([DEFAULT_STUDIO_CONFIG.url]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [loadMode, setLoadMode] = useState<LoadMode>('proxy');
  const [reloadKey, setReloadKey] = useState(0);
  const [format, setFormat] = useState<ExportFormat>('png');
  const [localImage, setLocalImage] = useState<string | null>(null);
  const [secondaryImage, setSecondaryImage] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [interactions, setInteractions] = useState<InteractionEvent[]>([]);
  const [exporting, setExporting] = useState<ExportResolution | 'copy' | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 960, height: 600 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setStageSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!config.showQr) return;
    let cancelled = false;
    QRCode.toDataURL(normalizeUrl(config.url), {
      margin: 1,
      width: 180,
      color: { dark: '#09090b', light: '#ffffff' },
    })
      .then((data) => {
        if (!cancelled) setQrDataUrl(data);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [config.showQr, config.url]);

  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              setLocalImage(reader.result);
            }
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const updateConfig = useCallback((patch: Partial<StudioConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const navigateTo = useCallback(
    (raw: string) => {
      const nextUrl = normalizeUrl(raw);
      setUrlInput(nextUrl);
      setInteractions([]);
      setConfig((prev) => ({ ...prev, url: nextUrl, scrollY: 0 }));
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        if (sliced[sliced.length - 1] === nextUrl) return sliced;
        const updated = [...sliced, nextUrl];
        setHistoryIndex(updated.length - 1);
        return updated;
      });
    },
    [historyIndex]
  );

  const handleBack = useCallback(() => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    const target = history[nextIdx];
    setHistoryIndex(nextIdx);
    setUrlInput(target);
    setConfig((prev) => ({ ...prev, url: target, scrollY: 0 }));
  }, [history, historyIndex]);

  const handleForward = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    const target = history[nextIdx];
    setHistoryIndex(nextIdx);
    setUrlInput(target);
    setConfig((prev) => ({ ...prev, url: target, scrollY: 0 }));
  }, [history, historyIndex]);

  const handleInteraction = useCallback((interaction: InteractionEvent) => {
    setInteractions((prev) => [...prev.slice(-9), interaction]);
  }, []);

  const handleExport = useCallback(
    async (resolution: ExportResolution, mode: 'download' | 'copy' = 'download') => {
      setErrorMsg(null);
      setExporting(mode === 'copy' ? 'copy' : resolution);
      try {
        let liveScrollY = config.scrollY;

        if (!localImage && loadMode === 'proxy' && iframeRef.current) {
          try {
            const win = iframeRef.current.contentWindow;
            if (win) {
              liveScrollY = Math.round(win.scrollY || 0);
            }
          } catch {
            // Ignore cross-origin access errors if any
          }
        }

        const res = await fetch('/api/export', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            config: { ...config, scrollY: liveScrollY },
            resolution,
            format: mode === 'copy' ? 'png' : format,
            localImageDataUrl: localImage,
            secondaryImageDataUrl: secondaryImage,
            interactions,
          }),
        });

        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || `Export failed (${res.status})`);
        }

        const blob = await res.blob();

        if (mode === 'copy') {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
          return;
        }

        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const hostSlug = getDisplayHost(config.url).replace(/[^a-z0-9.-]/gi, '-');
        link.href = objectUrl;
        link.download = `${hostSlug}-${resolution}.${format}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(objectUrl);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Export failed');
      } finally {
        setExporting(null);
      }
    },
    [config, format, interactions, loadMode, localImage, secondaryImage]
  );

  const ratioObj =
    ASPECT_RATIOS.find((a) => a.id === config.aspectRatio) ?? ASPECT_RATIOS[0];
  const availW = Math.max(320, stageSize.width - 56);
  const availH = Math.max(240, stageSize.height - 56);
  let canvasW = availW;
  let canvasH = canvasW / ratioObj.ratio;
  if (canvasH > availH) {
    canvasH = availH;
    canvasW = canvasH * ratioObj.ratio;
  }

  const bgPreset = BACKGROUND_PRESETS.find((b) => b.id === config.backgroundId);
  const isTransparent = Boolean(bgPreset?.isTransparent) && !config.customBgImage;
  const bgCss = config.customBgImage
    ? `url("${config.customBgImage}") center / cover no-repeat`
    : config.backgroundId === 'custom'
      ? config.customBg
      : bgPreset?.css ?? BACKGROUND_PRESETS[0].css;
  const isDarkText =
    config.backgroundId === 'custom' || config.customBgImage
      ? true
      : Boolean(bgPreset?.isDarkText);

  const isMacBookDevice =
    config.device === 'macbook-black' || config.device === 'macbook-silver';
  const isStudioDisplayDevice = config.device === 'studio-display';
  const isIphoneDevice = config.device === 'iphone';
  const previewScaleFactor = canvasW / 1280;
  const previewPadPx = config.padding * previewScaleFactor;
  const previewAvailW = Math.max(100, canvasW - previewPadPx * 2);
  const previewHasHeader = Boolean(
    config.headline.trim() ||
      config.subheadline.trim() ||
      config.brandLogo ||
      config.brandName.trim()
  );
  const previewHeaderReserve = previewHasHeader ? 110 * previewScaleFactor : 0;
  const previewAvailH = Math.max(100, canvasH - previewPadPx * 2 - previewHeaderReserve);
  const previewExtraH =
    38 * previewScaleFactor +
    (isMacBookDevice
      ? 48 * previewScaleFactor
      : isStudioDisplayDevice
        ? 92 * previewScaleFactor
        : 0);
  const previewMaxVpH = Math.max(80, previewAvailH - previewExtraH);
  const previewFittedW = isIphoneDevice
    ? Math.min(previewAvailW, previewAvailH * 0.44)
    : Math.min(previewAvailW, previewMaxVpH * 1.6);

  const dim2k = getExportDimensions('2k', config.aspectRatio);
  const dim4k = getExportDimensions('4k', config.aspectRatio);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#f5f5f7] text-[#1d1d1f] overflow-hidden">
      {/* Top Frosted Toolbar */}
      <header className="h-14 shrink-0 border-b border-black/[0.08] px-4 flex items-center justify-between gap-4 bg-white/85 backdrop-blur-xl">
        {/* Left: Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-[#1d1d1f] flex items-center justify-center shadow-xs">
            <Laptop className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight text-[#1d1d1f]">
              MacBook Framer
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/[0.04] border border-black/[0.06] text-[10px] font-medium text-zinc-500">
              <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" />
              Local
            </span>
          </div>
        </div>

        {/* Center: URL Bar + Proxy/Direct Toggle */}
        <div className="flex items-center gap-2 flex-1 max-w-2xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (localImage) setLocalImage(null);
              navigateTo(urlInput);
            }}
            className="flex-1 flex items-center gap-1.5 bg-black/[0.04] border border-black/[0.08] rounded-lg px-2.5 h-9 focus-within:bg-white focus-within:border-[#007aff]/60 focus-within:ring-2 focus-within:ring-[#007aff]/15 transition-[background-color,border-color,box-shadow] duration-150"
          >
            <Globe className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste any website URL (e.g. stripe.com)"
              className="flex-1 bg-transparent text-xs font-mono text-[#1d1d1f] placeholder:text-zinc-400 outline-none"
            />
            <button
              type="submit"
              className="px-2.5 py-1 rounded-md bg-[#1d1d1f] text-white text-[11px] font-medium hover:bg-zinc-800 active:scale-[0.97] transition-[transform,background-color] duration-150"
            >
              Load
            </button>
          </form>

          {/* Segmented Proxy / Direct Toggle */}
          <div
            className="hidden md:flex items-center bg-black/[0.05] rounded-lg p-0.5 h-9"
            title="Proxy strips X-Frame-Options so live sites load inside the frame. Use Direct for localhost."
          >
            {(['proxy', 'direct'] as LoadMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setLoadMode(mode)}
                className={`px-2.5 h-full rounded-md text-[11px] font-medium capitalize active:scale-[0.97] transition-[transform,background-color,color,box-shadow] duration-150 ${
                  loadMode === mode
                    ? 'bg-white text-[#1d1d1f] shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Actions + 2K / 4K Export */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            title="Reset studio"
            onClick={() => {
              setConfig(DEFAULT_STUDIO_CONFIG);
              setUrlInput(DEFAULT_STUDIO_CONFIG.url);
              setLocalImage(null);
              setSecondaryImage(null);
              setErrorMsg(null);
            }}
            className="h-9 w-9 rounded-lg bg-white border border-black/[0.08] flex items-center justify-center text-zinc-500 hover:text-[#1d1d1f] hover:border-black/20 shadow-2xs active:scale-[0.97] transition-[transform,color,border-color] duration-150"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('2k', 'copy')}
            title="Copy 2K PNG to clipboard"
            className="h-9 px-3 rounded-lg bg-white border border-black/[0.08] flex items-center gap-1.5 text-xs font-medium text-[#1d1d1f] hover:border-black/20 shadow-2xs disabled:opacity-50 active:scale-[0.97] transition-[transform,border-color,opacity] duration-150"
          >
            {exporting === 'copy' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('2k', 'download')}
            title={`Download ${dim2k.width}×${dim2k.height} (${format.toUpperCase()})`}
            className="h-9 px-3.5 rounded-lg bg-white border border-black/[0.1] flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f] hover:bg-zinc-50 shadow-2xs disabled:opacity-50 active:scale-[0.97] transition-[transform,background-color,opacity] duration-150"
          >
            {exporting === '2k' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>2K</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('4k', 'download')}
            title={`Download ${dim4k.width}×${dim4k.height} (${format.toUpperCase()})`}
            className="h-9 px-3.5 rounded-lg bg-[#007aff] text-white flex items-center gap-1.5 text-xs font-semibold hover:bg-[#0066d6] shadow-xs disabled:opacity-50 active:scale-[0.97] transition-[transform,background-color,opacity] duration-150"
          >
            {exporting === '4k' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>4K</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 min-h-0 flex">
        {/* Center Canvas Stage */}
        <main className="flex-1 min-w-0 flex flex-col bg-[#f5f5f7] relative">
          {/* Quick Sample Strip */}
          <div className="h-9 px-4 border-b border-black/[0.06] bg-white/40 flex items-center justify-between text-[11px] text-zinc-500">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span>Try:</span>
              {QUICK_URLS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setLocalImage(null);
                    navigateTo(sample);
                  }}
                  className={`px-2 py-0.5 rounded-md font-mono active:scale-[0.97] transition-[transform,background-color,color] duration-150 ${
                    config.url === sample && !localImage
                      ? 'bg-[#1d1d1f] text-white'
                      : 'hover:bg-black/[0.06] hover:text-[#1d1d1f]'
                  }`}
                >
                  {getDisplayHost(sample)}
                </button>
              ))}
            </div>
            <span className="hidden lg:inline text-zinc-400">
              Desktop {config.viewportWidth}px view · Paste screenshot (Cmd+V)
            </span>
          </div>

          {/* Error Toast */}
          {errorMsg && (
            <div className="absolute top-12 left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-lg bg-white border border-red-200 text-red-700 text-xs flex items-center gap-3 shadow-lg">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-red-500 hover:text-red-800 font-medium"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Stage */}
          <div
            ref={stageRef}
            className="flex-1 min-h-0 flex items-center justify-center p-7 overflow-hidden"
          >
            <div
              className={`relative overflow-hidden flex flex-col items-center justify-center shadow-[0_20px_50px_rgba(0,0,0,0.08)] border border-black/[0.08] transition-[width,height] duration-200 ${
                config.padding === 0 ? 'rounded-none' : 'rounded-2xl'
              } ${isTransparent ? 'studio-checkerboard' : ''}`}
              style={{
                width: `${Math.round(canvasW)}px`,
                height: `${Math.round(canvasH)}px`,
                padding: `${Math.round(config.padding * (canvasW / 1280))}px`,
                background: isTransparent ? undefined : bgCss,
                gap: `${Math.round(20 * (canvasW / 1280))}px`,
                transitionTimingFunction: 'var(--ease-out)',
              }}
            >
              {config.showNoise && (
                <div
                  className="absolute inset-0 pointer-events-none opacity-[0.055]"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
                  }}
                />
              )}

              {(config.headline.trim() ||
                config.subheadline.trim() ||
                config.brandLogo ||
                config.brandName.trim()) && (
                <div
                  className={`text-center max-w-[80%] shrink-0 z-10 ${
                    isDarkText ? 'text-[#1d1d1f]' : 'text-white'
                  }`}
                >
                  {(config.brandLogo || config.brandName.trim()) && (
                    <div className="inline-flex items-center gap-2 mb-1.5 font-semibold text-xs">
                      {config.brandLogo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={config.brandLogo}
                          alt="Brand logo"
                          className="h-5 w-auto rounded"
                        />
                      )}
                      {config.brandName.trim() && <span>{config.brandName}</span>}
                    </div>
                  )}
                  {config.headline.trim() && (
                    <h2
                      className="font-semibold tracking-tight leading-tight"
                      style={{
                        fontSize: `${Math.max(14, Math.round(28 * (canvasW / 1280)))}px`,
                      }}
                    >
                      {config.headline}
                    </h2>
                  )}
                  {config.subheadline.trim() && (
                    <p
                      className="opacity-70 mt-1"
                      style={{
                        fontSize: `${Math.max(10, Math.round(14 * (canvasW / 1280)))}px`,
                      }}
                    >
                      {config.subheadline}
                    </p>
                  )}
                </div>
              )}

              <div className="w-full flex-1 min-h-0 flex items-center justify-center z-10">
                {config.layoutMode === 'single' ? (
                  <div
                    className="w-full"
                    style={{ maxWidth: `${Math.round(previewFittedW)}px` }}
                  >
                    <MacBookFrame
                      config={config}
                      loadMode={loadMode}
                      reloadKey={reloadKey}
                      canGoBack={historyIndex > 0}
                      canGoForward={historyIndex < history.length - 1}
                      localImage={localImage}
                      iframeRef={iframeRef}
                      onNavigate={navigateTo}
                      onBack={handleBack}
                      onForward={handleForward}
                      onReload={() => setReloadKey((k) => k + 1)}
                      onLocalImageSelect={setLocalImage}
                      onScrollSync={(scrollY) => updateConfig({ scrollY })}
                      onInteraction={handleInteraction}
                    />
                  </div>
                ) : config.layoutMode === 'duo-desktop-mobile' ? (
                  <div className="relative flex items-end justify-center w-full max-w-[88%]">
                    <div className="w-[82%]">
                      <MacBookFrame
                        config={config}
                        overrideDevice={
                          config.device === 'iphone' ? 'macbook-black' : config.device
                        }
                        loadMode={loadMode}
                        reloadKey={reloadKey}
                        canGoBack={historyIndex > 0}
                        canGoForward={historyIndex < history.length - 1}
                        localImage={localImage}
                        iframeRef={iframeRef}
                        onNavigate={navigateTo}
                        onBack={handleBack}
                        onForward={handleForward}
                        onReload={() => setReloadKey((k) => k + 1)}
                        onLocalImageSelect={setLocalImage}
                        onScrollSync={(scrollY) => updateConfig({ scrollY })}
                        onInteraction={handleInteraction}
                      />
                    </div>
                    <div className="w-[22%] -ml-[10%] -mb-1 z-20">
                      <MacBookFrame
                        config={config}
                        overrideDevice="iphone"
                        overrideViewportWidth={390}
                        disableScale
                        loadMode={loadMode}
                        reloadKey={reloadKey}
                        canGoBack={false}
                        canGoForward={false}
                        localImage={secondaryImage ?? localImage}
                        onNavigate={navigateTo}
                        onBack={handleBack}
                        onForward={handleForward}
                        onReload={() => setReloadKey((k) => k + 1)}
                        onLocalImageSelect={setSecondaryImage}
                        onScrollSync={() => {}}
                      />
                    </div>
                  </div>
                ) : config.layoutMode === 'duo-side-by-side' ? (
                  <div className="flex items-center justify-center gap-4 w-full max-w-[94%]">
                    <div className="w-1/2">
                      <MacBookFrame
                        config={config}
                        overrideDevice={
                          config.device === 'iphone' ? 'safari-window' : config.device
                        }
                        loadMode={loadMode}
                        reloadKey={reloadKey}
                        canGoBack={historyIndex > 0}
                        canGoForward={historyIndex < history.length - 1}
                        localImage={localImage}
                        iframeRef={iframeRef}
                        onNavigate={navigateTo}
                        onBack={handleBack}
                        onForward={handleForward}
                        onReload={() => setReloadKey((k) => k + 1)}
                        onLocalImageSelect={setLocalImage}
                        onScrollSync={(scrollY) => updateConfig({ scrollY })}
                        onInteraction={handleInteraction}
                      />
                    </div>
                    <div className="w-1/2">
                      <MacBookFrame
                        config={config}
                        overrideDevice={
                          config.device === 'iphone' ? 'safari-window' : config.device
                        }
                        loadMode={loadMode}
                        reloadKey={reloadKey}
                        canGoBack={false}
                        canGoForward={false}
                        localImage={secondaryImage ?? localImage}
                        onNavigate={navigateTo}
                        onBack={handleBack}
                        onForward={handleForward}
                        onReload={() => setReloadKey((k) => k + 1)}
                        onLocalImageSelect={setSecondaryImage}
                        onScrollSync={() => {}}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="relative flex items-center justify-center w-full max-w-[78%]">
                    <div className="w-[82%] translate-x-6 -translate-y-4 opacity-90">
                      <MacBookFrame
                        config={config}
                        overrideDevice="minimal-bar"
                        disableScale
                        loadMode={loadMode}
                        reloadKey={reloadKey}
                        canGoBack={false}
                        canGoForward={false}
                        localImage={secondaryImage ?? localImage}
                        onNavigate={navigateTo}
                        onBack={handleBack}
                        onForward={handleForward}
                        onReload={() => setReloadKey((k) => k + 1)}
                        onLocalImageSelect={setSecondaryImage}
                        onScrollSync={() => {}}
                      />
                    </div>
                    <div className="w-[84%] absolute -translate-x-5 translate-y-4 z-20">
                      <MacBookFrame
                        config={config}
                        overrideDevice={
                          config.device === 'iphone' ? 'safari-window' : config.device
                        }
                        loadMode={loadMode}
                        reloadKey={reloadKey}
                        canGoBack={historyIndex > 0}
                        canGoForward={historyIndex < history.length - 1}
                        localImage={localImage}
                        iframeRef={iframeRef}
                        onNavigate={navigateTo}
                        onBack={handleBack}
                        onForward={handleForward}
                        onReload={() => setReloadKey((k) => k + 1)}
                        onLocalImageSelect={setLocalImage}
                        onScrollSync={(scrollY) => updateConfig({ scrollY })}
                        onInteraction={handleInteraction}
                      />
                    </div>
                  </div>
                )}
              </div>

              {config.showQr && qrDataUrl && (
                <div className="absolute bottom-3 right-3 bg-white/95 p-1.5 rounded-xl shadow-md border border-black/[0.06] flex flex-col items-center gap-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrDataUrl} alt="URL QR Code" className="w-11 h-11" />
                  <span className="text-[8px] font-semibold text-zinc-900 max-w-[56px] truncate">
                    {getDisplayHost(config.url)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Right Frosted Studio Inspector */}
        <StudioSidebar
          config={config}
          format={format}
          secondaryImage={secondaryImage}
          onChange={updateConfig}
          onFormatChange={setFormat}
          onSecondaryImageChange={setSecondaryImage}
        />
      </div>
    </div>
  );
}
