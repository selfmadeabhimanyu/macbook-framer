'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Lock,
  RotateCw,
  X,
} from 'lucide-react';
import {
  getDisplayHost,
  getTiltTransform,
  normalizeUrl,
  type LoadMode,
  type StudioConfig,
} from '@/lib/studio';

export interface InteractionEvent {
  text?: string;
  ariaLabel?: string;
  id?: string;
}

interface MacBookFrameProps {
  config: StudioConfig;
  loadMode: LoadMode;
  reloadKey: number;
  canGoBack: boolean;
  canGoForward: boolean;
  localImage: string | null;
  iframeRef?: React.RefObject<HTMLIFrameElement | null>;
  overrideDevice?: StudioConfig['device'];
  overrideViewportWidth?: number;
  disableScale?: boolean;
  onNavigate: (url: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onLocalImageSelect: (dataUrl: string | null) => void;
  onScrollSync: (scrollY: number) => void;
  onInteraction?: (interaction: InteractionEvent) => void;
}

export function MacBookFrame({
  config,
  loadMode,
  reloadKey,
  canGoBack,
  canGoForward,
  localImage,
  iframeRef,
  overrideDevice,
  overrideViewportWidth,
  disableScale,
  onNavigate,
  onBack,
  onForward,
  onReload,
  onLocalImageSelect,
  onScrollSync,
  onInteraction,
}: MacBookFrameProps) {
  const [addressInput, setAddressInput] = useState(config.url);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [loadedKey, setLoadedKey] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportBoxWidth, setViewportBoxWidth] = useState(720);

  const currentLoadKey = `${loadMode}-${config.url}-${reloadKey}`;
  const isLoading = !localImage && loadedKey !== currentLoadKey;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setViewportBoxWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (!event.data || typeof event.data !== 'object') return;
      if (event.data.type === 'macbook-framer:navigate' && typeof event.data.url === 'string') {
        onNavigate(event.data.url);
      } else if (event.data.type === 'macbook-framer:scroll' && typeof event.data.scrollY === 'number') {
        onScrollSync(event.data.scrollY);
      } else if (event.data.type === 'macbook-framer:interaction' && event.data.interaction) {
        onInteraction?.(event.data.interaction as InteractionEvent);
      } else if (event.data.type === 'macbook-framer:loaded') {
        setLoadedKey(currentLoadKey);
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [currentLoadKey, onInteraction, onNavigate, onScrollSync]);

  const iframeSrc =
    loadMode === 'proxy'
      ? `/api/proxy?url=${encodeURIComponent(config.url)}&_r=${reloadKey}`
      : config.url;

  const activeDevice = overrideDevice ?? config.device;
  const isMacBook =
    activeDevice === 'macbook-black' || activeDevice === 'macbook-silver';
  const isStudioDisplay = activeDevice === 'studio-display';
  const isIphone = activeDevice === 'iphone';
  const isMinimalBar = activeDevice === 'minimal-bar';
  const isFrameless = activeDevice === 'frameless';
  const isSilver = activeDevice === 'macbook-silver';
  const isSafariDark = config.safariTheme === 'dark';

  const shadowAlpha = (config.shadow / 100) * 0.52;
  const tiltTransform = disableScale ? 'none' : getTiltTransform(config.tilt);
  const displayHost = getDisplayHost(config.url);

  // Desktop viewport scaling: render iframe at config.viewportWidth (e.g. 1440px)
  // and scale smoothly into the MacBook screen box so sites always show Desktop view.
  const targetVpWidth = isIphone
    ? 390
    : Math.max(360, overrideViewportWidth ?? (config.viewportWidth || 1440));
  const targetVpHeight = isIphone ? 844 : Math.round(targetVpWidth * (10 / 16));
  const iframeScale = viewportBoxWidth / targetVpWidth;

  function handleAddressSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsEditingAddress(false);
    if (localImage) onLocalImageSelect(null);
    onNavigate(addressInput);
  }

  function handleFile(file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLocalImageSelect(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  const windowRadius = isMacBook || isStudioDisplay ? 10 : config.borderRadius;

  if (isIphone) {
    return (
      <div
        className="flex flex-col items-center w-full transition-transform duration-300"
        style={{
          transform: `${disableScale ? '' : `scale(${config.scale / 100})`} ${tiltTransform === 'none' ? '' : tiltTransform}`,
          transformStyle: 'preserve-3d',
          transitionTimingFunction: 'var(--ease-out)',
        }}
      >
        <div
          className="relative w-full overflow-hidden"
          style={{
            padding: '8px',
            borderRadius: '30px',
            background: 'linear-gradient(180deg, #27272a 0%, #18181b 100%)',
            border: '2px solid #52525b',
            boxShadow: `0 24px 54px rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`,
          }}
        >
          <div
            ref={viewportRef}
            className="relative w-full aspect-[9/19.2] bg-white overflow-hidden"
            style={{ borderRadius: '22px' }}
          >
            {/* Dynamic Island */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 w-16 h-4 rounded-full bg-zinc-950" />
            {localImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={localImage}
                alt="Mobile screenshot"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div
                style={{
                  width: `${targetVpWidth}px`,
                  height: `${targetVpHeight}px`,
                  transform: `scale(${iframeScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <iframe
                  ref={iframeRef}
                  key={`${currentLoadKey}-mobile`}
                  src={iframeSrc}
                  title="Mobile website preview"
                  onLoad={() => setLoadedKey(currentLoadKey)}
                  style={{
                    width: `${targetVpWidth}px`,
                    height: `${targetVpHeight}px`,
                  }}
                  className="border-0 bg-white block"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                />
              </div>
            )}
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1/3 h-1 rounded-full bg-black/25 z-20" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center w-full transition-transform duration-300"
      style={{
        transform: `${disableScale ? '' : `scale(${config.scale / 100})`} ${tiltTransform === 'none' ? '' : tiltTransform}`,
        transformStyle: 'preserve-3d',
        transitionTimingFunction: 'var(--ease-out)',
      }}
    >
      {/* MacBook Lid / Studio Display / Browser Window */}
      <div
        className="relative w-full overflow-hidden transition-[border-color,background-color,box-shadow] duration-200"
        style={{
          padding: isMacBook || isStudioDisplay ? '10px 10px 14px 10px' : '0px',
          borderRadius:
            isMacBook || isStudioDisplay
              ? isStudioDisplay
                ? '16px'
                : '18px 18px 8px 8px'
              : `${windowRadius}px`,
          background:
            isMacBook || isStudioDisplay
              ? isSilver
                ? 'linear-gradient(180deg, #1f1f22 0%, #141416 100%)'
                : 'linear-gradient(180deg, #18181b 0%, #09090b 100%)'
              : 'transparent',
          border:
            isMacBook || isStudioDisplay
              ? `1.5px solid ${isSilver ? '#d4d4d8' : isStudioDisplay ? '#3f3f46' : '#2e2e32'}`
              : `1px solid ${isSafariDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'}`,
          boxShadow: `0 28px 64px rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`,
        }}
      >
        {/* MacBook Camera Notch */}
        {isMacBook && config.showNotch && (
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 z-20 flex items-center justify-center bg-zinc-950"
            style={{
              width: '92px',
              height: '13px',
              borderBottomLeftRadius: '7px',
              borderBottomRightRadius: '7px',
            }}
          >
            <div
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background:
                  'radial-gradient(circle at 35% 35%, #3b82f6 0%, #1e293b 65%, #09090b 100%)',
              }}
            />
          </div>
        )}

        {/* Inner Screen */}
        <div
          className={`w-full overflow-hidden flex flex-col ${
            isSafariDark ? 'bg-zinc-900' : 'bg-white'
          }`}
          style={{ borderRadius: `${windowRadius}px` }}
        >
          {/* Browser Chrome */}
          {!isFrameless &&
            (isMinimalBar ? (
              <div
                className={`relative h-8 px-3 flex items-center justify-center border-b select-none ${
                  isSafariDark
                    ? 'bg-gradient-to-b from-[#1e1e22] to-[#151518] border-white/10 text-zinc-300'
                    : 'bg-[#f7f7f9] border-black/8 text-zinc-700'
                }`}
              >
                <div className="absolute left-3 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                </div>
                <span className="text-[11px] font-medium opacity-75 truncate max-w-[60%] font-mono">
                  {normalizeUrl(config.url)}
                </span>
              </div>
            ) : (
              <div
                className={`relative h-9 px-3 flex items-center justify-between gap-3 border-b select-none ${
                  isSafariDark
                    ? 'bg-[#262629] border-white/10 text-zinc-300'
                    : 'bg-[#f5f5f7] border-black/10 text-zinc-700'
                }`}
              >
                {/* Left: Traffic Lights + History */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={onBack}
                      disabled={!canGoBack}
                      title="Back"
                      className="p-1 rounded-md disabled:opacity-30 hover:bg-black/5 active:scale-[0.95] transition-[transform,opacity,background-color] duration-150"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={onForward}
                      disabled={!canGoForward}
                      title="Forward"
                      className="p-1 rounded-md disabled:opacity-30 hover:bg-black/5 active:scale-[0.95] transition-[transform,opacity,background-color] duration-150"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Center: Interactive Safari URL Bar */}
                <form
                  onSubmit={handleAddressSubmit}
                  className={`relative flex-1 max-w-[380px] h-6 rounded-md flex items-center px-2.5 gap-1.5 transition-colors duration-150 ${
                    isSafariDark
                      ? 'bg-[#1c1c1e] text-zinc-200 focus-within:ring-1 focus-within:ring-white/25'
                      : 'bg-[#e8e8ec] text-zinc-800 focus-within:bg-white focus-within:ring-1 focus-within:ring-black/15'
                  }`}
                >
                  <Lock className="w-2.5 h-2.5 opacity-55 shrink-0" />
                  <input
                    type="text"
                    value={isEditingAddress ? addressInput : displayHost}
                    onFocus={() => {
                      setIsEditingAddress(true);
                      setAddressInput(config.url);
                    }}
                    onBlur={() => setIsEditingAddress(false)}
                    onChange={(e) => setAddressInput(e.target.value)}
                    aria-label="Safari address bar"
                    className="w-full bg-transparent text-[11px] font-medium outline-none text-center focus:text-left truncate font-mono"
                  />
                  <button
                    type="button"
                    onClick={onReload}
                    title="Reload page"
                    className="p-0.5 rounded opacity-60 hover:opacity-100 active:scale-[0.92] transition-[transform,opacity] duration-150 shrink-0"
                  >
                    <RotateCw className={`w-2.5 h-2.5 ${isLoading ? 'animate-spin' : ''}`} />
                  </button>

                  {isLoading && !localImage && (
                    <div className="absolute bottom-0 left-1 right-1 h-[1.5px] overflow-hidden rounded-full bg-blue-500/20">
                      <div className="h-full w-1/2 bg-[#007aff] animate-pulse rounded-full" />
                    </div>
                  )}
                </form>

                {/* Right: Upload Local Image */}
                <div className="flex items-center justify-end gap-1 shrink-0 w-[68px]">
                  <label
                    title="Drop or upload local screenshot"
                    className="p-1 rounded-md cursor-pointer opacity-70 hover:opacity-100 hover:bg-black/5 active:scale-[0.95] transition-[transform,opacity,background-color] duration-150"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFile(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
            ))}

          {/* Scaled Desktop Viewport */}
          <div
            ref={viewportRef}
            className="relative w-full aspect-[16/10] bg-white overflow-hidden"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
          >
            {localImage ? (
              <div className="relative w-full h-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={localImage}
                  alt="Uploaded screenshot"
                  className="w-full h-full object-cover object-top"
                />
                <button
                  type="button"
                  onClick={() => onLocalImageSelect(null)}
                  className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 text-zinc-900 text-xs font-medium backdrop-blur-md border border-black/10 shadow-sm hover:bg-white active:scale-[0.97] transition-[transform,background-color] duration-150"
                >
                  <X className="w-3 h-3" />
                  Clear image
                </button>
              </div>
            ) : (
              <div
                style={{
                  width: `${targetVpWidth}px`,
                  height: `${targetVpHeight}px`,
                  transform: `scale(${iframeScale})`,
                  transformOrigin: 'top left',
                }}
              >
                <iframe
                  ref={iframeRef}
                  key={currentLoadKey}
                  src={iframeSrc}
                  title="Live website preview"
                  onLoad={() => setLoadedKey(currentLoadKey)}
                  style={{
                    width: `${targetVpWidth}px`,
                    height: `${targetVpHeight}px`,
                  }}
                  className="border-0 bg-white block"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                />
              </div>
            )}

            {isDragOver && (
              <div className="absolute inset-0 z-30 bg-white/80 backdrop-blur-sm flex items-center justify-center border-2 border-dashed border-[#007aff]">
                <p className="text-sm font-medium text-zinc-900">
                  Drop screenshot to place in frame
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MacBook Aluminum Lower Base or Studio Display Stand */}
      {isMacBook && (
        <div
          className="relative flex justify-center"
          style={{
            width: '112%',
            height: '12px',
            borderBottomLeftRadius: '10px',
            borderBottomRightRadius: '10px',
            background: isSilver
              ? 'linear-gradient(180deg, #e4e4e7 0%, #c4c4c9 55%, #a1a1aa 100%)'
              : 'linear-gradient(180deg, #3f3f46 0%, #27272a 55%, #18181b 100%)',
            boxShadow: '0 14px 28px rgba(0, 0, 0, 0.25)',
          }}
        >
          <div
            className="opacity-70"
            style={{
              width: '84px',
              height: '4px',
              borderBottomLeftRadius: '4px',
              borderBottomRightRadius: '4px',
              background: isSilver ? '#a1a1aa' : '#18181b',
            }}
          />
        </div>
      )}

      {isStudioDisplay && (
        <div className="flex flex-col items-center">
          <div
            className="w-16 h-9"
            style={{
              background: 'linear-gradient(180deg, #a1a1aa 0%, #e4e4e7 50%, #d4d4d8 100%)',
            }}
          />
          <div
            className="w-32 h-2 rounded-sm"
            style={{
              background: 'linear-gradient(180deg, #e4e4e7 0%, #a1a1aa 100%)',
              boxShadow: '0 8px 18px rgba(0, 0, 0, 0.2)',
            }}
          />
        </div>
      )}
    </div>
  );
}
