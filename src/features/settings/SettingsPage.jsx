import { useState } from 'react';
import { SettingsModal } from './SettingsModal';
import { EditProfileModal } from '@/features/profile/EditProfileModal';
import { EditCoverModal } from '@/features/profile/EditCoverModal';

export default function SettingsPage() {
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editCoverOpen, setEditCoverOpen] = useState(false);

  return (
    <div className="space-y-4">
      <SettingsModal
        embedded
        open
        onEditProfile={() => setEditProfileOpen(true)}
        onEditCover={() => setEditCoverOpen(true)}
      />
      <EditProfileModal open={editProfileOpen} onClose={() => setEditProfileOpen(false)} />
      <EditCoverModal open={editCoverOpen} onClose={() => setEditCoverOpen(false)} />
    </div>
  );
}
