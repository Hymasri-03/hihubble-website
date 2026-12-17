import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  SlidersVertical,
  Undo2,
} from 'lucide-react';

export const DEFAULT_ADJUSTMENTS = {
  brightness: 100,
  contrast: 100,
  temperature: 0,
  tint: 0,
  saturation: 100,
  vibrance: 100,
  sharpness: 0,
  blur: 0,
  opacity: 100,
};

const ADJUSTMENT_CONTROLS = [
  { key: 'brightness', label: 'Brightness', min: 0, max: 200, step: 1, defaultVal: 100, centered: false },
  { key: 'contrast', label: 'Contrast', min: 0, max: 200, step: 1, defaultVal: 100, centered: false },
  { key: 'temperature', label: 'Temperature', min: -100, max: 100, step: 1, defaultVal: 0, centered: true },
  { key: 'tint', label: 'Tint', min: -100, max: 100, step: 1, defaultVal: 0, centered: true },
  { key: 'saturation', label: 'Saturation', min: 0, max: 200, step: 1, defaultVal: 100, centered: false },
  { key: 'vibrance', label: 'Vibrance', min: 0, max: 200, step: 1, defaultVal: 100, centered: false },
  { key: 'sharpness', label: 'Sharpness', min: 0, max: 100, step: 1, defaultVal: 0, centered: false },
  { key: 'blur', label: 'Blur', min: 0, max: 100, step: 1, defaultVal: 0, centered: false },
  { key: 'opacity', label: 'Opacity', min: 0, max: 100, step: 1, defaultVal: 100, centered: false },
];

export function isAdjustmentsModified(adj) {
  if (!adj) return false;
  return Object.keys(DEFAULT_ADJUSTMENTS).some(
    (k) => (adj[k] ?? DEFAULT_ADJUSTMENTS[k]) !== DEFAULT_ADJUSTMENTS[k]
  );
}

export function buildAdjustmentFilterCss(adj) {
  const a = { ...DEFAULT_ADJUSTMENTS, ...(adj || {}) };
  const parts = [];

  const effectiveContrast = Math.round(a.contrast + a.sharpness * 0.35);
  const effectiveSaturate = Math.round((a.saturation / 100) * (a.vibrance / 100) * 100);

  if (a.brightness !== 100) parts.push(`brightness(${a.brightness}%)`);
  if (effectiveContrast !== 100) parts.push(`contrast(${effectiveContrast}%)`);
  if (effectiveSaturate !== 100) parts.push(`saturate(${effectiveSaturate}%)`);

  if (a.temperature > 0) {
    parts.push(`sepia(${(a.temperature / 100) * 0.45})`);
  } else if (a.temperature < 0) {
    parts.push(`hue-rotate(${Math.round(a.temperature * 0.25)}deg)`);
  }

  if (a.tint !== 0) {
    parts.push(`hue-rotate(${Math.round(a.tint * 0.9)}deg)`);
  }

  if (a.blur > 0) {
    parts.push(`blur(${(a.blur * 0.12).toFixed(1)}px)`);
  }

  return parts.join(' ');
}

export function AdjustEditorOverlay({
  open,
  onClose,
  media,
  adjustments,
  onApplyAdjustments,
  presetFilterCss = '',
  transformCss = 'none',
  onRequestUpload,
}) {
  const initialState = { ...DEFAULT_ADJUSTMENTS, ...(adjustments || {}) };
  const [draft, setDraft] = useState(initialState);
  const [history, setHistory] = useState([initialState]);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    if (open) {
      const normalized = { ...DEFAULT_ADJUSTMENTS, ...(adjustments || {}) };
      setDraft(normalized);
      setHistory([normalized]);
      setHistoryIndex(0);
    }
  }, [open, adjustments]);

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

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const pushHistory = (nextState) => {
    const truncated = history.slice(0, historyIndex + 1);
    const nextHistory = [...truncated, nextState];
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
  };

  const updateControl = (key, value, min, max, record = true) => {
    const clamped = Math.max(min, Math.min(max, Math.round(value)));
    const next = { ...draft, [key]: clamped };
    setDraft(next);
    if (record) {
      pushHistory(next);
    }
  };

  const handleResetAll = () => {
    const resetState = { ...DEFAULT_ADJUSTMENTS };
    setDraft(resetState);
    pushHistory(resetState);
  };

  const handleUndo = () => {
    if (!canUndo) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setDraft(history[nextIdx]);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setDraft(history[nextIdx]);
  };

  const handleApplyAndClose = () => {
    onApplyAdjustments(draft);
    onClose();
  };

  const combinedFilter =
    [presetFilterCss, buildAdjustmentFilterCss(draft)].filter(Boolean).join(' ') || 'none';
  const mediaOpacity = Math.max(0, Math.min(1, (draft.opacity ?? 100) / 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Adjust Editor"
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
            aria-label="Undo adjustment"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo adjustment"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3.5 py-2 text-xs font-semibold text-[#7C3AED] shadow-xs dark:bg-cosmic-elevated dark:text-cosmic-accent">
            <SlidersVertical className="h-4 w-4" aria-hidden="true" />
            <span>Adjust</span>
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
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-3xl bg-white p-4 shadow-sm dark:bg-cosmic-surface">
          {media ? (
            media.isVideo ? (
              <video
                src={media.uri}
                controls
                playsInline
                muted
                className="max-h-full max-w-full rounded-xl object-contain transition-all duration-150"
                style={{
                  filter: combinedFilter,
                  transform: transformCss,
                  opacity: mediaOpacity,
                }}
              />
            ) : (
              <img
                src={media.uri}
                alt={media.name || 'Adjust preview'}
                className="max-h-full max-w-full rounded-xl object-contain transition-all duration-150"
                style={{
                  filter: combinedFilter,
                  transform: transformCss,
                  opacity: mediaOpacity,
                }}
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
                Upload a photo or video to fine-tune adjustments.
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

      {/* Bottom White Adjust Panel */}
      <section
        aria-label="Adjustment controls"
        className="shrink-0 space-y-3.5 rounded-t-3xl bg-white px-5 pb-5 pt-4 shadow-[0_-6px_24px_rgba(100,116,139,0.08)] dark:bg-cosmic-surface"
      >
        {/* Header with Reset All */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersVertical
              className="h-5 w-5 text-[#7C3AED] dark:text-cosmic-accent"
              aria-hidden="true"
            />
            <h2 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
              Adjust
            </h2>
          </div>

          <button
            type="button"
            onClick={handleResetAll}
            className="focus-ring inline-flex items-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3 py-1.5 text-xs font-semibold text-[#7C3AED] transition hover:bg-[#EDE9FE] dark:bg-cosmic-elevated dark:text-cosmic-accent"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset All
          </button>
        </div>

        {/* Scrollable Sliders List */}
        <div className="max-h-[260px] space-y-4 overflow-y-auto pr-1">
          {ADJUSTMENT_CONTROLS.map((ctrl) => {
            const val = draft[ctrl.key] ?? ctrl.defaultVal;
            const pct = ((val - ctrl.min) / (ctrl.max - ctrl.min)) * 100;
            const trackBg = ctrl.centered
              ? '#E5E7EB'
              : `linear-gradient(to right, #7C3AED 0%, #7C3AED ${pct}%, #E5E7EB ${pct}%, #E5E7EB 100%)`;

            return (
              <div key={ctrl.key} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#1E1B4B] dark:text-white">
                    {ctrl.label}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateControl(ctrl.key, val - 5, ctrl.min, ctrl.max, true)}
                      disabled={val <= ctrl.min}
                      aria-label={`Decrease ${ctrl.label}`}
                      className="focus-ring flex h-6 w-6 items-center justify-center rounded-lg bg-[#F3EEFF] text-[#7C3AED] transition hover:bg-[#EDE9FE] disabled:opacity-40 dark:bg-cosmic-elevated dark:text-cosmic-accent"
                    >
                      <Minus className="h-3 w-3" />
                    </button>

                    <span className="min-w-[40px] rounded-lg bg-[#F8F6FF] px-2 py-0.5 text-center text-xs font-bold text-[#1E1B4B] dark:bg-cosmic-elevated dark:text-white">
                      {val}
                    </span>

                    <button
                      type="button"
                      onClick={() => updateControl(ctrl.key, val + 5, ctrl.min, ctrl.max, true)}
                      disabled={val >= ctrl.max}
                      aria-label={`Increase ${ctrl.label}`}
                      className="focus-ring flex h-6 w-6 items-center justify-center rounded-lg bg-[#F3EEFF] text-[#7C3AED] transition hover:bg-[#EDE9FE] disabled:opacity-40 dark:bg-cosmic-elevated dark:text-cosmic-accent"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  step={ctrl.step}
                  value={val}
                  onChange={(e) =>
                    updateControl(ctrl.key, Number(e.target.value), ctrl.min, ctrl.max, false)
                  }
                  onMouseUp={() => pushHistory(draft)}
                  onTouchEnd={() => pushHistory(draft)}
                  aria-label={ctrl.label}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[#7C3AED]"
                  style={{ background: trackBg }}
                />
              </div>
            );
          })}
        </div>

        {/* Cancel / Apply Footer Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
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
