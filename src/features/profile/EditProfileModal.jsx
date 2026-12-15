import { useEffect, useState } from 'react';
import { profileService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Button, Input } from '@/components/ui';

export function EditProfileModal({ open, onClose }) {
  const showToast = useToastStore((s) => s.showToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);

  const [name, setName] = useState(currentUser.name || '');
  const [handle, setHandle] = useState(currentUser.handle || '');
  const [bio, setBio] = useState(currentUser.bio || '');
  const [phoneNumber, setPhoneNumber] = useState(currentUser.phoneNumber || '');
  const [preferredOtpMethod, setPreferredOtpMethod] = useState(
    currentUser.preferredOtpMethod || 'SMS'
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(currentUser.name || '');
      setHandle(currentUser.handle || '');
      setBio(currentUser.bio || '');
      setPhoneNumber(currentUser.phoneNumber || '');
      setPreferredOtpMethod(currentUser.preferredOtpMethod || 'SMS');
    }
  }, [open, currentUser]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to edit your profile.');
      return;
    }
    if (!name.trim()) {
      showToast('Name is required', 'error');
      return;
    }
    const cleanHandle = handle.trim().startsWith('@')
      ? handle.trim()
      : `@${handle.trim().replace(/^@+/, '') || 'hymasri'}`;

    setSaving(true);
    try {
      await profileService.updateProfile({
        name: name.trim(),
        handle: cleanHandle,
        bio: bio.trim(),
        phoneNumber: phoneNumber.trim(),
        preferredOtpMethod,
      });
      showToast('Profile updated!', 'success');
      onClose();
    } catch {
      showToast('Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      title="Edit Profile"
      subtitle="Update name, handle, bio, phone & OTP"
    >
      <form onSubmit={handleSave} className="space-y-3.5">
        <Input
          label="Display Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
        />
        <Input
          label="Handle"
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="@hymasri"
        />
        <div>
          <label
            htmlFor="edit-profile-bio"
            className="mb-1.5 block text-xs font-semibold text-hubble-textPrimary dark:text-cosmic-accent"
          >
            Bio
          </label>
          <textarea
            id="edit-profile-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell hubbers about your universe..."
            className="focus-ring w-full resize-none rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg px-3.5 py-2.5 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
          />
        </div>
        <Input
          label="Phone Number"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="+91 98765 43210"
        />

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-hubble-textPrimary dark:text-cosmic-accent">
            Preferred OTP Method
          </span>
          <div className="grid grid-cols-2 gap-2">
            {['SMS', 'Email'].map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPreferredOtpMethod(method)}
                className={`focus-ring rounded-xl border py-2 text-xs font-bold transition-all ${
                  preferredOtpMethod === method
                    ? 'border-transparent bg-hubble-gradient text-white shadow-hubble-sm'
                    : 'border-hubble-purpleBorder bg-hubble-inputBg text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save Changes
          </Button>
        </div>
      </form>
    </AdaptiveModal>
  );
}
