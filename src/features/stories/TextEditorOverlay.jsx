import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ImagePlus,
  Pipette,
  Redo2,
  Type,
  Undo2,
} from 'lucide-react';

export const TEXT_COLOR_SWATCHES = [
  '#FFFFFF',
  '#000000',
  '#E5E7EB',
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#22C55E',
  '#2563EB',
  '#7C3AED',
  '#EC4899',
  '#06B6D4',
];

export const TEXT_FONT_OPTIONS = [
  { id: 'default', label: 'Default', className: 'font-sans font-bold' },
  { id: 'playful', label: 'Playful', className: 'font-display font-bold' },
  { id: 'serif', label: 'Serif', className: 'font-serif font-bold' },
  { id: 'mono', label: 'Mono', className: 'font-mono font-bold' },
  { id: 'caps', label: 'Bold Caps', className: 'font-sans font-extrabold uppercase tracking-wider' },
];

export function getTextFontClass(fontId) {
  return TEXT_FONT_OPTIONS.find((f) => f.id === fontId)?.className || TEXT_FONT_OPTIONS[0].className;
}

export function TextEditorOverlay({
  open,
  onClose,
  media,
  textOverlay = '',
  textColor = '#FFFFFF',
  textFont = 'default',
  onApplyText,
  filterCss = 'none',
  transformCss = 'none',
  opacity = 1,
  onRequestUpload,
}) {
  const stageRef = useRef(null);
  const mediaImgRef = useRef(null);

  const [draftText, setDraftText] = useState(textOverlay);
  const [draftColor, setDraftColor] = useState(textColor || '#FFFFFF');
  const [draftFont, setDraftFont] = useState(textFont || 'default');
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [dragging, setDragging] = useState(false);
  const [sampling, setSampling] = useState(false);

  const [history, setHistory] = useState([
    { text: textOverlay, color: textColor || '#FFFFFF', font: textFont || 'default' },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    if (open) {
      const init = {
        text: textOverlay || '',
        color: textColor || '#FFFFFF',
        font: textFont || 'default',
      };
      setDraftText(init.text);
      setDraftColor(init.color);
      setDraftFont(init.font);
      setHistory([init]);
      setHistoryIndex(0);
      setSampling(false);
      setDragging(false);
    }
  }, [open, textOverlay, textColor, textFont]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (sampling) {
          setSampling(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, sampling, onClose]);

  if (!open) return null;

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const pushState = (next) => {
    const truncated = history.slice(0, historyIndex + 1);
    const nextHistory = [...truncated, next];
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
  };

  const handleTextChange = (val) => {
    setDraftText(val);
    pushState({ text: val, color: draftColor, font: draftFont });
  };

  const handleColorChange = (hex) => {
    setDraftColor(hex);
    pushState({ text: draftText, color: hex, font: draftFont });
  };

  const handleFontChange = (fontId) => {
    setDraftFont(fontId);
    pushState({ text: draftText, color: draftColor, font: fontId });
  };

  const handleUndo = () => {
    if (!canUndo) return;
    const nextIdx = historyIndex - 1;
    const entry = history[nextIdx];
    setHistoryIndex(nextIdx);
    setDraftText(entry.text);
    setDraftColor(entry.color);
    setDraftFont(entry.font);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    const nextIdx = historyIndex + 1;
    const entry = history[nextIdx];
    setHistoryIndex(nextIdx);
    setDraftText(entry.text);
    setDraftColor(entry.color);
    setDraftFont(entry.font);
  };

  const handleSampleFromMedia = async () => {
    if (typeof window !== 'undefined' && 'EyeDropper' in window) {
      try {
        const dropper = new window.EyeDropper();
        const result = await dropper.open();
        if (result?.sRGBHex) {
          handleColorChange(result.sRGBHex);
        }
        return;
      } catch {
        // User cancelled or EyeDropper failed — fall back to click-to-sample
      }
    }
    setSampling((prev) => !prev);
  };

  const handleCanvasClickSample = (e) => {
    if (!sampling || !mediaImgRef.current) return;
    const img = mediaImgRef.current;
    const rect = img.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = Math.floor(((e.clientX - rect.left) / rect.width) * img.naturalWidth);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * img.naturalHeight);
    if (x < 0 || y < 0 || x >= img.naturalWidth || y >= img.naturalHeight) return;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
      const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      handleColorChange(hex);
    } catch {
      // Cross-origin image fallback: pick a harmonious brand color
      handleColorChange('#7C3AED');
    } finally {
      setSampling(false);
    }
  };

  const handlePointerMove = (e) => {
    if (!dragging || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
    setPos({ x: xPct, y: yPct });
  };

  const handlePointerUp = () => {
    if (dragging) setDragging(false);
  };

  const handleApplyAndClose = () => {
    onApplyText({
      text: draftText,
      color: draftColor,
      font: draftFont,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Text Editor"
      className="fixed inset-0 z-50 flex flex-col bg-[#EBF0FA] dark:bg-cosmic-bg"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* Top Toolbar */}
      <header className="flex shrink-0 items-center justify-between gap-2 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Share HUBBs"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            aria-label="Undo text change"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo text change"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3.5 py-2 text-xs font-semibold text-[#7C3AED] shadow-xs dark:bg-cosmic-elevated dark:text-cosmic-accent">
            <Type className="h-4 w-4" aria-hidden="true" />
            <span>Text</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleApplyAndClose}
          className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6333EA] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Done Editing
        </button>
      </header>

      {/* Center White Preview Canvas */}
      <div className="flex min-h-0 flex-1 px-4 pb-4 sm:px-5">
        <div
          ref={stageRef}
          className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl bg-white p-4 shadow-sm dark:bg-cosmic-surface ${
            sampling ? 'cursor-crosshair ring-2 ring-[#7C3AED]' : ''
          }`}
        >
          {media ? (
            media.isVideo ? (
              <video
                src={media.uri}
                controls
                playsInline
                muted
                className="max-h-full max-w-full rounded-xl object-contain"
                style={{ filter: filterCss, transform: transformCss, opacity }}
              />
            ) : (
              <img
                ref={mediaImgRef}
                src={media.uri}
                alt={media.name || 'Text preview'}
                crossOrigin="anonymous"
                draggable={false}
                onClick={handleCanvasClickSample}
                className="max-h-full max-w-full select-none rounded-xl object-contain"
                style={{ filter: filterCss, transform: transformCss, opacity }}
              />
            )
          ) : (
            <div className="flex flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#7C3AED] dark:bg-cosmic-elevated dark:text-cosmic-accent">
                <ImagePlus className="h-7 w-7" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#1E1B4B] dark:text-white">
                No media selected yet
              </p>
              <p className="mt-1 text-xs text-[#6B7280] dark:text-cosmic-muted">
                Upload a photo or video to preview your text overlay.
              </p>
              {onRequestUpload && (
                <button
                  type="button"
                  onClick={onRequestUpload}
                  className="focus-ring mt-4 inline-flex items-center gap-2 rounded-xl bg-hubble-gradient px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-105"
                >
                  <ImagePlus className="h-4 w-4" />
                  Add Photos/Videos
                </button>
              )}
            </div>
          )}

          {/* Live Draggable Text Overlay */}
          {draftText.trim() && (
            <div
              onPointerDown={(e) => {
                if (sampling) return;
                e.stopPropagation();
                setDragging(true);
              }}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-grab select-none active:cursor-grabbing"
            >
              <span
                className={`inline-block rounded-xl bg-black/30 px-4 py-1.5 text-xl drop-shadow-md backdrop-blur-[2px] ${getTextFontClass(
                  draftFont
                )}`}
                style={{ color: draftColor }}
              >
                {draftText}
              </span>
            </div>
          )}

          {sampling && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#1E1B4B]/85 px-3.5 py-1.5 text-xs font-semibold text-white shadow">
              Click anywhere on the image to sample a color
            </div>
          )}
        </div>
      </div>

      {/* Bottom White Text Panel */}
      <section
        aria-label="Text controls"
        className="shrink-0 space-y-3.5 rounded-t-3xl bg-white px-5 pb-5 pt-4 shadow-[0_-6px_24px_rgba(100,116,139,0.08)] dark:bg-cosmic-surface"
      >
        <div className="flex items-center gap-2">
          <Type className="h-5 w-5 text-[#7C3AED] dark:text-cosmic-accent" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
            Text
          </h2>
        </div>

        {/* Text Input */}
        <input
          type="text"
          value={draftText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Enter text..."
          aria-label="Enter text"
          className="focus-ring w-full rounded-xl border border-gray-200/80 bg-[#F3F4F6] px-4 py-3 text-sm text-[#1E1B4B] placeholder:text-gray-400 dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white dark:placeholder:text-cosmic-muted/70"
        />

        {/* Text Color Header + Sample from Media */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#1E1B4B] dark:text-white">Text Color</span>
            <button
              type="button"
              onClick={handleSampleFromMedia}
              className={`focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                sampling
                  ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                  : 'border-purple-200 bg-[#F8F6FF] text-[#7C3AED] hover:bg-[#F3EEFF] dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
              }`}
            >
              <Pipette className="h-3.5 w-3.5" aria-hidden="true" />
              Sample from Media
            </button>
          </div>

          {/* Color Swatches */}
          <div className="flex flex-wrap items-center gap-2.5">
            {TEXT_COLOR_SWATCHES.map((hex) => {
              const isSelected = draftColor.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => handleColorChange(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`focus-ring rounded-full transition-transform ${
                    isSelected
                      ? 'h-8 w-8 scale-105 ring-2 ring-[#4B5563] ring-offset-1 dark:ring-cosmic-accent'
                      : 'h-7 w-7 hover:scale-110'
                  } ${hex === '#FFFFFF' ? 'border border-gray-300' : ''}`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>
        </div>

        {/* Font Selector Row (Right-aligned) */}
        <div className="flex justify-end">
          <div className="relative">
            <select
              value={draftFont}
              onChange={(e) => handleFontChange(e.target.value)}
              aria-label="Text font style"
              className="focus-ring appearance-none rounded-xl border border-gray-200 bg-white py-2 pl-3.5 pr-9 text-xs font-semibold text-[#1E1B4B] shadow-2xs dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
            >
              {TEXT_FONT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Cancel / Apply Footer Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-0.5">
          <button
            type="button"
            onClick={onClose}
            className="focus-ring rounded-xl bg-[#F3F4F6] py-3 text-xs font-bold text-[#1E1B4B] transition hover:bg-gray-200 dark:bg-cosmic-elevated dark:text-white dark:hover:bg-cosmic-elevated/80 sm:text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApplyAndClose}
            className="focus-ring rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6333EA] py-3 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.99] sm:text-sm"
          >
            Apply
          </button>
        </div>
      </section>
    </div>
  );
}
