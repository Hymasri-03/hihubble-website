import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Minus, Move, Plus, RotateCcw } from 'lucide-react';
import { profileService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Button } from '@/components/ui';
import { createLocalMediaUrl } from '@/utils/format';
import { renderCroppedImageToDataUrl } from '@/utils/cropImage';

const COVER_PRESETS = [
  {
    id: 'pastel-lavender',
    label: 'Soft Lavender',
    gradient: 'linear-gradient(135deg, #ECE6FF 0%, #E5DEFF 55%, #F0EAFF 100%)',
  },
  {
    id: 'hubble-violet',
    label: 'Hubble Violet',
    gradient: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 55%, #6535EA 100%)',
  },
  {
    id: 'sunset-pink',
    label: 'Nebula Pink',
    gradient: 'linear-gradient(135deg, #6535EA 0%, #A855F7 50%, #FF3B8A 100%)',
  },
  {
    id: 'cosmic-night',
    label: 'Cosmic Night',
    gradient: 'linear-gradient(135deg, #140C2C 0%, #2C1B58 55%, #4C1D95 100%)',
  },
];

export function EditCoverModal({ open, onClose }) {
  const fileRef = useRef(null);
  const previewBoxRef = useRef(null);
  const imgRef = useRef(null);
  const dragStartRef = useRef({ x: 0, y: 0, startX: 0, startY: 0 });
  const pinchStartRef = useRef(null);

  const showToast = useToastStore((s) => s.showToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);

  const [selectedGradient, setSelectedGradient] = useState(
    currentUser.coverGradient || COVER_PRESETS[0].gradient
  );
  const [customImage, setCustomImage] = useState(currentUser.coverCustomImage || '');
  const [zoom, setZoom] = useState(100);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [hasImageChanges, setHasImageChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedGradient(currentUser.coverGradient || COVER_PRESETS[0].gradient);
      setCustomImage(currentUser.coverCustomImage || '');
      setZoom(100);
      setOffset({ x: 0, y: 0 });
      setDragging(false);
      setHasImageChanges(false);
    }
  }, [open, currentUser.coverGradient, currentUser.coverCustomImage]);

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCustomImage(createLocalMediaUrl(file));
    setZoom(100);
    setOffset({ x: 0, y: 0 });
    setHasImageChanges(true);
  };

  const handleResetAdjustments = () => {
    setZoom(100);
    setOffset({ x: 0, y: 0 });
    setHasImageChanges(true);
  };

  const handlePointerDown = (e) => {
    if (!customImage || e.pointerType === 'touch') return;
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
      x: Math.max(-260, Math.min(260, dragStartRef.current.startX + dx)),
      y: Math.max(-180, Math.min(180, dragStartRef.current.startY + dy)),
    });
    setHasImageChanges(true);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleTouchStart = (e) => {
    if (!customImage) return;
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
    if (!customImage) return;
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / Math.max(1, pinchStartRef.current.dist);
      const nextZoom = Math.round(
        Math.max(50, Math.min(250, pinchStartRef.current.startZoom * ratio))
      );
      setZoom(nextZoom);
      setHasImageChanges(true);
    } else if (e.touches.length === 1 && dragging) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setOffset({
        x: Math.max(-260, Math.min(260, dragStartRef.current.startX + dx)),
        y: Math.max(-180, Math.min(180, dragStartRef.current.startY + dy)),
      });
      setHasImageChanges(true);
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
    setDragging(false);
  };

  const handleWheel = (e) => {
    if (!customImage) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 5 : -5;
    setZoom((prev) => Math.max(50, Math.min(250, prev + step)));
    setHasImageChanges(true);
  };

  const handleSave = async () => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to customize your cover banner.');
      return;
    }
    setSaving(true);
    try {
      let finalBannerImage = customImage || '';
      if (customImage && (hasImageChanges || zoom !== 100 || offset.x !== 0 || offset.y !== 0)) {
        const box = previewBoxRef.current;
        const img = imgRef.current;
        const cropped = renderCroppedImageToDataUrl({
          imageElement: img,
          previewWidth: box?.clientWidth || 440,
          previewHeight: box?.clientHeight || 132,
          outputWidth: 1200,
          outputHeight: 360,
          fitMode: 'fill',
          zoom,
          rotation: 0,
          offset,
          backgroundColor: '#140C2C',
          quality: 0.88,
        });
        if (cropped) {
          finalBannerImage = cropped;
        }
      }

      await profileService.updateProfile({
        coverGradient: selectedGradient,
        coverCustomImage: finalBannerImage,
      });
      showToast('Cover banner updated!', 'success');
      onClose();
    } catch {
      showToast('Could not update cover banner', 'error');
    } finally {
      setSaving(false);
    }
  };

  const sliderPercent = ((zoom - 50) / (250 - 50)) * 100;

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      title="Edit Cover Banner"
      subtitle="Customize, zoom, and align your profile background banner"
    >
      <div className="space-y-4">
        {/* Interactive Banner Preview (10:3 aspect ratio matching Profile banner) */}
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
          className={`relative aspect-[10/3] w-full overflow-hidden rounded-2xl border border-hubble-purpleBorder select-none touch-none dark:border-cosmic-border ${
            customImage ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
          style={{ background: selectedGradient }}
        >
          {customImage && (
            <>
              <img
                ref={imgRef}
                src={customImage}
                alt="Cover banner preview"
                draggable={false}
                className="pointer-events-none h-full w-full object-cover"
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom / 100})`,
                  transformOrigin: 'center center',
                }}
              />
              <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                <Move className="h-2.5 w-2.5" aria-hidden="true" />
                Drag to align · {zoom}%
              </span>
            </>
          )}
        </div>

        {/* Zoom & Alignment Controls when a Banner Photo is selected */}
        {customImage && (
          <div className="space-y-2 rounded-2xl border border-hubble-purpleBorder/70 bg-hubble-purpleBg/45 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-hubble-textPrimary dark:text-white">
                Banner Zoom &amp; Position
              </span>
              <button
                type="button"
                onClick={handleResetAdjustments}
                className="focus-ring inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold text-hubble-primary hover:bg-hubble-purpleSoft dark:text-cosmic-accent dark:hover:bg-cosmic-surface"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Zoom out banner"
                onClick={() => {
                  setZoom((z) => Math.max(50, z - 10));
                  setHasImageChanges(true);
                }}
                className="focus-ring flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-hubble-purpleBorder bg-white text-hubble-textPrimary hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="range"
                min={50}
                max={250}
                value={zoom}
                aria-label="Banner zoom level"
                onChange={(e) => {
                  setZoom(Number(e.target.value));
                  setHasImageChanges(true);
                }}
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-[#FF3B8A]"
                style={{
                  background: `linear-gradient(90deg, #7C3AED 0%, #EC4899 ${sliderPercent}%, #E5DEFF ${sliderPercent}%)`,
                }}
              />
              <button
                type="button"
                aria-label="Zoom in banner"
                onClick={() => {
                  setZoom((z) => Math.min(250, z + 10));
                  setHasImageChanges(true);
                }}
                className="focus-ring flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-hubble-purpleBorder bg-white text-hubble-textPrimary hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[44px] text-right text-[11px] font-bold text-hubble-textPrimary dark:text-white">
                {zoom}%
              </span>
            </div>
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleUpload}
          className="hidden"
          aria-label="Upload cover banner image"
        />

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
            onClick={() => fileRef.current?.click()}
          >
            Upload Photo
          </Button>
          {customImage && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setCustomImage('');
                setZoom(100);
                setOffset({ x: 0, y: 0 });
                setHasImageChanges(false);
              }}
            >
              Use Gradient Instead
            </Button>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-hubble-textPrimary dark:text-cosmic-accent">
            Preset Themes
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {COVER_PRESETS.map((preset) => {
              const active = !customImage && selectedGradient === preset.gradient;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setCustomImage('');
                    setSelectedGradient(preset.gradient);
                    setZoom(100);
                    setOffset({ x: 0, y: 0 });
                  }}
                  className={`focus-ring overflow-hidden rounded-2xl border p-1.5 text-left transition-all ${
                    active
                      ? 'border-hubble-primary ring-2 ring-hubble-primary/30'
                      : 'border-hubble-purpleBorder dark:border-cosmic-border'
                  }`}
                >
                  <div
                    className="h-12 w-full rounded-xl"
                    style={{ background: preset.gradient }}
                  />
                  <p className="mt-1.5 px-1 text-xs font-semibold text-hubble-textPrimary dark:text-white">
                    {preset.label}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={handleSave}>
            Save Banner
          </Button>
        </div>
      </div>
    </AdaptiveModal>
  );
}
