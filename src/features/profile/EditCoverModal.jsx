import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { profileService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Button } from '@/components/ui';
import { createLocalMediaUrl } from '@/utils/format';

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
  const showToast = useToastStore((s) => s.showToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);

  const [selectedGradient, setSelectedGradient] = useState(
    currentUser.coverGradient || COVER_PRESETS[0].gradient
  );
  const [customImage, setCustomImage] = useState(currentUser.coverCustomImage || '');
  const [saving, setSaving] = useState(false);

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomImage(createLocalMediaUrl(file));
  };

  const handleSave = async () => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to customize your cover banner.');
      return;
    }
    setSaving(true);
    try {
      await profileService.updateProfile({
        coverGradient: selectedGradient,
        coverCustomImage: customImage || '',
      });
      showToast('Cover banner updated!', 'success');
      onClose();
    } catch {
      showToast('Could not update cover banner', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      title="Edit Cover Banner"
      subtitle="Customize your profile background banner"
    >
      <div className="space-y-4">
        <div
          className="h-32 w-full overflow-hidden rounded-2xl border border-hubble-purpleBorder dark:border-cosmic-border"
          style={{ background: selectedGradient }}
        >
          {customImage && (
            <img
              src={customImage}
              alt="Cover banner preview"
              className="h-full w-full object-cover"
            />
          )}
        </div>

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
            <Button size="sm" variant="ghost" onClick={() => setCustomImage('')}>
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
