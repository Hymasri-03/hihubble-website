import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Redo2,
  Star,
  Undo2,
  X,
} from 'lucide-react';

const STICKER_CATEGORIES = [
  {
    id: 'popular',
    label: 'Popular',
    items: ['✨', '🔥', '💖', '🎉', '🌟', '👀', '💯', '🚀', '👑', '⚡', '🌈', '💎'],
  },
  {
    id: 'vibes',
    label: 'Vibes',
    items: ['🎧', '🌙', '☀️', '🌊', '🌸', '🦋', '🔮', '☁️', '🌴', '🪩', '💫', '🍃'],
  },
  {
    id: 'fun',
    label: 'Fun',
    items: ['😂', '😎', '🤩', '🥳', '🤪', '😜', '🤓', '🤠', '👻', '👾', '🎮', '🍿'],
  },
  {
    id: 'love',
    label: 'Love',
    items: ['❤️', '💜', '💕', '💘', '🥰', '😍', '😘', '🫶', '🌹', '💌', '💋', '🧸'],
  },
  {
    id: 'celebration',
    label: 'Celebration',
    items: ['🎊', '🎈', '🎂', '🥂', '🏆', '🥇', '🎁', '🎆', '🎇', '🥳', '🙌', '👏'],
  },
  {
    id: 'animals',
    label: 'Animals',
    items: ['🐶', '🐱', '🦊', '🐼', '🐨', '🦄', '🦋', '🐙', '🐝', '🐬', '🐧', '🦁'],
  },
];

export function StickersEditorOverlay({
  open,
  onClose,
  media,
  stickers = [],
  onApplyStickers,
  filterCss = 'none',
  transformCss = 'none',
  opacity = 1,
  onRequestUpload,
}) {
  const stageRef = useRef(null);
  const [activeCategory, setActiveCategory] = useState('popular');
  const [draftStickers, setDraftStickers] = useState(stickers);
  const [history, setHistory] = useState([stickers]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [draggingId, setDraggingId] = useState(null);

  useEffect(() => {
    if (open) {
      const normalized = Array.isArray(stickers) ? stickers : [];
      setDraftStickers(normalized);
      setHistory([normalized]);
      setHistoryIndex(0);
      setActiveCategory('popular');
      setDraggingId(null);
    }
  }, [open, stickers]);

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

  const pushHistory = (nextList) => {
    const truncated = history.slice(0, historyIndex + 1);
    const nextHistory = [...truncated, nextList];
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
  };

  const handleAddSticker = (emoji) => {
    const offset = (draftStickers.length % 5) * 6;
    const next = [
      ...draftStickers,
      {
        id: `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        emoji,
        x: Math.min(82, 42 + offset),
        y: Math.min(82, 38 + offset),
      },
    ];
    setDraftStickers(next);
    pushHistory(next);
  };

  const handleRemoveSticker = (id) => {
    const next = draftStickers.filter((s) => s.id !== id);
    setDraftStickers(next);
    pushHistory(next);
  };

  const handleUndo = () => {
    if (!canUndo) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setDraftStickers(history[nextIdx]);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setDraftStickers(history[nextIdx]);
  };

  const handlePointerMove = (e) => {
    if (!draggingId || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    setDraftStickers((prev) =>
      prev.map((s) => (s.id === draggingId ? { ...s, x: xPct, y: yPct } : s))
    );
  };

  const handlePointerUp = () => {
    if (draggingId) {
      setDraggingId(null);
      pushHistory(draftStickers);
    }
  };

  const handleApplyAndClose = () => {
    onApplyStickers(draftStickers);
    onClose();
  };

  const currentCategory =
    STICKER_CATEGORIES.find((c) => c.id === activeCategory) || STICKER_CATEGORIES[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stickers Editor"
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
            aria-label="Undo sticker change"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo sticker change"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-[#374151] shadow-xs transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cosmic-surface dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3EEFF] px-3.5 py-2 text-xs font-semibold text-[#7C3AED] shadow-xs dark:bg-cosmic-elevated dark:text-cosmic-accent">
            <Star className="h-4 w-4" aria-hidden="true" />
            <span>Stickers</span>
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
          className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl bg-white p-4 shadow-sm dark:bg-cosmic-surface"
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
                src={media.uri}
                alt={media.name || 'Stickers preview'}
                draggable={false}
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
                Upload a photo or video to place stickers on it.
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

          {/* Draggable Sticker Overlays */}
          {draftStickers.map((stk, idx) => {
            const x = typeof stk.x === 'number' ? stk.x : 45 + (idx % 4) * 8;
            const y = typeof stk.y === 'number' ? stk.y : 35 + (idx % 4) * 8;
            return (
              <div
                key={stk.id}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDraggingId(stk.id);
                }}
                style={{ left: `${x}%`, top: `${y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-grab select-none active:cursor-grabbing"
              >
                <span className="block text-4xl drop-shadow-md transition-transform group-hover:scale-110">
                  {stk.emoji}
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => handleRemoveSticker(stk.id)}
                  aria-label="Remove sticker"
                  className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white opacity-0 shadow-sm transition group-hover:opacity-100 hover:bg-red-500"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom White Stickers Panel */}
      <section
        aria-label="Stickers picker"
        className="shrink-0 space-y-3.5 rounded-t-3xl bg-white px-5 pb-5 pt-4 shadow-[0_-6px_24px_rgba(100,116,139,0.08)] dark:bg-cosmic-surface"
      >
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 text-[#7C3AED] dark:text-cosmic-accent" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
            Stickers
          </h2>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
          {STICKER_CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`focus-ring shrink-0 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? 'border-[#7C3AED] bg-[#F3EEFF] text-[#7C3AED] dark:border-cosmic-accent dark:bg-cosmic-elevated dark:text-cosmic-accent'
                    : 'border-transparent bg-[#F3F4F6] text-[#1E1B4B] hover:bg-purple-50 dark:bg-cosmic-elevated/60 dark:text-cosmic-muted'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Sticker Tiles Row */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none">
          {currentCategory.items.map((emoji, idx) => (
            <button
              key={`${currentCategory.id}_${idx}`}
              type="button"
              onClick={() => handleAddSticker(emoji)}
              aria-label={`Add ${emoji} sticker`}
              className="focus-ring flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gray-100 bg-[#FAFAFC] text-2xl transition hover:scale-105 hover:border-purple-200 hover:bg-[#F3EEFF]/60 active:scale-95 dark:border-cosmic-border dark:bg-cosmic-elevated/70"
            >
              {emoji}
            </button>
          ))}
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
