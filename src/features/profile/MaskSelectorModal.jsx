import { useEffect, useRef, useState } from 'react';
import { Check, SlidersHorizontal, Upload, X } from 'lucide-react';
import mascotImg from '@/assets/mascot.png';
import { mediaUploadService } from '@/services';
import { useAppStore, useToastStore } from '@/store';

function createMascotSvgDataUri({ hoodColor, variant }) {
  let eyesAndMouth = '';
  if (variant === 'cool') {
    eyesAndMouth = `
      <rect x="33" y="45" width="15" height="9" rx="3" fill="#111827"/>
      <rect x="52" y="45" width="15" height="9" rx="3" fill="#111827"/>
      <rect x="48" y="48" width="4" height="2.5" fill="#111827"/>
      <rect x="35" y="47" width="5" height="2" rx="1" fill="#FFFFFF" opacity="0.45"/>
      <rect x="54" y="47" width="5" height="2" rx="1" fill="#FFFFFF" opacity="0.45"/>
      <path d="M44 61 Q50 66 56 61" fill="none" stroke="#1E1438" stroke-width="2.6" stroke-linecap="round"/>
    `;
  } else if (variant === 'wink') {
    eyesAndMouth = `
      <path d="M36 49 L43 51.5 L36 54" fill="none" stroke="#1E1438" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="59" cy="51" r="3.4" fill="#1E1438"/>
      <circle cx="60.2" cy="49.8" r="1.1" fill="#FFFFFF"/>
      <path d="M44 60 Q50 66 56 60" fill="none" stroke="#1E1438" stroke-width="2.6" stroke-linecap="round"/>
    `;
  } else {
    // cosmic / default happy
    eyesAndMouth = `
      <circle cx="41" cy="51" r="3.4" fill="#1E1438"/>
      <circle cx="42.2" cy="49.8" r="1.1" fill="#FFFFFF"/>
      <circle cx="59" cy="51" r="3.4" fill="#1E1438"/>
      <circle cx="60.2" cy="49.8" r="1.1" fill="#FFFFFF"/>
      <path d="M43 59.5 Q50 66.5 57 59.5" fill="none" stroke="#1E1438" stroke-width="2.8" stroke-linecap="round"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="16" fill="#140E33"/>
    <path d="M44 26 Q38 14 34 15" fill="none" stroke="${hoodColor}" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="33" cy="14" r="4" fill="${hoodColor}"/>
    <path d="M56 26 Q62 14 66 15" fill="none" stroke="${hoodColor}" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="67" cy="14" r="4" fill="${hoodColor}"/>
    <circle cx="50" cy="56" r="31" fill="${hoodColor}"/>
    <ellipse cx="50" cy="57" rx="22" ry="19.5" fill="#FDE6D8"/>
    <ellipse cx="34" cy="57" rx="4" ry="2.6" fill="#FDA4AF" opacity="0.7"/>
    <ellipse cx="66" cy="57" rx="4" ry="2.6" fill="#FDA4AF" opacity="0.7"/>
    ${eyesAndMouth}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const HUBBLE_MASCOTS = [
  {
    id: 'cool-hubble',
    name: 'Cool Hubble',
    edition: 'Shades edition',
    avatarUrl: createMascotSvgDataUri({ hoodColor: '#8B5CF6', variant: 'cool' }),
  },
  {
    id: 'classic-hubble',
    name: 'Classic Hubble',
    edition: 'Original edition',
    avatarUrl: mascotImg,
    isClassicAsset: true,
  },
  {
    id: 'wink-hubble',
    name: 'Wink Hubble',
    edition: 'Playful edition',
    avatarUrl: createMascotSvgDataUri({ hoodColor: '#9333EA', variant: 'wink' }),
  },
  {
    id: 'cosmic-hubble',
    name: 'Cosmic Hubble',
    edition: 'Stargazer edition',
    avatarUrl: createMascotSvgDataUri({ hoodColor: '#7C7CF8', variant: 'cosmic' }),
  },
];

export function MaskIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 8.8C4 7 7.6 6 12 6s8 1 8 2.8c0 4.8-2.3 8.7-5 8.7-1.4 0-2.3-.9-3-2.1-.7 1.2-1.6 2.1-3 2.1-2.7 0-5-3.9-5-8.7Z" />
      <line x1="7.5" y1="11.2" x2="10.2" y2="11.2" />
      <line x1="13.8" y1="11.2" x2="16.5" y2="11.2" />
    </svg>
  );
}

export function ProfileMaskArtwork({ maskId, className = 'h-6 w-6' }) {
  const mascot = HUBBLE_MASCOTS.find((m) => m.id === maskId);
  if (!mascot) return null;
  return (
    <img
      src={mascot.avatarUrl}
      alt={mascot.name}
      className={`rounded-lg bg-[#140E33] object-contain ${className}`}
    />
  );
}

export function MaskSelectorModal({ open, onClose, onProceedToAdjust }) {
  const showToast = useToastStore((s) => s.showToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const customMaskInputRef = useRef(null);

  const [selectedId, setSelectedId] = useState(
    currentUser?.selectedMaskId || 'cosmic-hubble'
  );

  useEffect(() => {
    if (open) {
      const existing = HUBBLE_MASCOTS.find((m) => m.id === currentUser?.selectedMaskId);
      setSelectedId(existing ? existing.id : 'cosmic-hubble');
    }
  }, [open, currentUser?.selectedMaskId]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedMascot =
    HUBBLE_MASCOTS.find((m) => m.id === selectedId) || HUBBLE_MASCOTS[3];

  const handleApplyDirect = () => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to set a Hubble Mascot.');
      return;
    }
    onClose();
    mediaUploadService.uploadAvatarInBackground({
      source: selectedMascot.avatarUrl,
      maskId: selectedMascot.id,
      onComplete: (result) => {
        showToast(
          result?.deduplicated
            ? `${selectedMascot.name} is already active!`
            : `Applied ${selectedMascot.name} to your profile!`,
          'success'
        );
      },
      onError: () => {
        showToast('Could not update profile mask', 'error');
      },
    });
  };

  const handleAdjust = () => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to set a Hubble Mascot.');
      return;
    }
    if (onProceedToAdjust) {
      onProceedToAdjust(selectedMascot);
    }
  };

  const handleQuickMaskUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to upload a mask image.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file', 'error');
      return;
    }
    onClose();
    mediaUploadService.uploadAvatarInBackground({
      source: file,
      maskId: null,
      onComplete: (result) => {
        showToast(
          result?.deduplicated ? 'Mask image already up to date!' : 'Mask image uploaded!',
          'success'
        );
      },
      onError: () => {
        showToast('Could not upload mask image', 'error');
      },
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose Hubble Mascot"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-cosmic-bg/70 backdrop-blur-sm sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-slide-up flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-hubble-purpleBorder bg-white shadow-2xl dark:border-cosmic-border dark:bg-cosmic-surface sm:rounded-3xl"
      >
        {/* Top Handle + Header */}
        <div className="px-5 pb-2 pt-3">
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-hubble-purpleBorder dark:bg-cosmic-border" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1E1438] dark:text-white">
                Choose Hubble Mascot
              </h2>
              <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                Select a mascot avatar as your profile picture
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mascot selector"
              className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hubble-purpleBg text-hubble-textPrimary transition-colors hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Selected Mascot Hero Preview */}
        <div className="flex flex-col items-center px-5 pb-4 pt-2 text-center">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-2 border-hubble-primary bg-[#140E33] p-1 shadow-hubble-sm dark:border-cosmic-accent">
            <img
              src={selectedMascot.avatarUrl}
              alt={selectedMascot.name}
              className="h-full w-full rounded-xl object-contain"
            />
          </div>
          <p className="mt-2 font-display text-sm font-bold text-[#1E1438] dark:text-white">
            {selectedMascot.name}
          </p>
          <p className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
            {selectedMascot.edition}
          </p>
          <input
            ref={customMaskInputRef}
            type="file"
            accept="image/*"
            onChange={handleQuickMaskUpload}
            className="hidden"
            aria-label="Quick upload custom mask image"
          />
          <button
            type="button"
            onClick={() => customMaskInputRef.current?.click()}
            className="focus-ring mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg/80 px-3.5 py-1.5 text-xs font-bold text-hubble-primary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Upload Custom Mask
          </button>
        </div>

        {/* 2-Column Wide Mascot Selection Grid */}
        <div className="overflow-y-auto px-5 pb-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {HUBBLE_MASCOTS.map((mascot) => {
              const isSelected = selectedId === mascot.id;
              return (
                <button
                  key={mascot.id}
                  type="button"
                  onClick={() => setSelectedId(mascot.id)}
                  className={`focus-ring flex flex-col items-center justify-center gap-2 rounded-2xl border px-4 py-4 text-center transition-all active:scale-[0.99] ${
                    isSelected
                      ? 'border-hubble-primary bg-[#FAF7FF] ring-1 ring-hubble-primary/30 dark:border-cosmic-accent dark:bg-cosmic-elevated'
                      : 'border-hubble-purpleBorder/60 bg-[#FAF9FF] hover:border-hubble-purpleBorder hover:bg-hubble-purpleBg/50 dark:border-cosmic-border dark:bg-cosmic-surfaceAlt dark:hover:bg-cosmic-elevated/70'
                  }`}
                >
                  <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-[#140E33] p-0.5">
                    <img
                      src={mascot.avatarUrl}
                      alt={mascot.name}
                      className="h-full w-full rounded-lg object-contain"
                    />
                    {isSelected && (
                      <span className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-hubble-primary text-white ring-2 ring-white dark:ring-cosmic-surface">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-bold text-[#1E1438] dark:text-white">
                    {mascot.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Action Buttons (Cancel + Optional Adjust + 1-Tap Set Mask) */}
        <div className="flex items-center gap-2.5 px-5 pb-4 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="focus-ring rounded-xl bg-hubble-purpleBg px-4 py-2.5 text-xs font-bold text-hubble-primary transition-colors hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-accent"
          >
            Cancel
          </button>
          {onProceedToAdjust && (
            <button
              type="button"
              onClick={handleAdjust}
              className="focus-ring inline-flex items-center justify-center gap-1.5 rounded-xl border border-hubble-purpleBorder bg-white px-4 py-2.5 text-xs font-bold text-hubble-textPrimary transition-colors hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Adjust
            </button>
          )}
          <button
            type="button"
            onClick={handleApplyDirect}
            className="focus-ring flex-1 rounded-xl bg-hubble-gradient py-2.5 text-xs font-bold text-white shadow-hubble-sm transition-all hover:brightness-105 active:scale-[0.99]"
          >
            Set Mask
          </button>
        </div>
      </div>
    </div>
  );
}
