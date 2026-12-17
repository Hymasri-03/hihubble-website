import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Undo2,
} from 'lucide-react';

const PRESET_ANGLES = [0, 90, 180, 270];

function normalizeAngle(deg) {
  const n = Math.round(deg) % 360;
  return n < 0 ? n + 360 : n;
}

export function RotateEditorOverlay({
  open,
  onClose,
  media,
  rotation = 0,
  onApplyRotation,
  filterCss = 'none',
  flipH = false,
  zoom = 1,
  onRequestUpload,
}) {
  const [draftAngle, setDraftAngle] = useState(normalizeAngle(rotation));
  const [history, setHistory] = useState([normalizeAngle(rotation)]);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    if (open) {
      const initial = normalizeAngle(rotation);
      setDraftAngle(initial);
      setHistory([initial]);
      setHistoryIndex(0);
    }
  }, [open, rotation]);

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

  const commitAngle = (nextDeg, recordHistory = true) => {
    const normalized = normalizeAngle(nextDeg);
    setDraftAngle(normalized);
    if (recordHistory && normalized !== history[historyIndex]) {
      const truncated = history.slice(0, historyIndex + 1);
      const nextHistory = [...truncated, normalized];
      setHistory(nextHistory);
      setHistoryIndex(nextHistory.length - 1);
    }
  };

  const handleUndo = () => {
    if (!canUndo) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setDraftAngle(history[nextIdx]);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setDraftAngle(history[nextIdx]);
  };

  const handleApplyAndClose = () => {
    onApplyRotation(draftAngle);
    onClose();
  };

  const transformParts = [];
  if (draftAngle) transformParts.push(`rotate(${draftAngle}deg)`);
  if (flipH) transformParts.push('scaleX(-1)');
  if (zoom !== 1) transformParts.push(`scale(${zoom})`);
  const mediaTransform = transformParts.join(' ') || 'none';

  const sliderProgress = (draftAngle / 359) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rotate Editor"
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
            aria-label="Undo rotation change"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo rotation change"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3.5 py-2 text-xs font-semibold text-[#7C3AED] shadow-xs dark:bg-cosmic-elevated dark:text-cosmic-accent">
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            <span>Rotate</span>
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
                className="max-h-full max-w-full rounded-xl object-contain transition-transform duration-150"
                style={{ filter: filterCss, transform: mediaTransform }}
              />
            ) : (
              <img
                src={media.uri}
                alt={media.name || 'Rotate preview'}
                className="max-h-full max-w-full rounded-xl object-contain transition-transform duration-150"
                style={{ filter: filterCss, transform: mediaTransform }}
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
                Upload a photo or video to rotate it.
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

      {/* Bottom White Rotate Panel */}
      <section
        aria-label="Rotate controls"
        className="shrink-0 space-y-3.5 rounded-t-3xl bg-white px-5 pb-5 pt-4 shadow-[0_-6px_24px_rgba(100,116,139,0.08)] dark:bg-cosmic-surface"
      >
        <div className="flex items-center gap-2">
          <RotateCw className="h-5 w-5 text-[#7C3AED] dark:text-cosmic-accent" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
            Rotate
          </h2>
        </div>

        {/* Current Rotation Row */}
        <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-[#FAFAFE] px-4 py-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/50">
          <span className="text-xs font-medium text-[#1E1B4B] dark:text-white">
            Current Rotation
          </span>
          <span className="rounded-lg bg-[#F3EEFF] px-2.5 py-1 text-xs font-bold text-[#1E1B4B] dark:bg-cosmic-surface dark:text-cosmic-accent">
            {draftAngle}°
          </span>
        </div>

        {/* 90° CCW / 90° CW Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => commitAngle(draftAngle - 90)}
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[#F3F4F6] py-2.5 text-xs font-bold text-[#1E1B4B] transition hover:bg-purple-50 hover:text-[#7C3AED] dark:bg-cosmic-elevated dark:text-white dark:hover:bg-cosmic-elevated/80"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            90° CCW
          </button>
          <button
            type="button"
            onClick={() => commitAngle(draftAngle + 90)}
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[#F3F4F6] py-2.5 text-xs font-bold text-[#1E1B4B] transition hover:bg-purple-50 hover:text-[#7C3AED] dark:bg-cosmic-elevated dark:text-white dark:hover:bg-cosmic-elevated/80"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            90° CW
          </button>
        </div>

        {/* 0° / 90° / 180° / 270° Presets */}
        <div className="grid grid-cols-4 gap-2.5">
          {PRESET_ANGLES.map((angle) => {
            const isSelected = draftAngle === angle;
            return (
              <button
                key={angle}
                type="button"
                onClick={() => commitAngle(angle)}
                className={`focus-ring rounded-xl border py-2.5 text-center text-xs font-bold transition ${
                  isSelected
                    ? 'border-[#7C3AED] bg-[#F3EEFF] text-[#7C3AED] dark:border-cosmic-accent dark:bg-cosmic-elevated dark:text-cosmic-accent'
                    : 'border-transparent bg-[#F3F4F6] text-[#1E1B4B] hover:border-purple-200 hover:bg-purple-50/50 dark:bg-cosmic-elevated/60 dark:text-white'
                }`}
              >
                {angle}°
              </button>
            );
          })}
        </div>

        {/* Fine Angle Header + Slider */}
        <div className="space-y-2 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#1E1B4B] dark:text-white">
              Fine Angle{' '}
              <span className="font-normal text-[#6B7280] dark:text-cosmic-muted">
                ({draftAngle}°)
              </span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => commitAngle(draftAngle - 1)}
                aria-label="Decrease angle by 1 degree"
                className="focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3EEFF] text-[#7C3AED] transition hover:bg-[#EDE9FE] dark:bg-cosmic-elevated dark:text-cosmic-accent"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => commitAngle(draftAngle + 1)}
                aria-label="Increase angle by 1 degree"
                className="focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3EEFF] text-[#7C3AED] transition hover:bg-[#EDE9FE] dark:bg-cosmic-elevated dark:text-cosmic-accent"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => commitAngle(draftAngle + 5)}
                className="focus-ring rounded-lg bg-[#F3EEFF] px-2.5 py-1 text-[11px] font-bold text-[#7C3AED] transition hover:bg-[#EDE9FE] dark:bg-cosmic-elevated dark:text-cosmic-accent"
              >
                +5°
              </button>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={359}
            step={1}
            value={draftAngle}
            onChange={(e) => commitAngle(Number(e.target.value), false)}
            onMouseUp={() => commitAngle(draftAngle, true)}
            onTouchEnd={() => commitAngle(draftAngle, true)}
            aria-label="Fine angle slider"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[#3B82F6]"
            style={{
              background: `linear-gradient(to right, #3B82F6 0%, #3B82F6 ${sliderProgress}%, #E5E7EB ${sliderProgress}%, #E5E7EB 100%)`,
            }}
          />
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
