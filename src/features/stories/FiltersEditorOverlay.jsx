import { useEffect, useState } from 'react';
import { Aperture, ArrowLeft, ImagePlus, Redo2, Undo2 } from 'lucide-react';

export const FILTER_PRESETS = [
  { id: 'original', label: 'Original', css: '' },
  { id: 'bright', label: 'Bright', css: 'brightness(1.18) contrast(1.04)' },
  { id: 'warm', label: 'Warm', css: 'sepia(0.32) saturate(1.3) brightness(1.05)' },
  { id: 'cool', label: 'Cool', css: 'sepia(0.18) hue-rotate(175deg) saturate(1.25) brightness(1.04)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(0.48) contrast(0.92) brightness(0.96)' },
  { id: 'bw', label: 'Black & White', css: 'grayscale(1) contrast(1.12)' },
  { id: 'hdr', label: 'HDR', css: 'contrast(1.3) saturate(1.32) brightness(1.02)' },
  { id: 'cinematic', label: 'Cinematic', css: 'contrast(1.16) saturate(0.85) sepia(0.16) brightness(0.95)' },
  { id: 'soft', label: 'Soft', css: 'brightness(1.08) contrast(0.88) saturate(0.92)' },
  { id: 'dream', label: 'Dream', css: 'brightness(1.1) saturate(1.18) hue-rotate(-18deg) contrast(0.94)' },
  { id: 'purple-glow', label: 'Purple Glow', css: 'sepia(0.32) hue-rotate(255deg) saturate(1.7) brightness(1.02)' },
  { id: 'cool-blue', label: 'Cool Blue', css: 'sepia(0.34) hue-rotate(175deg) saturate(1.75) brightness(1.05)' },
  { id: 'sepia', label: 'Sepia', css: 'sepia(0.78) contrast(1.02) brightness(0.97)' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(1.55) contrast(1.12) brightness(1.03)' },
  { id: 'mono', label: 'Mono', css: 'grayscale(1) contrast(1.38) brightness(0.9)' },
];

export function FiltersEditorOverlay({
  open,
  onClose,
  media,
  filterId,
  onChangeFilter,
  extraFilterCss = '',
  transformCss = 'none',
  onRequestUpload,
}) {
  const [history, setHistory] = useState([filterId || 'original']);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    if (open) {
      const initial = filterId || 'original';
      setHistory([initial]);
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

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const selectFilter = (nextId) => {
    if (nextId === filterId) return;
    const truncated = history.slice(0, historyIndex + 1);
    const nextHistory = [...truncated, nextId];
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    onChangeFilter(nextId);
  };

  const handleUndo = () => {
    if (!canUndo) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    onChangeFilter(history[nextIdx]);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    onChangeFilter(history[nextIdx]);
  };

  const activePresetCss = FILTER_PRESETS.find((f) => f.id === filterId)?.css || '';
  const combinedPreviewFilter = [activePresetCss, extraFilterCss].filter(Boolean).join(' ') || 'none';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filters Editor"
      className="fixed inset-0 z-50 flex flex-col bg-[#EBF0FA] dark:bg-cosmic-bg"
    >
      {/* Top Toolbar */}
      <header className="flex shrink-0 items-center gap-2 px-4 py-3 sm:px-5">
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
          aria-label="Undo filter change"
          className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
        >
          <Undo2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleRedo}
          disabled={!canRedo}
          aria-label="Redo filter change"
          className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3.5 py-2 text-xs font-semibold text-[#7C3AED] shadow-xs dark:bg-cosmic-elevated dark:text-cosmic-accent">
          <Aperture className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
        </div>
      </header>

      {/* Center White Preview Canvas */}
      <div className="flex min-h-0 flex-1 px-4 pb-4 sm:px-5">
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-3xl bg-white p-3 shadow-sm dark:bg-cosmic-surface sm:p-5">
          {media ? (
            media.isVideo ? (
              <video
                src={media.uri}
                controls
                playsInline
                muted
                className="max-h-full max-w-full rounded-xl object-contain transition-all duration-200"
                style={{
                  filter: combinedPreviewFilter,
                  transform: transformCss,
                }}
              />
            ) : (
              <img
                src={media.uri}
                alt={media.name || 'Filter preview'}
                className="max-h-full max-w-full rounded-xl object-contain transition-all duration-200"
                style={{
                  filter: combinedPreviewFilter,
                  transform: transformCss,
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
                Upload a photo or video to preview and apply filters.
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

      {/* Bottom White Filters Tray */}
      <section
        aria-label="Filter presets"
        className="shrink-0 rounded-t-3xl bg-white px-5 pb-5 pt-4 shadow-[0_-6px_24px_rgba(100,116,139,0.08)] dark:bg-cosmic-surface"
      >
        <div className="mb-3.5 flex items-center gap-2">
          <Aperture className="h-5 w-5 text-[#7C3AED] dark:text-cosmic-accent" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
            Filters
          </h2>
        </div>

        <div className="flex items-start gap-3 overflow-x-auto pb-1 scrollbar-none">
          {FILTER_PRESETS.map((preset) => {
            const isSelected = (filterId || 'original') === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectFilter(preset.id)}
                className="focus-ring group flex shrink-0 flex-col items-center gap-1.5 rounded-xl p-0.5"
              >
                <div
                  className={`relative h-[66px] w-[66px] overflow-hidden rounded-xl border transition-all sm:h-[72px] sm:w-[72px] ${
                    isSelected
                      ? 'border-[#7C3AED] ring-2 ring-[#7C3AED]/35 dark:border-cosmic-accent dark:ring-cosmic-accent/40'
                      : 'border-gray-200/80 group-hover:border-purple-300 dark:border-cosmic-border'
                  }`}
                >
                  {media ? (
                    media.isVideo ? (
                      <video
                        src={media.uri}
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                        style={{ filter: preset.css || 'none' }}
                      />
                    ) : (
                      <img
                        src={media.uri}
                        alt={preset.label}
                        className="h-full w-full object-cover"
                        style={{ filter: preset.css || 'none' }}
                      />
                    )
                  ) : (
                    <div
                      className="h-full w-full bg-gradient-to-br from-[#F3E8FF] via-[#E0E7FF] to-[#FCE7F3]"
                      style={{ filter: preset.css || 'none' }}
                    />
                  )}
                </div>
                <span
                  className={`max-w-[78px] truncate text-[11px] transition-colors ${
                    isSelected
                      ? 'font-bold text-[#7C3AED] dark:text-cosmic-accent'
                      : 'font-medium text-[#4B5563] group-hover:text-[#1E1B4B] dark:text-cosmic-muted dark:group-hover:text-white'
                  }`}
                >
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
