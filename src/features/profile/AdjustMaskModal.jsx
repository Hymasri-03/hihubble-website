import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Square,
  UserSquare2,
  X,
} from 'lucide-react';
import { renderCroppedImageAsync } from '@/utils/cropImage';

export function AdjustMaskModal({ open, imageSrc, onClose, onSave }) {
  const [fitMode, setFitMode] = useState('fill'); // 'fit' | 'fill'
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  const imgRef = useRef(null);
  const previewBoxRef = useRef(null);
  const dragStartRef = useRef({ x: 0, y: 0, startX: 0, startY: 0 });
  const pinchStartRef = useRef(null);

  useEffect(() => {
    if (open) {
      setFitMode('fill');
      setZoom(100);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setSaving(false);
    }
  }, [open, imageSrc]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !imageSrc) return null;

  const handleReset = () => {
    setFitMode('fill');
    setZoom(100);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleFitMode = (mode) => {
    setFitMode(mode);
    setZoom(mode === 'fit' ? 85 : 100);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e) => {
    if (e.pointerType === 'touch') return;
    e.preventDefault();
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragging || e.pointerType === 'touch') return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({
      x: Math.max(-180, Math.min(180, dragStartRef.current.startX + dx)),
      y: Math.max(-180, Math.min(180, dragStartRef.current.startY + dy)),
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = { dist: Math.hypot(dx, dy), startZoom: zoom };
      setDragging(false);
    } else if (e.touches.length === 1) {
      setDragging(true);
      dragStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        startX: offset.x,
        startY: offset.y,
      };
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / Math.max(1, pinchStartRef.current.dist);
      const nextZoom = Math.round(
        Math.max(50, Math.min(250, pinchStartRef.current.startZoom * ratio))
      );
      setZoom(nextZoom);
    } else if (e.touches.length === 1 && dragging) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setOffset({
        x: Math.max(-180, Math.min(180, dragStartRef.current.startX + dx)),
        y: Math.max(-180, Math.min(180, dragStartRef.current.startY + dy)),
      });
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
    setDragging(false);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 5 : -5;
    setZoom((prev) => Math.max(50, Math.min(250, prev + step)));
  };

  const handleSaveCropped = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const img = imgRef.current;
      const box = previewBoxRef.current;
      const cropped = await renderCroppedImageAsync({
        imageElement: img,
        previewWidth: box?.clientWidth || 236,
        previewHeight: box?.clientHeight || 236,
        outputWidth: 400,
        outputHeight: 400,
        fitMode,
        zoom,
        rotation,
        offset,
        backgroundColor: '#140E33',
        quality: 0.82,
        maxBytes: 90 * 1024,
      });
      onSave(cropped || { fallbackSrc: imageSrc });
    } catch {
      onSave({ fallbackSrc: imageSrc });
    } finally {
      setSaving(false);
    }
  };

  const sliderPercent = ((zoom - 50) / (250 - 50)) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Adjust Mask"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-cosmic-bg/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] overflow-hidden rounded-3xl border border-hubble-purpleBorder bg-white p-5 shadow-2xl dark:border-cosmic-border dark:bg-cosmic-surface"
      >
        {/* Header: X | Adjust Mask | Reset */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Adjust Mask"
            className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-hubble-textPrimary transition-colors hover:bg-hubble-purpleBg dark:text-white dark:hover:bg-cosmic-elevated"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5 font-display text-base font-bold text-[#1E1438] dark:text-white">
            <UserSquare2 className="h-4 w-4 text-hubble-primary dark:text-cosmic-accent" />
            <span>Adjust Mask</span>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="focus-ring inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-hubble-primary transition-colors hover:bg-hubble-purpleBg dark:text-cosmic-accent dark:hover:bg-cosmic-elevated"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        {/* Fit Whole Photo | Fill Square | Rotate */}
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => handleFitMode('fit')}
            className={`focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all ${
              fitMode === 'fit'
                ? 'border-transparent bg-hubble-primary text-white shadow-sm'
                : 'border-hubble-purpleBorder/80 bg-white text-hubble-textPrimary hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white'
            }`}
          >
            <Maximize2 className="h-3 w-3" />
            Fit Whole Photo
          </button>

          <button
            type="button"
            onClick={() => handleFitMode('fill')}
            className={`focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all ${
              fitMode === 'fill'
                ? 'border-transparent bg-hubble-primary text-white shadow-sm'
                : 'border-hubble-purpleBorder/80 bg-white text-hubble-textPrimary hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white'
            }`}
          >
            <Square className="h-3 w-3" />
            Fill Square
          </button>

          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-hubble-purpleBorder/80 bg-white px-3 py-1.5 text-[11px] font-bold text-hubble-textPrimary transition-colors hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
          >
            <RotateCw className="h-3 w-3" />
            Rotate
          </button>
        </div>

        {/* Hint */}
        <p className="mt-2.5 text-center text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
          👆 Pinch with 2 fingers to zoom · Drag to move photo
        </p>

        {/* Interactive Rounded-Square Crop Preview */}
        <div className="mt-3 flex justify-center">
          <div
            ref={previewBoxRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onWheel={handleWheel}
            className="relative flex h-[236px] w-[236px] cursor-grab items-center justify-center overflow-hidden rounded-2xl border-2 border-hubble-primary bg-[#140E33] select-none touch-none active:cursor-grabbing dark:border-cosmic-accent"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Adjust profile mask preview"
              draggable={false}
              className={`pointer-events-none h-full w-full ${
                fitMode === 'fill' ? 'object-cover' : 'object-contain'
              }`}
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${
                  zoom / 100
                }) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
              }}
            />
            <span className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
              {zoom}%
            </span>
          </div>
        </div>

        {/* Zoom Slider Row */}
        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(50, z - 10))}
            className="focus-ring flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-hubble-purpleBorder bg-white text-hubble-textPrimary hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <input
            type="range"
            min={50}
            max={250}
            value={zoom}
            aria-label="Zoom level"
            onChange={(e) => setZoom(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-[#FF3B8A]"
            style={{
              background: `linear-gradient(90deg, #7C3AED 0%, #EC4899 ${sliderPercent}%, #E5DEFF ${sliderPercent}%)`,
            }}
          />

          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(250, z + 10))}
            className="focus-ring flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-hubble-purpleBorder bg-white text-hubble-textPrimary hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          <span className="min-w-[46px] rounded-lg border border-hubble-purpleBorder/80 bg-hubble-purpleBg/60 px-2 py-1 text-center text-[11px] font-bold text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white">
            {zoom} %
          </span>
        </div>

        {/* Save Profile Photo Button */}
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveCropped}
          className="focus-ring mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-white shadow-hubble-sm transition-all hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
          style={{
            background: 'linear-gradient(90deg, #7C3AED 0%, #EC4899 100%)',
          }}
        >
          <Check className="h-4 w-4" strokeWidth={2.5} />
          {saving ? 'Saving...' : 'Save Profile Photo'}
        </button>
      </div>
    </div>
  );
}
