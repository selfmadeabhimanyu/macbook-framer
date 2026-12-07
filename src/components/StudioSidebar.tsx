'use client';

import React, { useState } from 'react';
import { ImagePlus, Loader2, Sparkles, X } from 'lucide-react';
import {
  ASPECT_RATIOS,
  BACKGROUND_PRESETS,
  LAUNCH_TEMPLATES,
  VIEWPORT_PRESETS,
  getExportDimensions,
  normalizeUrl,
  type AspectRatioId,
  type DeviceFrame,
  type ExportFormat,
  type LayoutMode,
  type SafariTheme,
  type StudioConfig,
  type TiltPreset,
} from '@/lib/studio';

interface StudioSidebarProps {
  config: StudioConfig;
  format: ExportFormat;
  secondaryImage: string | null;
  onChange: (patch: Partial<StudioConfig>) => void;
  onFormatChange: (format: ExportFormat) => void;
  onSecondaryImageChange: (dataUrl: string | null) => void;
}

const DEVICES: { id: DeviceFrame; label: string }[] = [
  { id: 'macbook-black', label: 'MacBook Dark' },
  { id: 'macbook-silver', label: 'MacBook Silver' },
  { id: 'studio-display', label: 'Display' },
  { id: 'safari-window', label: 'Safari' },
  { id: 'minimal-bar', label: 'Minimal' },
  { id: 'iphone', label: 'iPhone' },
  { id: 'frameless', label: 'Frameless' },
];

const LAYOUTS: { id: LayoutMode; label: string }[] = [
  { id: 'single', label: 'Single' },
  { id: 'duo-desktop-mobile', label: 'Duo + iPhone' },
  { id: 'duo-side-by-side', label: 'Side by Side' },
  { id: 'duo-stack', label: 'Stack' },
];

const TILTS: { id: TiltPreset; label: string }[] = [
  { id: 'flat', label: 'Flat' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'perspective', label: '3D' },
];

const FORMATS: ExportFormat[] = ['png', 'webp', 'jpeg'];

function readFileAsDataUrl(file: File | undefined, cb: (dataUrl: string) => void) {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') cb(reader.result);
  };
  reader.readAsDataURL(file);
}

export function StudioSidebar({
  config,
  format,
  secondaryImage,
  onChange,
  onFormatChange,
  onSecondaryImageChange,
}: StudioSidebarProps) {
  const [extractingMeta, setExtractingMeta] = useState(false);

  const dim2k = getExportDimensions('2k', config.aspectRatio);
  const dim4k = getExportDimensions('4k', config.aspectRatio);

  const isMacBook =
    config.device === 'macbook-black' || config.device === 'macbook-silver';
  const isFixedFrame = isMacBook || config.device === 'studio-display' || config.device === 'iphone';

  async function handleFillFromUrl() {
    setExtractingMeta(true);
    try {
      const res = await fetch(
        `/api/meta?url=${encodeURIComponent(normalizeUrl(config.url))}`
      );
      if (res.ok) {
        const data = (await res.json()) as { title?: string; description?: string };
        onChange({
          headline: data.title || config.headline,
          subheadline: data.description || config.subheadline,
        });
      }
    } finally {
      setExtractingMeta(false);
    }
  }

  return (
    <aside className="w-[316px] shrink-0 border-l border-black/[0.08] bg-white/80 backdrop-blur-xl overflow-y-auto px-4 py-4 flex flex-col gap-5 select-none">
      {/* Launch Templates */}
      <section className="flex flex-col gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Templates
        </span>
        <div className="flex flex-wrap gap-1.5">
          {LAUNCH_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onChange(tpl.patch)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-black/[0.04] text-zinc-700 border border-black/[0.06] hover:bg-black/[0.08] active:scale-[0.97] transition-[transform,background-color] duration-150"
            >
              {tpl.name}
            </button>
          ))}
        </div>
      </section>

      {/* Canvas Aspect Ratio */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Canvas
          </span>
          <span className="text-[11px] font-mono tabular-nums text-zinc-400">
            {dim2k.width}×{dim2k.height} · {dim4k.width}×{dim4k.height}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {ASPECT_RATIOS.map((ar) => {
            const active = config.aspectRatio === ar.id;
            return (
              <button
                key={ar.id}
                type="button"
                onClick={() => onChange({ aspectRatio: ar.id as AspectRatioId })}
                className={`px-1.5 py-1.5 rounded-lg text-[11px] font-medium border active:scale-[0.97] transition-[transform,background-color,border-color,color] duration-150 truncate ${
                  active
                    ? 'bg-[#1d1d1f] text-white border-[#1d1d1f] shadow-xs'
                    : 'bg-black/[0.03] text-zinc-700 border-black/[0.07] hover:bg-black/[0.06]'
                }`}
              >
                {ar.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Layout Mode */}
      <section className="flex flex-col gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Layout
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {LAYOUTS.map((l) => {
            const active = config.layoutMode === l.id;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onChange({ layoutMode: l.id })}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border active:scale-[0.97] transition-[transform,background-color,border-color,color] duration-150 ${
                  active
                    ? 'bg-[#1d1d1f] text-white border-[#1d1d1f] shadow-xs'
                    : 'bg-black/[0.03] text-zinc-700 border-black/[0.07] hover:bg-black/[0.06]'
                }`}
              >
                {l.label}
              </button>
            );
          })}
        </div>

        {config.layoutMode !== 'single' && (
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-zinc-600">Second screen image</span>
            {secondaryImage ? (
              <button
                type="button"
                onClick={() => onSecondaryImageChange(null)}
                className="flex items-center gap-1 text-[11px] text-red-600 hover:text-red-700 font-medium"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            ) : (
              <label className="flex items-center gap-1 px-2 py-1 rounded-md bg-black/[0.04] hover:bg-black/[0.08] text-[11px] font-medium text-zinc-700 cursor-pointer">
                <ImagePlus className="w-3 h-3" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    readFileAsDataUrl(e.target.files?.[0], onSecondaryImageChange)
                  }
                />
              </label>
            )}
          </div>
        )}
      </section>

      {/* Background */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Background
          </span>
          {config.customBgImage ? (
            <button
              type="button"
              onClick={() => onChange({ customBgImage: null })}
              className="text-[11px] text-red-600 hover:text-red-700 font-medium"
            >
              Remove wallpaper
            </button>
          ) : (
            <label className="text-[11px] text-[#007aff] hover:underline font-medium cursor-pointer">
              Wallpaper
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  readFileAsDataUrl(e.target.files?.[0], (url) =>
                    onChange({ customBgImage: url })
                  )
                }
              />
            </label>
          )}
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {BACKGROUND_PRESETS.map((bg) => {
            const active = !config.customBgImage && config.backgroundId === bg.id;
            return (
              <button
                key={bg.id}
                type="button"
                title={bg.name}
                onClick={() => onChange({ backgroundId: bg.id, customBgImage: null })}
                className={`h-7 rounded-lg border active:scale-[0.95] transition-[transform,border-color,box-shadow] duration-150 ${
                  bg.isTransparent ? 'studio-checkerboard' : ''
                } ${
                  active
                    ? 'border-[#007aff] ring-2 ring-[#007aff]/25'
                    : 'border-black/10 hover:border-black/25'
                }`}
                style={bg.isTransparent ? undefined : { background: bg.css }}
              />
            );
          })}
          <label
            title="Custom color"
            className={`h-7 rounded-lg border cursor-pointer flex items-center justify-center overflow-hidden active:scale-[0.95] transition-[transform,border-color] duration-150 ${
              !config.customBgImage && config.backgroundId === 'custom'
                ? 'border-[#007aff] ring-2 ring-[#007aff]/25'
                : 'border-black/10 hover:border-black/25'
            }`}
            style={{ background: config.customBg }}
          >
            <input
              type="color"
              value={config.customBg}
              onChange={(e) =>
                onChange({
                  backgroundId: 'custom',
                  customBg: e.target.value,
                  customBgImage: null,
                })
              }
              className="opacity-0 w-full h-full cursor-pointer"
            />
          </label>
        </div>

        <label className="flex items-center justify-between pt-0.5 cursor-pointer">
          <span className="text-xs text-zinc-700">Subtle film grain</span>
          <input
            type="checkbox"
            checked={config.showNoise}
            onChange={(e) => onChange({ showNoise: e.target.checked })}
            className="accent-[#007aff] w-3.5 h-3.5 rounded cursor-pointer"
          />
        </label>
      </section>

      {/* Frame */}
      <section className="flex flex-col gap-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Frame
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {DEVICES.map((d) => {
            const active = config.device === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onChange({ device: d.id })}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border active:scale-[0.97] transition-[transform,background-color,border-color,color] duration-150 truncate ${
                  active
                    ? 'bg-[#1d1d1f] text-white border-[#1d1d1f] shadow-xs'
                    : 'bg-black/[0.03] text-zinc-700 border-black/[0.07] hover:bg-black/[0.06]'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>

        {config.device !== 'frameless' && config.device !== 'iphone' && (
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-black/[0.05]">
            {(['light', 'dark'] as SafariTheme[]).map((theme) => {
              const active = config.safariTheme === theme;
              return (
                <button
                  key={theme}
                  type="button"
                  onClick={() => onChange({ safariTheme: theme })}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize active:scale-[0.97] transition-[transform,background-color,color,box-shadow] duration-150 ${
                    active
                      ? 'bg-white text-[#1d1d1f] shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {theme} Bar
                </button>
              );
            })}
          </div>
        )}

        {isMacBook && (
          <label className="flex items-center justify-between pt-0.5 cursor-pointer">
            <span className="text-xs text-zinc-700">Camera notch</span>
            <input
              type="checkbox"
              checked={config.showNotch}
              onChange={(e) => onChange({ showNotch: e.target.checked })}
              className="accent-[#007aff] w-3.5 h-3.5 rounded cursor-pointer"
            />
          </label>
        )}
      </section>

      {/* Browser Viewport Width */}
      {config.device !== 'iphone' && (
        <section className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Browser Viewport
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {VIEWPORT_PRESETS.map((vp) => {
              const active = config.viewportWidth === vp.width;
              return (
                <button
                  key={vp.width}
                  type="button"
                  onClick={() => onChange({ viewportWidth: vp.width })}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border active:scale-[0.97] transition-[transform,background-color,border-color,color] duration-150 ${
                    active
                      ? 'bg-[#1d1d1f] text-white border-[#1d1d1f] shadow-xs'
                      : 'bg-black/[0.03] text-zinc-700 border-black/[0.07] hover:bg-black/[0.06]'
                  }`}
                >
                  {vp.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Tilt */}
      <section className="flex flex-col gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Angle
        </span>
        <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-black/[0.05]">
          {TILTS.map((t) => {
            const active = config.tilt === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChange({ tilt: t.id })}
                className={`px-2 py-1 rounded-md text-[11px] font-medium active:scale-[0.97] transition-[transform,background-color,color,box-shadow] duration-150 ${
                  active
                    ? 'bg-white text-[#1d1d1f] shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Sliders */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-zinc-600">Padding</span>
            <span className="font-mono tabular-nums text-zinc-500">{config.padding}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={96}
            value={config.padding}
            onChange={(e) => onChange({ padding: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-zinc-600">Scale</span>
            <span className="font-mono tabular-nums text-zinc-500">{config.scale}%</span>
          </div>
          <input
            type="range"
            min={65}
            max={105}
            value={config.scale}
            onChange={(e) => onChange({ scale: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-zinc-600">Shadow</span>
            <span className="font-mono tabular-nums text-zinc-500">{config.shadow}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={config.shadow}
            onChange={(e) => onChange({ shadow: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>

        {!isFixedFrame && (
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-600">Corners</span>
              <span className="font-mono tabular-nums text-zinc-500">
                {config.borderRadius}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={28}
              value={config.borderRadius}
              onChange={(e) => onChange({ borderRadius: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>
        )}
      </section>

      {/* Brand, Caption & QR */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Brand & Copy
          </span>
          <button
            type="button"
            disabled={extractingMeta}
            onClick={handleFillFromUrl}
            className="flex items-center gap-1 text-[11px] font-medium text-[#007aff] hover:underline disabled:opacity-50"
          >
            {extractingMeta ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Sparkles className="w-3 h-3" />
            )}
            Fill from URL
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            placeholder="Brand name"
            value={config.brandName}
            onChange={(e) => onChange({ brandName: e.target.value })}
            className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/[0.03] border border-black/[0.08] text-xs text-[#1d1d1f] placeholder:text-zinc-400 outline-none focus:bg-white focus:border-[#007aff]/60"
          />
          {config.brandLogo ? (
            <button
              type="button"
              onClick={() => onChange({ brandLogo: null })}
              className="px-2 py-1.5 rounded-lg bg-black/[0.04] text-[11px] text-red-600 font-medium"
            >
              Clear
            </button>
          ) : (
            <label className="px-2.5 py-1.5 rounded-lg bg-black/[0.04] hover:bg-black/[0.08] text-[11px] font-medium text-zinc-700 cursor-pointer shrink-0">
              Logo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  readFileAsDataUrl(e.target.files?.[0], (url) =>
                    onChange({ brandLogo: url })
                  )
                }
              />
            </label>
          )}
        </div>

        <input
          type="text"
          placeholder="Optional headline"
          value={config.headline}
          onChange={(e) => onChange({ headline: e.target.value })}
          className="w-full px-2.5 py-1.5 rounded-lg bg-black/[0.03] border border-black/[0.08] text-xs text-[#1d1d1f] placeholder:text-zinc-400 outline-none focus:bg-white focus:border-[#007aff]/60 transition-colors duration-150"
        />
        <input
          type="text"
          placeholder="Optional subheadline"
          value={config.subheadline}
          onChange={(e) => onChange({ subheadline: e.target.value })}
          className="w-full px-2.5 py-1.5 rounded-lg bg-black/[0.03] border border-black/[0.08] text-xs text-[#1d1d1f] placeholder:text-zinc-400 outline-none focus:bg-white focus:border-[#007aff]/60 transition-colors duration-150"
        />
        <label className="flex items-center justify-between pt-0.5 cursor-pointer">
          <span className="text-xs text-zinc-700">Show URL QR badge</span>
          <input
            type="checkbox"
            checked={config.showQr}
            onChange={(e) => onChange({ showQr: e.target.checked })}
            className="accent-[#007aff] w-3.5 h-3.5 rounded cursor-pointer"
          />
        </label>
      </section>

      {/* Export Format */}
      <section className="flex flex-col gap-2 mt-auto pt-3 border-t border-black/[0.08]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Export Format
        </span>
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-black/[0.05]">
          {FORMATS.map((f) => {
            const active = format === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => onFormatChange(f)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium uppercase active:scale-[0.97] transition-[transform,background-color,color,box-shadow] duration-150 ${
                  active
                    ? 'bg-white text-[#1d1d1f] shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          No login. No saved data. Everything renders locally.
        </p>
      </section>
    </aside>
  );
}
