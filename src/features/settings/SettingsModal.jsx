import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Accessibility,
  Activity,
  Archive,
  Bell,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Grid,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Lock,
  LogOut,
  MessageCircle,
  Moon,
  Radio,
  RotateCcw,
  ScanFace,
  Settings as SettingsIcon,
  ShieldCheck,
  Sun,
  Trash2,
  User,
  UserX,
  X,
} from 'lucide-react';
import { authService, mediaUploadService } from '@/services';
import { useAppStore, useToastStore, useUploadStore } from '@/store';
import { Badge, Button, EmptyState, Input, Switch } from '@/components/ui';

function formatCompactDuration(seconds = 0) {
  const mins = Math.floor(Math.max(0, seconds) / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

const FAQ_ITEMS = [
  {
    q: 'How do I add music to Posts and Stories?',
    a: 'Tap Create Hub, New Post, or Add Story, then press Add Music to search songs, preview audio, choose a specific clip section, and pick a sticker style for Stories.',
  },
  {
    q: 'What are Hubbing and Hubbers?',
    a: 'Hubbing are people who follow you, and Hubbers are people you follow.',
  },
  {
    q: 'How does Guest Mode work?',
    a: 'Guest Mode lets you browse feeds, stories, and profiles in read-only mode without signing in.',
  },
  {
    q: 'How do I control who downloads my videos?',
    a: 'Toggle Video Downloads directly inside Settings. When turned off, other users cannot download your videos while you retain full access.',
  },
];

const EMPTY_ARRAY = Object.freeze([]);

export function SettingsModal({
  open = true,
  embedded = false,
  onClose,
  onEditProfile,
  onEditCover,
}) {
  const navigate = useNavigate();
  const avatarFileRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const showToast = useToastStore((s) => s.showToast);

  const themeMode = useAppStore((s) => s.themeMode);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const avatarUpload = useUploadStore((s) => s.avatarUpload);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const rawArchivedItems = useAppStore((s) => s.archivedItems);
  const archivedItems = rawArchivedItems || EMPTY_ARRAY;
  const restoreArchivedItem = useAppStore((s) => s.restoreArchivedItem);
  const deleteArchivedItem = useAppStore((s) => s.deleteArchivedItem);
  const rawActivityHistory = useAppStore((s) => s.activityHistory);
  const activityHistory = rawActivityHistory || EMPTY_ARRAY;
  const clearActivityHistory = useAppStore((s) => s.clearActivityHistory);
  const removeActivityItem = useAppStore((s) => s.removeActivityItem);
  const screenTime = useAppStore((s) => s.screenTime);
  const resetTodayScreenTime = useAppStore((s) => s.resetTodayScreenTime);
  const rawLiveHistory = useAppStore((s) => s.liveHistory);
  const liveHistory = rawLiveHistory || EMPTY_ARRAY;
  const deleteLiveSession = useAppStore((s) => s.deleteLiveSession);
  const rawBlockedUsers = useAppStore((s) => s.blockedUsers);
  const blockedUsers = rawBlockedUsers || EMPTY_ARRAY;
  const addBlockedUser = useAppStore((s) => s.addBlockedUser);
  const removeBlockedUser = useAppStore((s) => s.removeBlockedUser);
  const rawRestrictedUsers = useAppStore((s) => s.restrictedUsers);
  const restrictedUsers = rawRestrictedUsers || EMPTY_ARRAY;
  const addRestrictedUser = useAppStore((s) => s.addRestrictedUser);
  const removeRestrictedUser = useAppStore((s) => s.removeRestrictedUser);

  const [subScreen, setSubScreen] = useState('main');
  const [newBlockInput, setNewBlockInput] = useState('');
  const [newRestrictInput, setNewRestrictInput] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    if (!open && !embedded) {
      setSubScreen('main');
      setConfirmAction(null);
    }
  }, [open, embedded]);

  useEffect(() => {
    if (!open || embedded) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (confirmAction) {
          setConfirmAction(null);
        } else if (subScreen !== 'main') {
          setSubScreen('main');
        } else {
          onCloseRef.current?.();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, embedded, subScreen, confirmAction]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to change your avatar.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file', 'error');
      return;
    }
    mediaUploadService.uploadAvatarInBackground({
      source: file,
      maskId: null,
      onComplete: (result) => {
        showToast(
          result?.deduplicated ? 'Avatar is already up to date!' : 'Avatar updated!',
          'success'
        );
      },
      onError: () => {
        showToast('Could not upload avatar', 'error');
      },
    });
  };

  const handleSettingToggle = (key, val, label) => {
    updateSettings({ [key]: val });
    if (label) {
      showToast(`${label} ${val ? 'enabled' : 'disabled'}`, 'info');
    }
  };

  const activityStats = {
    likes: activityHistory.filter((a) => a.category === 'like').length,
    comments: activityHistory.filter((a) => a.category === 'comment').length,
    posts: activityHistory.filter((a) => a.category === 'post').length,
  };

  const subScreenTitles = {
    main: 'Settings',
    hubbs: 'Hubbs Settings',
    archive: 'Archive',
    activity: 'Your Activity',
    time_management: 'Time Management',
    live: 'Live Streaming & History',
    notifications: 'Notifications',
    accessibility: 'Accessibility',
    blocked: 'Blocked Accounts',
    restricted: 'Restricted Accounts',
    faq: 'FAQ',
    about: 'About Hi-Hubble',
    biometric_privacy: 'Biometric & Account Privacy',
    privacy: 'Privacy Policy',
    terms: 'Terms & Policy',
  };

  const renderMainMenu = () => (
    <div className="divide-y divide-hubble-purpleBorder/60 dark:divide-cosmic-border">
      {/* Avatar Banner Card matching Screenshot 2 */}
      <div className="pb-4">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-hubble-purpleBorder/80 bg-[#FBF9FF] p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-hubble-purpleBorder dark:ring-cosmic-border">
              <img
                src={avatarUpload.previewUrl || currentUser.avatarUrl}
                alt={currentUser.name}
                className="h-full w-full object-cover"
              />
              {(avatarUpload.status === 'optimizing' || avatarUpload.status === 'uploading') && (
                <div
                  role="status"
                  aria-label={`Uploading avatar ${avatarUpload.progress}%`}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#140C2C]/55"
                >
                  <svg className="h-8 w-8 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#C4A8FF"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={87.96}
                      strokeDashoffset={87.96 - (87.96 * avatarUpload.progress) / 100}
                      className="transition-[stroke-dashoffset] duration-150 ease-out"
                    />
                  </svg>
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#1E1438] dark:text-white">Avatar</p>
              <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                {avatarUpload.status === 'optimizing'
                  ? 'Optimizing image...'
                  : avatarUpload.status === 'uploading'
                    ? `Uploading avatar (${avatarUpload.progress}%)...`
                    : 'Upload or change your public avatar'}
              </p>
            </div>
          </div>
          <input
            ref={avatarFileRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
            aria-label="Upload new avatar"
          />
          <Button
            size="sm"
            leftIcon={<Camera className="h-3.5 w-3.5" />}
            onClick={() => avatarFileRef.current?.click()}
          >
            {avatarUpload.status === 'optimizing' || avatarUpload.status === 'uploading'
              ? `${avatarUpload.progress}%`
              : 'Change Avatar'}
          </Button>
        </div>
      </div>

      {/* Dark Mode Toggle */}
      <div className="flex items-center justify-between gap-3 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hubble-purpleBg text-hubble-primary dark:bg-cosmic-elevated dark:text-amber-300">
            {themeMode === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </span>
          <p className="text-sm font-bold text-[#1E1438] dark:text-white">Dark Mode</p>
        </div>
        <Switch
          checked={themeMode === 'dark'}
          onChange={() => toggleTheme()}
          label="Toggle Dark Mode"
        />
      </div>

      {/* Post Comments Toggle */}
      <div className="flex items-center justify-between gap-3 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hubble-purpleBg text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
            <MessageCircle className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#1E1438] dark:text-white">Post Comments</p>
            <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
              {settings.allowComments
                ? 'ON — Comments enabled for posts (editable per post)'
                : 'OFF — Comments disabled for posts by default'}
            </p>
          </div>
        </div>
        <Switch
          checked={Boolean(settings.allowComments)}
          onChange={(v) => handleSettingToggle('allowComments', v, 'Post Comments')}
          label="Toggle Post Comments"
        />
      </div>

      {/* Video Downloads Toggle */}
      <div className="flex items-center justify-between gap-3 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hubble-purpleBg text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
            {settings.allowVideoDownloads ? (
              <Download className="h-4 w-4" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#1E1438] dark:text-white">Video Downloads</p>
            <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
              {settings.allowVideoDownloads
                ? 'ON — Others can download your videos'
                : 'OFF — Downloads restricted for others (owner always allowed)'}
            </p>
          </div>
        </div>
        <Switch
          checked={Boolean(settings.allowVideoDownloads)}
          onChange={(v) => handleSettingToggle('allowVideoDownloads', v, 'Video Downloads')}
          label="Toggle Video Downloads"
        />
      </div>

      {/* Navigation Rows in exact Expo Screenshot order */}
      {[
        {
          id: 'edit_profile',
          icon: User,
          title: 'Edit Profile',
          subtitle: 'Update name, handle, bio, phone & OTP',
          onClick: () => {
            if (onEditProfile) {
              onEditProfile();
            } else {
              navigate('/profile');
            }
          },
        },
        {
          id: 'edit_cover',
          icon: ImageIcon,
          title: 'Edit Cover Banner',
          subtitle: 'Customize your profile background banner',
          onClick: () => {
            if (onEditCover) {
              onEditCover();
            } else {
              navigate('/profile');
            }
          },
        },
        {
          id: 'hubbs',
          icon: Grid,
          title: 'Hubbs Settings',
          subtitle: 'Privacy, remixes & upload quality',
          onClick: () => setSubScreen('hubbs'),
        },
        {
          id: 'archive',
          icon: Archive,
          title: 'Archive',
          subtitle: `Manage archived posts, reels & stories (${archivedItems.length})`,
          onClick: () => setSubScreen('archive'),
        },
        {
          id: 'activity',
          icon: Activity,
          title: 'Your Activity',
          subtitle: `Likes (${activityStats.likes}), comments (${activityStats.comments}), posts & history`,
          onClick: () => setSubScreen('activity'),
        },
        {
          id: 'time_management',
          icon: Clock,
          title: 'Time Management',
          subtitle: `Today: ${formatCompactDuration(screenTime?.todaySeconds)} · Daily reports & reminders`,
          onClick: () => setSubScreen('time_management'),
        },
        {
          id: 'live',
          icon: Radio,
          title: 'Live Streaming & History',
          subtitle: `Go live, manage broadcasts & past lives (${liveHistory.length})`,
          onClick: () => setSubScreen('live'),
        },
        {
          id: 'notifications',
          icon: Bell,
          title: 'Notifications',
          subtitle: 'Push alerts, likes, comments & new Hubbing',
          onClick: () => setSubScreen('notifications'),
        },
        {
          id: 'accessibility',
          icon: Accessibility,
          title: 'Accessibility',
          subtitle: 'Contrast, larger text, and reduced motion',
          onClick: () => setSubScreen('accessibility'),
        },
        {
          id: 'blocked',
          icon: UserX,
          iconBg: 'bg-[#FEE2E2] text-[#EF4444] dark:bg-red-950/70 dark:text-red-300',
          title: 'Blocked Accounts',
          subtitle: `Block and manage blocked people (${blockedUsers.length})`,
          onClick: () => setSubScreen('blocked'),
        },
        {
          id: 'restricted',
          icon: Lock,
          iconBg: 'bg-[#FEF3C7] text-[#D97706] dark:bg-amber-950/70 dark:text-amber-300',
          title: 'Restricted Accounts',
          subtitle: `Restrict interactions and comments (${restrictedUsers.length})`,
          onClick: () => setSubScreen('restricted'),
        },
        {
          id: 'faq',
          icon: HelpCircle,
          title: 'FAQ',
          subtitle: 'Frequently asked questions & guides',
          onClick: () => setSubScreen('faq'),
        },
        {
          id: 'about',
          icon: Info,
          title: 'About',
          subtitle: 'App info, mission & version',
          onClick: () => setSubScreen('about'),
        },
        {
          id: 'biometric_privacy',
          icon: ScanFace,
          title: 'Biometric & Account Privacy',
          subtitle: 'Face template encryption, deactivation & erasure',
          onClick: () => setSubScreen('biometric_privacy'),
        },
        {
          id: 'privacy',
          icon: ShieldCheck,
          title: 'Privacy Policy',
          subtitle: 'How your data & privacy are protected',
          onClick: () => setSubScreen('privacy'),
        },
        {
          id: 'terms',
          icon: FileText,
          title: 'Terms & Policy',
          subtitle: 'Community standards & usage terms',
          onClick: () => setSubScreen('terms'),
        },
      ].map((row) => {
        const RowIcon = row.icon;
        return (
          <button
            key={row.id}
            type="button"
            onClick={row.onClick}
            className="focus-ring flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-hubble-purpleBg/50 dark:hover:bg-cosmic-elevated/40"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  row.iconBg ||
                  'bg-hubble-purpleBg text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent'
                }`}
              >
                <RowIcon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1E1438] dark:text-white">{row.title}</p>
                <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  {row.subtitle}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-hubble-textMuted dark:text-cosmic-muted" />
          </button>
        );
      })}

      {/* Logout Row */}
      <button
        type="button"
        onClick={() => setConfirmAction('logout')}
        className="focus-ring flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-red-50/70 dark:hover:bg-red-950/30"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#EF4444] dark:bg-red-950/70 dark:text-red-300">
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#EF4444] dark:text-red-400">Logout</p>
            <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
              Sign out of your Hi-Hubble account
            </p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-[#EF4444]" />
      </button>

      {/* Delete Account Row */}
      <button
        type="button"
        onClick={() => setConfirmAction('delete')}
        className="focus-ring flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-red-50/70 dark:hover:bg-red-950/30"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#EF4444] dark:bg-red-950/70 dark:text-red-300">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#EF4444] dark:text-red-400">Delete Account</p>
            <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
              Permanently remove your profile &amp; data
            </p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-[#EF4444]" />
      </button>
    </div>
  );

  const renderSubScreen = () => {
    if (subScreen === 'hubbs') {
      return (
        <div className="space-y-3">
          {[
            { key: 'privateHubs', label: 'Private Hubs', desc: 'Only approved Hubbing can view your Hubs' },
            { key: 'hdUploads', label: 'HD Uploads', desc: 'Upload photos and videos in highest quality' },
            { key: 'allowRemixes', label: 'Allow Remixes', desc: 'Let creators remix your public Hubclips' },
            { key: 'autoSaveGallery', label: 'Auto-save to Gallery', desc: 'Save captured moments locally' },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-2xl border border-hubble-purpleBorder/80 p-3.5 dark:border-cosmic-border"
            >
              <div>
                <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">{item.label}</p>
                <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">{item.desc}</p>
              </div>
              <Switch
                checked={Boolean(settings[item.key])}
                onChange={(v) => handleSettingToggle(item.key, v, item.label)}
                label={item.label}
              />
            </div>
          ))}
        </div>
      );
    }

    if (subScreen === 'archive') {
      return archivedItems.length === 0 ? (
        <EmptyState
          icon={<Archive className="h-7 w-7" />}
          title="No archived items."
          description="Archived posts, reels, and stories will appear here."
        />
      ) : (
        <div className="space-y-3">
          {archivedItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-2xl border border-hubble-purpleBorder/80 p-3 dark:border-cosmic-border"
            >
              <img
                src={item.thumbnailUri || item.mediaUri}
                alt={item.title}
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                  {item.title}
                </p>
                <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  {item.contentType.toUpperCase()} · {item.archivedAt}
                </p>
              </div>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    restoreArchivedItem(item.id);
                    showToast(`Restored "${item.title}"`, 'success');
                  }}
                >
                  Restore
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-hubble-error"
                  onClick={() => {
                    deleteArchivedItem(item.id);
                    showToast('Deleted archived item', 'info');
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (subScreen === 'activity') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: 'Likes', val: activityStats.likes },
              { label: 'Comments', val: activityStats.comments },
              { label: 'Posts', val: activityStats.posts },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl bg-hubble-purpleBg p-3 dark:bg-cosmic-elevated"
              >
                <p className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
                  {s.val}
                </p>
                <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">{s.label}</p>
              </div>
            ))}
          </div>

          {activityHistory.length === 0 ? (
            <EmptyState
              icon={<Activity className="h-7 w-7" />}
              title="No activity recorded yet."
              description="Your recent likes, comments, and interactions will appear here."
            />
          ) : (
            <>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    clearActivityHistory();
                    showToast('Activity history cleared', 'info');
                  }}
                >
                  Clear All History
                </Button>
              </div>
              <div className="space-y-2.5">
                {activityHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-hubble-purpleBorder/80 p-3 dark:border-cosmic-border"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {item.detail} · {item.timeLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeActivityItem(item.id)}
                      aria-label="Remove activity item"
                      className="focus-ring rounded-full p-1.5 text-hubble-textMuted hover:text-hubble-error"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      );
    }

    if (subScreen === 'time_management') {
      const weekly = screenTime?.weeklyMinutes || [];
      const maxMin = Math.max(60, ...weekly.map((w) => w.minutes));
      return (
        <div className="space-y-4">
          <div className="rounded-2xl bg-hubble-purpleBg p-4 text-center dark:bg-cosmic-elevated">
            <p className="text-xs font-semibold text-hubble-textMuted dark:text-cosmic-muted">
              Time on Hi-Hubble Today
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-hubble-textPrimary dark:text-white">
              {formatCompactDuration(screenTime?.todaySeconds)}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => {
                resetTodayScreenTime();
                showToast("Today's screen time reset", 'success');
              }}
            >
              Reset Today
            </Button>
          </div>

          <div className="rounded-2xl border border-hubble-purpleBorder/80 p-4 dark:border-cosmic-border">
            <p className="mb-3 text-xs font-bold text-hubble-textPrimary dark:text-white">
              Weekly Activity (Minutes)
            </p>
            <div className="flex h-28 items-end justify-between gap-2">
              {weekly.map((entry) => (
                <div key={entry.day} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-20 w-full items-end justify-center">
                    <div
                      className="w-full max-w-[26px] rounded-t-lg bg-hubble-gradient"
                      style={{ height: `${Math.max(8, Math.round((entry.minutes / maxMin) * 100))}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                    {entry.day}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-hubble-purpleBorder/80 p-3.5 dark:border-cosmic-border">
            <div>
              <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">Sleep Mode</p>
              <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                Mute notifications between {settings.sleepModeStart} – {settings.sleepModeEnd}
              </p>
            </div>
            <Switch
              checked={Boolean(settings.sleepModeEnabled)}
              onChange={(v) => handleSettingToggle('sleepModeEnabled', v, 'Sleep Mode')}
              label="Toggle Sleep Mode"
            />
          </div>
        </div>
      );
    }

    if (subScreen === 'live') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-2xl border border-hubble-purpleBorder/80 p-3.5 dark:border-cosmic-border">
            <div>
              <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">
                Auto-Save Live Replays
              </p>
              <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                Keep recorded live broadcasts in history
              </p>
            </div>
            <Switch
              checked={Boolean(settings.liveAutoSaveReplay)}
              onChange={(v) => handleSettingToggle('liveAutoSaveReplay', v, 'Auto-Save Replays')}
              label="Toggle Auto-Save Replays"
            />
          </div>

          {liveHistory.length === 0 ? (
            <EmptyState
              icon={<Radio className="h-7 w-7" />}
              title="No live replays yet."
              description="Your recorded broadcasts will appear here."
            />
          ) : (
            liveHistory.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-hubble-purpleBorder/80 p-3 dark:border-cosmic-border"
              >
                <img
                  src={item.thumbnailUri}
                  alt={item.title}
                  className="h-12 w-16 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                    {item.recordedAt} · {item.duration} · {item.sizeLabel}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-hubble-error"
                  onClick={() => {
                    deleteLiveSession(item.id);
                    showToast('Removed live replay', 'info');
                  }}
                >
                  Delete
                </Button>
              </div>
            ))
          )}
        </div>
      );
    }

    if (subScreen === 'notifications') {
      return (
        <div className="space-y-3">
          {[
            { key: 'pushEnabled', label: 'Push Notifications', desc: 'Enable alerts across Hi-Hubble' },
            { key: 'likesAlerts', label: 'Likes & Buzzes', desc: 'When hubbers like or buzz your Hubs' },
            { key: 'newFollowers', label: 'New Hubbing', desc: 'When someone follows you or accepts your request' },
            { key: 'clipUpdates', label: 'Hubclips Updates', desc: 'Trending clips from followed creators' },
            { key: 'messageNotifications', label: 'Direct Messages', desc: 'Alerts for DMs and group chats' },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-2xl border border-hubble-purpleBorder/80 p-3.5 dark:border-cosmic-border"
            >
              <div>
                <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">{item.label}</p>
                <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">{item.desc}</p>
              </div>
              <Switch
                checked={Boolean(settings[item.key])}
                onChange={(v) => handleSettingToggle(item.key, v, item.label)}
                label={item.label}
              />
            </div>
          ))}
        </div>
      );
    }

    if (subScreen === 'accessibility') {
      return (
        <div className="space-y-3">
          {[
            { key: 'highContrast', label: 'High Contrast', desc: 'Increase border and text contrast app-wide' },
            { key: 'largerText', label: 'Larger Text', desc: 'Scale typography up for comfortable reading' },
            { key: 'reduceMotion', label: 'Reduce Motion', desc: 'Minimize animations and transitions' },
            { key: 'screenReaderOpt', label: 'Screen Reader Optimization', desc: 'Enhance ARIA landmark announcements' },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-2xl border border-hubble-purpleBorder/80 p-3.5 dark:border-cosmic-border"
            >
              <div>
                <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">{item.label}</p>
                <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">{item.desc}</p>
              </div>
              <Switch
                checked={Boolean(settings[item.key])}
                onChange={(v) => handleSettingToggle(item.key, v, item.label)}
                label={item.label}
              />
            </div>
          ))}
        </div>
      );
    }

    if (subScreen === 'blocked') {
      return (
        <div className="space-y-3.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newBlockInput.trim()) return;
              addBlockedUser(newBlockInput);
              setNewBlockInput('');
              showToast('Account blocked', 'info');
            }}
            className="flex gap-2"
          >
            <Input
              value={newBlockInput}
              onChange={(e) => setNewBlockInput(e.target.value)}
              placeholder="@username to block"
              aria-label="Username to block"
            />
            <Button type="submit" size="md">
              Block
            </Button>
          </form>

          {blockedUsers.length === 0 ? (
            <EmptyState
              icon={<UserX className="h-7 w-7" />}
              title="No blocked accounts."
              description="Blocked accounts cannot view your profile or message you."
            />
          ) : (
            <ul className="space-y-2">
              {blockedUsers.map((handle) => (
                <li
                  key={handle}
                  className="flex items-center justify-between rounded-2xl border border-hubble-purpleBorder/80 px-3.5 py-2.5 dark:border-cosmic-border"
                >
                  <span className="text-sm font-bold text-hubble-textPrimary dark:text-white">
                    {handle}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      removeBlockedUser(handle);
                      showToast(`Unblocked ${handle}`, 'success');
                    }}
                  >
                    Unblock
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }

    if (subScreen === 'restricted') {
      return (
        <div className="space-y-3.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newRestrictInput.trim()) return;
              addRestrictedUser(newRestrictInput);
              setNewRestrictInput('');
              showToast('Account restricted', 'info');
            }}
            className="flex gap-2"
          >
            <Input
              value={newRestrictInput}
              onChange={(e) => setNewRestrictInput(e.target.value)}
              placeholder="@username to restrict"
              aria-label="Username to restrict"
            />
            <Button type="submit" size="md">
              Restrict
            </Button>
          </form>

          {restrictedUsers.length === 0 ? (
            <EmptyState
              icon={<Lock className="h-7 w-7" />}
              title="No restricted accounts."
              description="Restricted accounts have limited interactions and comments."
            />
          ) : (
            <ul className="space-y-2">
              {restrictedUsers.map((handle) => (
                <li
                  key={handle}
                  className="flex items-center justify-between rounded-2xl border border-hubble-purpleBorder/80 px-3.5 py-2.5 dark:border-cosmic-border"
                >
                  <span className="text-sm font-bold text-hubble-textPrimary dark:text-white">
                    {handle}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      removeRestrictedUser(handle);
                      showToast(`Unrestricted ${handle}`, 'success');
                    }}
                  >
                    Unrestrict
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }

    if (subScreen === 'faq') {
      return (
        <div className="space-y-3">
          {FAQ_ITEMS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-hubble-purpleBorder/80 p-3.5 dark:border-cosmic-border"
            >
              <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">{item.q}</p>
              <p className="mt-1 text-xs leading-relaxed text-hubble-textMuted dark:text-cosmic-muted">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      );
    }

    if (subScreen === 'about') {
      return (
        <div className="space-y-3 rounded-2xl border border-hubble-purpleBorder/80 p-4 dark:border-cosmic-border">
          <Badge variant="purple">Hi-Hubble Web v1.0.0</Badge>
          <h3 className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
            Connect · Share · Belong
          </h3>
          <p className="text-sm leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
            Hi-Hubble is a creator-first cosmic social space for sharing Hubs, Stories with music,
            Hubclips, Bubbles, and conversations.
          </p>
        </div>
      );
    }

    if (subScreen === 'biometric_privacy') {
      return (
        <div className="space-y-3 rounded-2xl border border-hubble-purpleBorder/80 p-4 dark:border-cosmic-border">
          <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">
            Face Template Encryption &amp; Erasure
          </p>
          <p className="text-xs leading-relaxed text-hubble-textMuted dark:text-cosmic-muted">
            In this frontend-only web edition, webcam verification stays purely local in your
            browser session and no biometric data is transmitted to external servers.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              showToast('Local biometric verification state cleared', 'success')
            }
          >
            Clear Local Verification Cache
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-3 rounded-2xl border border-hubble-purpleBorder/80 p-4 text-xs leading-relaxed text-hubble-textBody dark:border-cosmic-border dark:text-cosmic-muted">
        <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">
          {subScreen === 'privacy' ? 'Hi-Hubble Privacy Policy' : 'Hi-Hubble Terms & Community Standards'}
        </p>
        <p>
          All preferences, posts, stories, music clips, and interactions in Hi-Hubble Web are stored
          locally in your browser via persisted Zustand state. No external backend or third-party
          tracking is active.
        </p>
        <p>
          Respect fellow Hubbers, avoid harassment or spam, and use Blocked &amp; Restricted
          Controls whenever you need to curate your space.
        </p>
      </div>
    );
  };

  const cardBody = (
    <div className="relative overflow-hidden rounded-3xl border border-hubble-purpleBorder/90 bg-white shadow-[0_0_40px_rgba(124,58,237,0.22)] dark:border-cosmic-border dark:bg-cosmic-surface dark:shadow-cosmic">
      {/* Signature purple-to-pink top glow bar from Screenshots 1 & 2 */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#EC4899]"
      />
      <div className="flex justify-center pt-2" aria-hidden="true">
        <div className="h-1 w-9 rounded-full bg-hubble-purpleSoft dark:bg-cosmic-border" />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between border-b border-hubble-purpleBorder/70 px-5 py-3.5 dark:border-cosmic-border">
        <div className="flex items-center gap-2">
          {subScreen !== 'main' ? (
            <button
              type="button"
              onClick={() => setSubScreen('main')}
              aria-label="Back to Settings"
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-hubble-purpleBg text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : (
            <SettingsIcon
              className="h-5 w-5 text-hubble-primary dark:text-cosmic-accent"
              aria-hidden="true"
            />
          )}
          <h2 className="font-display text-lg font-bold text-[#1E1438] dark:text-white">
            {subScreenTitles[subScreen]}
          </h2>
        </div>

        {!embedded && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-hubble-textMuted hover:bg-hubble-purpleBg hover:text-hubble-textPrimary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Scrollable Body */}
      <div className={embedded ? 'p-5' : 'max-h-[72vh] overflow-y-auto px-5 py-3'}>
        {subScreen === 'main' ? renderMainMenu() : renderSubScreen()}
      </div>

      {/* Confirmation Overlay for Logout / Delete Account */}
      {confirmAction && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-cosmic-bg/55 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-3xl border border-hubble-purpleBorder bg-white p-5 text-center shadow-hubble dark:border-cosmic-border dark:bg-cosmic-surface">
            <h3 className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
              {confirmAction === 'logout' ? 'Logout of Hi-Hubble?' : 'Delete Account?'}
            </h3>
            <p className="mt-1.5 text-xs text-hubble-textMuted dark:text-cosmic-muted">
              {confirmAction === 'logout'
                ? 'You can sign back in or explore as a guest anytime.'
                : 'This resets your local profile data and signs you out.'}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => setConfirmAction(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  await authService.logout();
                  if (confirmAction === 'delete') {
                    window.localStorage.removeItem('hi-hubble-web-store-v3');
                  }
                  setConfirmAction(null);
                  onClose?.();
                  showToast(
                    confirmAction === 'logout'
                      ? 'Signed out of Hi-Hubble'
                      : 'Local account data cleared',
                    'info'
                  );
                  navigate('/auth');
                }}
              >
                {confirmAction === 'logout' ? 'Logout' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return cardBody;
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Settings"
          className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-cosmic-bg/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="relative z-10 w-full md:max-w-[440px]"
          >
            {cardBody}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
