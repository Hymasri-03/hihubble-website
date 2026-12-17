import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crop,
  ImagePlus,
  Maximize2,
  Minus,
  Plus,
  Redo2,
  Undo2,
} from 'lucide-react';

export const CROP_RATIOS = [
  { id: 'free', label: 'Free', className: 'aspect-[4/3]', previewStyle: {} },
  { id: '1:1', label: '1:1', className: 'aspect-square max-w-[380px] mx-auto', aspect: '1 / 1' },
  { id: '4:5', label: '4:5', className: 'aspect-[4/5] max-w-[340px] mx-auto', aspect: '4 / 5' },
  { id: '3:4', label: '3:4', className: 'aspect-[3/4] max-w-[340px] mx-auto', aspect: '3 / 4' },
  { id: '16:9', label: '16:9', className: 'aspect-video', aspect: '16 / 9' },
  { id: '9:16', label: '9:16', className: 'aspect-[9/16] max-w-[300px] mx-auto', aspect: '9 / 16' },
  { id: 'story', label: 'Story', className: 'aspect-[9/16] max-w-[300px] mx-auto', aspect: '9 / 16' },
];

const MIN_ZOOM_PCT = 50;
const MAX_ZOOM_PCT = 250;

export function CropEditorOverlay({
  open,
  onClose,
  media,
  cropRatio,
  zoom,
  onChangeCropRatio,
  onChangeZoom,
  filterCss = 'none',
  rotation = 0,
  flipH = false,
  onRequestUpload,
}) {
  const [history, setHistory] = useState([
    { cropRatio: cropRatio || 'free', zoom: zoom || 1 },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setHistory([{ cropRatio: cropRatio || 'free', zoom: zoom || 1 }]);
      setHistoryIndex(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const zoomPct = Math.round((zoom || 1) * 100);
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const pushState = (nextCrop, nextZoom) => {
    const truncated = history.slice(0, historyIndex + 1);
    const nextHistory = [...truncated, { cropRatio: nextCrop, zoom: nextZoom }];
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
  };

  const handleSelectRatio = (nextRatio) => {
    if (nextRatio === cropRatio) return;
    onChangeCropRatio(nextRatio);
    pushState(nextRatio, zoom || 1);
  };

  const setZoomFromPct = (pct, recordHistory = true) => {
    const clamped = Math.max(MIN_ZOOM_PCT, Math.min(MAX_ZOOM_PCT, Math.round(pct)));
    const nextZoom = Number((clamped / 100).toFixed(2));
    onChangeZoom(nextZoom);
    if (recordHistory) {
      pushState(cropRatio || 'free', nextZoom);
    }
  };

  const handleUndo = () => {
    if (!canUndo) return;
    const nextIdx = historyIndex - 1;
    const entry = history[nextIdx];
    setHistoryIndex(nextIdx);
    onChangeCropRatio(entry.cropRatio);
    onChangeZoom(entry.zoom);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    const nextIdx = historyIndex + 1;
    const entry = history[nextIdx];
    setHistoryIndex(nextIdx);
    onChangeCropRatio(entry.cropRatio);
    onChangeZoom(entry.zoom);
  };

  const activeRatioObj = CROP_RATIOS.find((r) => r.id === (cropRatio || 'free')) || CROP_RATIOS[0];

  const transformParts = [];
  if (rotation) transformParts.push(`rotate(${rotation}deg)`);
  if (flipH) transformParts.push('scaleX(-1)');
  if ((zoom || 1) !== 1) transformParts.push(`scale(${zoom})`);
  const mediaTransform = transformParts.join(' ') || 'none';

  const sliderProgress = ((zoomPct - MIN_ZOOM_PCT) / (MAX_ZOOM_PCT - MIN_ZOOM_PCT)) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Crop and Aspect Editor"
      className="fixed inset-0 z-50 flex flex-col bg-[#EBF0FA] dark:bg-cosmic-bg"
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
            aria-label="Undo crop change"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo crop change"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3.5 py-2 text-xs font-semibold text-[#7C3AED] shadow-xs dark:bg-cosmic-elevated dark:text-cosmic-accent">
            <Crop className="h-4 w-4" aria-hidden="true" />
            <span>Crop</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6333EA] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Done Editing
        </button>
      </header>

      {/* Center White Preview Canvas */}
      <div className="flex min-h-0 flex-1 px-4 pb-4 sm:px-5">
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-3xl bg-white p-4 shadow-sm dark:bg-cosmic-surface">
          {media ? (
            <div
              className="relative flex h-full max-h-full max-w-full items-center justify-center overflow-hidden rounded-xl bg-gray-50/70 dark:bg-cosmic-elevated/40"
              style={
                activeRatioObj.aspect
                  ? { aspectRatio: activeRatioObj.aspect, height: '100%', width: 'auto' }
                  : { height: '100%', width: 'auto' }
              }
            >
              {media.isVideo ? (
                <video
                  src={media.uri}
                  controls
                  playsInline
                  muted
                  className="h-full w-full object-contain transition-transform duration-150"
                  style={{ filter: filterCss, transform: mediaTransform }}
                />
              ) : (
                <img
                  src={media.uri}
                  alt={media.name || 'Crop preview'}
                  className={`h-full w-full transition-transform duration-150 ${
                    activeRatioObj.aspect ? 'object-cover' : 'object-contain'
                  }`}
                  style={{ filter: filterCss, transform: mediaTransform }}
                />
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#7C3AED] dark:bg-cosmic-elevated dark:text-cosmic-accent">
                <ImagePlus className="h-7 w-7" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#1E1B4B] dark:text-white">
                No media selected yet
              </p>
              <p className="mt-1 text-xs text-[#6B7280] dark:text-cosmic-muted">
                Upload a photo or video to crop and adjust aspect ratio.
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
        </div>
      </div>

      {/* Bottom White Crop & Aspect Panel */}
      <section
        aria-label="Crop and Aspect controls"
        className="shrink-0 space-y-4 rounded-t-3xl bg-white px-5 pb-5 pt-4 shadow-[0_-6px_24px_rgba(100,116,139,0.08)] dark:bg-cosmic-surface"
      >
        <div className="flex items-center gap-2">
          <Crop className="h-5 w-5 text-[#7C3AED] dark:text-cosmic-accent" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
            Crop &amp; Aspect
          </h2>
        </div>

        {/* Zoom Bar */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-purple-100 bg-[#F8F6FF] px-3.5 py-2 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#7C3AED] dark:text-cosmic-accent">
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Zoom:</span>
            <span className="inline-flex min-w-[52px] items-center justify-center rounded-lg border border-purple-100 bg-white px-2 py-0.5 text-xs font-bold text-[#1E1B4B] shadow-2xs dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white">
              {zoomPct}
              <span className="ml-0.5 font-semibold text-[#7C3AED] dark:text-cosmic-accent">%</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoomFromPct(zoomPct - 10)}
              disabled={zoomPct <= MIN_ZOOM_PCT}
              aria-label="Zoom out"
              className="focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#6D28D9] transition hover:bg-[#DDD6FE] disabled:opacity-40 dark:bg-cosmic-surface dark:text-cosmic-accent"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomFromPct(zoomPct + 10)}
              disabled={zoomPct >= MAX_ZOOM_PCT}
              aria-label="Zoom in"
              className="focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#6D28D9] transition hover:bg-[#DDD6FE] disabled:opacity-40 dark:bg-cosmic-surface dark:text-cosmic-accent"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomFromPct(100)}
              className="focus-ring rounded-lg bg-[#EDE9FE] px-2.5 py-1 text-[11px] font-bold text-[#6D28D9] transition hover:bg-[#DDD6FE] dark:bg-cosmic-surface dark:text-cosmic-accent"
            >
              100%
            </button>
          </div>
        </div>

        {/* Purple Range Slider */}
        <div className="px-0.5">
          <input
            type="range"
            min={MIN_ZOOM_PCT}
            max={MAX_ZOOM_PCT}
            step={1}
            value={zoomPct}
            onChange={(e) => setZoomFromPct(Number(e.target.value), false)}
            onMouseUp={() => pushState(cropRatio || 'free', zoom || 1)}
            onTouchEnd={() => pushState(cropRatio || 'free', zoom || 1)}
            aria-label="Zoom percentage"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[#7C3AED]"
            style={{
              background: `linear-gradient(to right, #7C3AED 0%, #7C3AED ${sliderProgress}%, #E5E7EB ${sliderProgress}%, #E5E7EB 100%)`,
            }}
          />
        </div>

        {/* Aspect Ratio Grid (4 columns x 2 rows) */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {CROP_RATIOS.map((ratio) => {
            const isSelected = (cropRatio || 'free') === ratio.id;
            return (
              <button
                key={ratio.id}
                type="button"
                onClick={() => handleSelectRatio(ratio.id)}
                className={`focus-ring rounded-xl border py-2.5 text-center text-xs font-bold transition ${
                  isSelected
                    ? 'border-[#7C3AED] bg-[#F3EEFF] text-[#7C3AED] shadow-2xs dark:border-cosmic-accent dark:bg-cosmic-elevated dark:text-cosmic-accent'
                    : 'border-gray-200 bg-white text-[#1E1B4B] hover:border-purple-200 hover:bg-purple-50/40 dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated'
                }`}
              >
                {ratio.label}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
