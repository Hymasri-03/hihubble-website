import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  Calendar,
  Camera,
  Clock,
  Film,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  MoreVertical,
  Music2,
  Pause,
  Pencil,
  Play,
  Radio,
  Settings as SettingsIcon,
  SquarePlay,
  Tag,
  Trash2,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import {
  hubclipService,
  mediaUploadService,
  musicService,
  postService,
} from '@/services';
import {
  stopActiveAudio,
  subscribeAudioState,
  toggleAudioClip,
} from '@/features/music/audioController';
import { useAppStore, useToastStore, useUploadStore } from '@/store';
import {
  AdaptiveModal,
  Avatar,
  Badge,
  Button,
  EmptyState,
  FeedCardSkeleton,
  Input,
} from '@/components/ui';
import { CreateHubModal } from '@/features/create/CreateHubModal';
import { MusicBadge } from '@/features/music';
import { PostOptionsMenuModal } from '@/features/posts/PostOptionsMenuModal';
import { SettingsModal } from '@/features/settings/SettingsModal';
import { EditProfileModal } from './EditProfileModal';
import { EditCoverModal } from './EditCoverModal';
import { AdjustMaskModal } from './AdjustMaskModal';
import { MaskIcon, MaskSelectorModal } from './MaskSelectorModal';
import { createLocalMediaUrl, formatCompactCount, getExactCommentCount } from '@/utils/format';
import { getUserProfilePath } from '@/utils/profileNav';
import {
  getDynamicHubberCount,
  getUserHubbedByNames,
  getUserHubbingNames,
} from '@/utils/hubCounts';
import { resolveLiveAuthor } from '@/utils/authorProfile';
import { readSessionState, writeSessionState } from '@/utils/navigation';

const PROFILE_ICON_TABS = [
  { id: 'posts', label: 'Your Hubbs', icon: ImageIcon },
  { id: 'hubclips', label: 'Hubclips', icon: SquarePlay },
  { id: 'saved', label: 'Saved Hubbs', icon: Bookmark },
  { id: 'tagged', label: 'Tagged', icon: Tag },
];

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

export default function ProfilePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const avatarInputRef = useRef(null);
  const showToast = useToastStore((s) => s.showToast);

  const currentUser = useAppStore((s) => s.currentUser);
  const avatarUpload = useUploadStore((s) => s.avatarUpload);
  const session = useAppStore((s) => s.session);
  const rawSavedPostIds = useAppStore((s) => s.savedPostIds);
  const rawSavedPostTimestamps = useAppStore((s) => s.savedPostTimestamps);
  const rawLikedPosts = useAppStore((s) => s.likedPosts);
  const rawBuzzedPosts = useAppStore((s) => s.buzzedPosts);
  const rawStorePosts = useAppStore((s) => s.posts);
  const rawHiddenPostIds = useAppStore((s) => s.hiddenPostIds);
  const rawSavedMusicIds = useAppStore((s) => s.savedMusicIds);
  const rawStoreSongs = useAppStore((s) => s.songs);
  const rawFollowedAuthors = useAppStore((s) => s.followedAuthors);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const rawHubbedByUsers = useAppStore((s) => s.hubbedByUsers);
  const rawTaggedPeople = useAppStore((s) => s.taggedPeople);
  const savedPostIds = rawSavedPostIds || EMPTY_OBJECT;
  const savedPostTimestamps = rawSavedPostTimestamps || EMPTY_OBJECT;
  const likedPosts = rawLikedPosts || EMPTY_OBJECT;
  const buzzedPosts = rawBuzzedPosts || EMPTY_OBJECT;
  const storePosts = rawStorePosts || EMPTY_ARRAY;
  const hiddenPostIds = rawHiddenPostIds || EMPTY_OBJECT;
  const savedMusicIds = rawSavedMusicIds || EMPTY_OBJECT;
  const storeSongs = rawStoreSongs || EMPTY_ARRAY;
  const followedAuthors = rawFollowedAuthors || EMPTY_OBJECT;
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const hubbedByUsers = rawHubbedByUsers || EMPTY_ARRAY;
  const taggedPeople = rawTaggedPeople || EMPTY_ARRAY;
  const addTaggedPerson = useAppStore((s) => s.addTaggedPerson);
  const removeTaggedPerson = useAppStore((s) => s.removeTaggedPerson);
  const storePostsCount = useAppStore((s) => (s.posts ? s.posts.length : 0));

  const [loading, setLoading] = useState(
    () => (useAppStore.getState().posts || EMPTY_ARRAY).length === 0
  );
  const [posts, setPosts] = useState(() => useAppStore.getState().posts || EMPTY_ARRAY);
  const [clips, setClips] = useState(() => useAppStore.getState().hubclips || EMPTY_ARRAY);
  const [hubModalTab, setHubModalTab] = useState('hub');
  const [pendingFollow, setPendingFollow] = useState({});

  const [activeTab, setActiveTab] = useState(() =>
    readSessionState('hihubble_profile_active_tab', 'tagged')
  );
  const [taggedSubTab, setTaggedSubTab] = useState('people');

  useEffect(() => {
    writeSessionState('hihubble_profile_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['posts', 'hubclips', 'saved', 'concerts', 'tagged'].includes(tabParam)) {
      setActiveTab(tabParam);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('tab');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const [savedSubTab, setSavedSubTab] = useState(() =>
    readSessionState('hihubble_profile_saved_subtab', 'all')
  ); // 'all' | 'posts' | 'concerts' | 'music' | 'podcasts'

  useEffect(() => {
    writeSessionState('hihubble_profile_saved_subtab', savedSubTab);
  }, [savedSubTab]);
  const [playingSavedKey, setPlayingSavedKey] = useState(null);
  const [concertSubTab, setConcertSubTab] = useState('upcoming');
  const [cancellingSlotId, setCancellingSlotId] = useState(null);
  const [showTagForm, setShowTagForm] = useState(false);
  const [tagName, setTagName] = useState('');
  const [tagHandle, setTagHandle] = useState('');
  const [tagNote, setTagNote] = useState('Stargazing into the cosmos');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editCoverOpen, setEditCoverOpen] = useState(false);
  const [maskModalOpen, setMaskModalOpen] = useState(false);
  const [pendingAvatar, setPendingAvatar] = useState(null); // { src, maskId }
  const [hubbersModalOpen, setHubbersModalOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [menuPost, setMenuPost] = useState(null);
  const [detailPostId, setDetailPostId] = useState(null);

  useEffect(() => {
    const unsubscribe = subscribeAudioState((key) => setPlayingSavedKey(key));
    return () => {
      unsubscribe();
      stopActiveAudio();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const hasInitialPosts = (useAppStore.getState().posts || EMPTY_ARRAY).length > 0;
    if (!hasInitialPosts) {
      setLoading(true);
    }
    Promise.all([
      postService.getFeed('for-you', 'trending'),
      hubclipService.getHubClips(),
    ])
      .then(([feed, clipList]) => {
        if (!active) return;
        setPosts(feed);
        setClips(clipList);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        showToast('Could not load profile data', 'error');
      });
    return () => {
      active = false;
    };
  }, [storePostsCount, showToast]);

  const isSignedInUser = Boolean(session && !session.isGuest);
  const livePosts = storePosts.length > 0 ? storePosts : posts;
  const userPosts = livePosts.filter((p) => p.isUserCreated && !hiddenPostIds[p.id]);
  const savedPosts = useMemo(() => {
    if (!isSignedInUser) return EMPTY_ARRAY;
    const seen = new Set();
    const matched = livePosts.filter((p) => {
      if (!p?.id || !savedPostIds[p.id] || hiddenPostIds[p.id] || seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
    return matched.sort(
      (a, b) => (savedPostTimestamps[b.id] || 0) - (savedPostTimestamps[a.id] || 0)
    );
  }, [isSignedInUser, livePosts, savedPostIds, savedPostTimestamps, hiddenPostIds]);

  const activeDetailPost = useMemo(
    () => (detailPostId ? livePosts.find((p) => p.id === detailPostId) || null : null),
    [detailPostId, livePosts]
  );

  const savedMusic = useMemo(() => {
    const seen = new Set();
    return storeSongs.filter((s) => {
      if (!savedMusicIds[s.id] || seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });
  }, [storeSongs, savedMusicIds]);

  const totalSavedCount = savedPosts.length + savedMusic.length;

  const handleRemoveSavedPost = async (postId) => {
    try {
      await postService.toggleSave(postId);
      if (detailPostId === postId) {
        setDetailPostId(null);
      }
      showToast('Removed hubb from Saved', 'info');
    } catch {
      showToast('Could not remove saved hubb', 'error');
    }
  };

  const handleRemoveSavedMusic = async (songId) => {
    try {
      await musicService.toggleSaveSong(songId);
      showToast('Removed track from Saved', 'info');
    } catch {
      showToast('Could not remove saved music', 'error');
    }
  };

  const hubFollowersList = useMemo(() => {
    const names = getUserHubbedByNames(currentUser?.name, {
      currentUser,
      followedAuthors,
      hubbedByUsers,
    });
    return names.map((name) => {
      const record = userDirectory[name];
      return (
        record || {
          id: `usr_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
          name,
          handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
          avatar: '',
          roleBadge: 'Hubber on Hi-Hubble',
        }
      );
    });
  }, [currentUser, followedAuthors, hubbedByUsers, userDirectory]);

  const hubsFollowingList = useMemo(() => {
    const names = getUserHubbingNames(currentUser?.name, {
      currentUser,
      followedAuthors,
      hubbedByUsers,
    });
    return names.map((name) => {
      const record = userDirectory[name];
      return (
        record || {
          id: `usr_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
          name,
          handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
          avatar: '',
          roleBadge: 'Hubber on Hi-Hubble',
        }
      );
    });
  }, [currentUser, followedAuthors, hubbedByUsers, userDirectory]);

  const activeModalMembers = hubModalTab === 'hub' ? hubFollowersList : hubsFollowingList;

  const handleToggleMemberHub = async (member) => {
    if (!member?.name || pendingFollow[member.name]) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to Hub creators.');
      return;
    }
    setPendingFollow((prev) => ({ ...prev, [member.name]: true }));
    try {
      await postService.toggleFollow(member.name, member);
    } catch {
      showToast('Could not update connection', 'error');
    } finally {
      setPendingFollow((prev) => ({ ...prev, [member.name]: false }));
    }
  };

  const closePendingAvatar = () => {
    setPendingAvatar((prev) => {
      if (prev?.isObjectUrl && prev?.src?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.src);
      }
      return null;
    });
  };

  useEffect(() => {
    return () => {
      if (pendingAvatar?.isObjectUrl && pendingAvatar?.src?.startsWith('blob:')) {
        URL.revokeObjectURL(pendingAvatar.src);
      }
    };
  }, [pendingAvatar]);

  const handleAvatarUpload = (e) => {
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
    const url = createLocalMediaUrl(file);
    setPendingAvatar({ src: url, maskId: null, isObjectUrl: true, file });
  };

  const handleSaveAdjustedAvatar = (croppedPayload) => {
    const maskId = pendingAvatar?.maskId;
    const isPrecompressed = Boolean(croppedPayload && croppedPayload.blob);
    const fallbackSource =
      pendingAvatar?.file ||
      (typeof croppedPayload === 'string'
        ? croppedPayload
        : croppedPayload?.fallbackSrc || pendingAvatar?.src);

    // Close the adjust modal immediately for an instant, non-blocking experience
    closePendingAvatar();

    mediaUploadService.uploadAvatarInBackground({
      precompressed: isPrecompressed ? croppedPayload : undefined,
      source: isPrecompressed ? undefined : fallbackSource,
      maskId,
      onComplete: (result) => {
        showToast(
          result?.deduplicated ? 'Profile photo already up to date!' : 'Profile photo updated!',
          'success'
        );
      },
      onError: () => {
        showToast('Could not upload profile photo', 'error');
      },
    });
  };

  const handleAddTagPerson = (e) => {
    e.preventDefault();
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to tag friends.');
      return;
    }
    if (!tagName.trim() || !tagHandle.trim()) {
      showToast('Name and handle are required', 'error');
      return;
    }
    const cleanHandle = tagHandle.trim().startsWith('@')
      ? tagHandle.trim()
      : `@${tagHandle.trim()}`;
    addTaggedPerson({
      id: `tag_${Date.now()}`,
      name: tagName.trim(),
      handle: cleanHandle,
      avatar:
        'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=300&auto=format&fit=crop&q=80',
      taggedInTitle: tagNote.trim() || 'Latest Hubb',
      taggedDate: 'Just now',
    });
    setTagName('');
    setTagHandle('');
    setShowTagForm(false);
    showToast(`${tagName.trim()} tagged in your universe!`, 'success');
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <FeedCardSkeleton />
        <FeedCardSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Profile Card matching Screenshot 3 */}
      <section
        className="hubble-card overflow-visible"
        style={{ position: 'relative', isolation: 'isolate' }}
      >
        {/* Soft Lavender / Custom Cover Banner */}
        <div
          className="h-36 w-full overflow-hidden rounded-t-3xl sm:h-44"
          style={{
            position: 'relative',
            zIndex: 1,
            background:
              currentUser.coverGradient ||
              'linear-gradient(135deg, #ECE6FF 0%, #E5DEFF 55%, #F0EAFF 100%)',
          }}
        >
          {currentUser.coverCustomImage && (
            <img
              src={currentUser.coverCustomImage}
              alt="Profile cover banner"
              className="block h-full w-full object-cover"
            />
          )}

          {/* Top-Left Settings Gear Button */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open Settings"
            className="focus-ring absolute left-3.5 top-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-hubble-purpleBorder/80 bg-white/85 text-[#1E1438] shadow-hubble-sm backdrop-blur-sm transition-colors hover:bg-white dark:border-cosmic-border dark:bg-cosmic-surface/85 dark:text-white"
          >
            <SettingsIcon className="h-4 w-4" />
          </button>

          {/* Bottom-Right Purple "Edit" Pill Button */}
          <button
            type="button"
            onClick={() => setEditCoverOpen(true)}
            className="focus-ring absolute bottom-3 right-3.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-hubble-gradient px-3.5 py-1.5 text-xs font-bold text-white shadow-hubble-sm hover:brightness-105"
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            Edit
          </button>
        </div>

        {/* Profile Identity Row (Rounded-Square Avatar + Name/Handle/Bio + Quick Edit) */}
        <div
          className="flex flex-col px-4 pb-4 pt-3 sm:px-5"
          style={{ position: 'relative', zIndex: 10 }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              {/* Rounded-Square Avatar with Camera Badge & Background Upload Progress */}
              <div
                className="shrink-0"
                style={{ position: 'relative', zIndex: 30, marginTop: '-44px' }}
              >
                <div className="relative h-[78px] w-[78px] overflow-hidden rounded-2xl border-[3px] border-white bg-[#140E33] shadow-hubble dark:border-cosmic-surface">
                  <img
                    src={avatarUpload.previewUrl || currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="h-full w-full object-cover"
                  />
                  {(avatarUpload.status === 'optimizing' || avatarUpload.status === 'uploading') && (
                    <div
                      role="status"
                      aria-live="polite"
                      aria-label={`Uploading profile photo ${avatarUpload.progress}%`}
                      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#140C2C]/55 backdrop-blur-[1px]"
                    >
                      <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                        <circle
                          cx="18"
                          cy="18"
                          r="15"
                          fill="none"
                          stroke="rgba(255,255,255,0.28)"
                          strokeWidth="3"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r="15"
                          fill="none"
                          stroke="#C4A8FF"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeDasharray={94.25}
                          strokeDashoffset={94.25 - (94.25 * avatarUpload.progress) / 100}
                          className="transition-[stroke-dashoffset] duration-150 ease-out"
                        />
                      </svg>
                      <span className="absolute text-[10px] font-bold text-white">
                        {avatarUpload.progress}%
                      </span>
                    </div>
                  )}
                </div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                  aria-label="Change profile avatar"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  aria-label="Upload new avatar"
                  className="focus-ring absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-hubble-gradient text-white shadow-hubble-sm ring-2 ring-white dark:ring-cosmic-surface"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="min-w-0 pt-0.5">
                <h1 className="font-display text-xl font-bold leading-tight text-[#1E1438] dark:text-white">
                  {currentUser.name}
                </h1>
                <p className="text-xs font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                  {currentUser.handle}
                </p>
                <p className="mt-0.5 text-xs text-hubble-textBody dark:text-cosmic-muted">
                  {currentUser.bio}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMaskModalOpen(true)}
              aria-label="Select Profile Mask"
              title="Choose Profile Mask"
              className="focus-ring mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
            >
              <MaskIcon className="h-4 w-4" />
            </button>
          </div>

          {/* 3-Column Stats Row (YOUR HUBBS | HUBBERS | HUBS) */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              className="focus-ring flex flex-col items-center justify-center rounded-2xl border border-hubble-purpleBorder/80 bg-white py-3 text-center shadow-[0_2px_6px_rgba(124,58,237,0.05)] transition-colors hover:bg-hubble-purpleBg/40 dark:border-cosmic-border dark:bg-cosmic-elevated/70"
            >
              <span className="font-display text-lg font-bold text-[#1E1438] dark:text-white">
                {userPosts.length}
              </span>
              <span className="mt-0.5 text-[10px] font-bold tracking-wider text-hubble-textMuted dark:text-cosmic-muted">
                YOUR HUBBS
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHubModalTab('hub');
                setHubbersModalOpen(true);
              }}
              className="focus-ring flex flex-col items-center justify-center rounded-2xl border border-hubble-purpleBorder/80 bg-white py-3 text-center shadow-[0_2px_6px_rgba(124,58,237,0.05)] transition-colors hover:bg-hubble-purpleBg/40 dark:border-cosmic-border dark:bg-cosmic-elevated/70"
            >
              <span className="font-display text-lg font-bold text-[#1E1438] dark:text-white">
                {hubFollowersList.length}
              </span>
              <span className="mt-0.5 text-[10px] font-bold tracking-wider text-hubble-textMuted dark:text-cosmic-muted">
                HUBBERS
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHubModalTab('hubs');
                setHubbersModalOpen(true);
              }}
              className="focus-ring flex flex-col items-center justify-center rounded-2xl border border-hubble-purpleBorder/80 bg-white py-3 text-center shadow-[0_2px_6px_rgba(124,58,237,0.05)] transition-colors hover:bg-hubble-purpleBg/40 dark:border-cosmic-border dark:bg-cosmic-elevated/70"
            >
              <span className="font-display text-lg font-bold text-[#1E1438] dark:text-white">
                {hubsFollowingList.length}
              </span>
              <span className="mt-0.5 text-[10px] font-bold tracking-wider text-hubble-textMuted dark:text-cosmic-muted">
                HUBS
              </span>
            </button>
          </div>
        </div>

        {/* 4-Icon Underline Tab Bar */}
        <div
          role="tablist"
          aria-label="Profile content tabs"
          className="grid grid-cols-4 border-t border-hubble-purpleBorder/70 dark:border-cosmic-border"
        >
          {PROFILE_ICON_TABS.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={tab.label}
                title={tab.label}
                onClick={() => setActiveTab(tab.id)}
                className={`focus-ring relative flex items-center justify-center py-3 transition-colors ${
                  isActive
                    ? 'text-hubble-primary dark:text-cosmic-accent'
                    : 'text-hubble-textMuted hover:text-hubble-textPrimary dark:text-cosmic-muted dark:hover:text-white'
                }`}
              >
                <TabIcon className="h-5 w-5" />
                {isActive && (
                  <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-hubble-primary dark:bg-cosmic-accent" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Tab Content */}
      {activeTab === 'posts' ? (
        userPosts.length === 0 ? (
          <EmptyState
            icon={<Camera className="h-7 w-7" />}
            title="No hubs shared yet."
            description="Capture a moment or hubb an update to share with your hubbers!"
            actionLabel="+ Create First Hub"
            onAction={() => setComposerOpen(true)}
          />
        ) : (
          <div className="space-y-3">
            {userPosts.map((post) => {
              const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
              return (
              <article key={post.id} className="hubble-card p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar
                      src={liveAuthor.avatar || currentUser.avatarUrl}
                      name={liveAuthor.name || currentUser.name}
                      size="sm"
                      shape="rounded-square"
                      ring
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                        {liveAuthor.name || currentUser.name}
                      </p>
                      <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {liveAuthor.handle || currentUser.handle} · {post.timeAgo || 'Just now'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuPost(post);
                    }}
                    aria-label="Hubb options"
                    className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
                  >
                    <MoreVertical className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {post.music && (
                  <MusicBadge variant="post" contextId={`profile-${post.id}`} music={post.music} />
                )}
                <p className="text-sm text-hubble-textPrimary dark:text-white">{post.caption}</p>
                {post.mediaUri && !post.isVideo && (
                  <img
                    src={post.mediaUri}
                    alt={post.caption}
                    loading="lazy"
                    className="max-h-72 w-full rounded-2xl object-cover"
                  />
                )}
              </article>
              );
            })}
          </div>
        )
      ) : activeTab === 'hubclips' ? (
        clips.length === 0 ? (
          <EmptyState
            icon={<Film className="h-7 w-7" />}
            title="No Hubclips yet."
            description="Share short video clips and let your creativity shine across Hubble!"
            actionLabel="+ Record Hubclip"
            onAction={() => navigate('/hubbing')}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {clips.map((clip) => (
              <button
                key={clip.id}
                type="button"
                onClick={() => navigate('/hubbing')}
                className="focus-ring group relative aspect-[9/14] overflow-hidden rounded-2xl border border-hubble-purpleBorder bg-cosmic-bg dark:border-cosmic-border"
              >
                <img
                  src={clip.posterUri}
                  alt={clip.caption}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute bottom-2 left-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  ▶ {formatCompactCount(clip.likesCount)}
                </span>
              </button>
            ))}
          </div>
        )
      ) : activeTab === 'saved' ? (
        !isSignedInUser ? (
          <EmptyState
            icon={<Bookmark className="h-7 w-7" />}
            title="Saved items are private."
            description="Sign in to view and manage the hubbs you have saved."
            actionLabel="Sign In"
            onAction={() => navigate('/auth')}
          />
        ) : totalSavedCount === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-7 w-7" />}
            title="No saved items yet."
            description="Bookmark your favourite Hubs and music to find them here anytime."
            actionLabel="Explore Home"
            onAction={() => navigate('/')}
          />
        ) : (
          <section className="hubble-card space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-hubble-purpleSoft text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
                  <Bookmark className="h-4 w-4" fill="currentColor" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                    Saved Collection ({totalSavedCount})
                  </h2>
                  <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                    Hubs and music you bookmarked
                  </p>
                </div>
              </div>
            </div>

            {/* Saved Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              {[
                { id: 'all', label: `All (${totalSavedCount})` },
                { id: 'posts', label: `Hubbs (${savedPosts.length})` },
                { id: 'music', label: `Music (${savedMusic.length})` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setSavedSubTab(pill.id)}
                  className={`focus-ring shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    savedSubTab === pill.id
                      ? 'bg-hubble-primary text-white'
                      : 'bg-hubble-purpleBg text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-muted dark:hover:text-white'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Saved Music */}
            {(savedSubTab === 'all' || savedSubTab === 'music') && savedMusic.length > 0 && (
              <div className="space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-hubble-textMuted dark:text-cosmic-muted">
                  <Music2 className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
                  Saved Music
                </p>
                {savedMusic.map((track) => {
                  const key = `saved_music_${track.id}`;
                  const isPlaying = playingSavedKey === key;
                  return (
                    <div
                      key={track.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-hubble-purpleBorder/70 bg-hubble-inputBg p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={track.artwork}
                          alt={track.title}
                          className="h-11 w-11 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                            {track.title}
                          </p>
                          <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                            {track.artist} · {track.genre} · {track.duration}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleAudioClip({
                              key,
                              previewUrl: track.previewUrl,
                              clipStartSec: 0,
                              clipDurationSec: 25,
                            })
                          }
                          aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                          className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-hubble-primary text-white"
                        >
                          {isPlaying ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSavedMusic(track.id)}
                          aria-label={`Remove ${track.title} from Saved`}
                          title="Remove from Saved"
                          className="focus-ring flex h-8 w-8 items-center justify-center rounded-xl border border-hubble-purpleBorder text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:text-cosmic-accent"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Saved Hubs / Posts */}
            {(savedSubTab === 'all' || savedSubTab === 'posts') && savedPosts.length > 0 && (
              <div className="space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-hubble-textMuted dark:text-cosmic-muted">
                  <Bookmark className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
                  Saved Hubs
                </p>
                {savedPosts.map((post) => {
                  const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
                  const isPostLiked = Boolean(likedPosts[post.id]);
                  const isPostBuzzed = Boolean(buzzedPosts[post.id]);
                  return (
                  <article
                    key={post.id}
                    className="space-y-2.5 rounded-2xl border border-hubble-purpleBorder/70 bg-hubble-inputBg p-3.5 transition-colors hover:border-hubble-primary/50 dark:border-cosmic-border dark:bg-cosmic-elevated/60"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            getUserProfilePath(
                              {
                                id: liveAuthor.id || post.authorId,
                                name: liveAuthor.name,
                                handle: liveAuthor.handle,
                                isUserCreated: post.isUserCreated,
                              },
                              userDirectory,
                              currentUser
                            )
                          )
                        }
                        className="focus-ring group flex min-w-0 items-center gap-2.5 rounded-xl text-left"
                      >
                        <Avatar
                          src={liveAuthor.avatar}
                          name={liveAuthor.name}
                          size="sm"
                          shape="rounded-square"
                          ring
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                              {liveAuthor.name}
                            </p>
                            {post.isTrendingBuzz && <Badge variant="pink">Buzz</Badge>}
                          </div>
                          <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                            {liveAuthor.handle}
                            {post.timeAgo ? ` · ${post.timeAgo}` : ''}
                          </p>
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuPost(post);
                          }}
                          aria-label="Hubb options"
                          className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
                        >
                          <MoreVertical className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSavedPost(post.id)}
                          aria-label="Unsave hubb"
                          title="Remove from Saved"
                          className="focus-ring flex h-8 w-8 items-center justify-center rounded-xl border border-hubble-purpleBorder text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:text-cosmic-accent"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {post.music && (
                      <MusicBadge variant="post" contextId={`saved-${post.id}`} music={post.music} />
                    )}
                    <button
                      type="button"
                      onClick={() => setDetailPostId(post.id)}
                      className="focus-ring block w-full space-y-2.5 rounded-xl text-left"
                    >
                      {post.caption && (
                        <p className="text-sm leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
                          {post.caption}
                        </p>
                      )}
                      {Array.isArray(post.tags) && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {post.tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-xs font-semibold text-hubble-primary dark:text-cosmic-accent"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {post.isVideo && (post.videoUrl || post.mediaUri) ? (
                        <div className="relative overflow-hidden rounded-2xl bg-black">
                          <video
                            src={post.videoUrl || post.mediaUri}
                            poster={post.mediaUri && post.videoUrl ? post.mediaUri : undefined}
                            muted
                            playsInline
                            preload="metadata"
                            className="max-h-72 w-full object-cover"
                          />
                          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white">
                            <Play className="h-3 w-3" fill="currentColor" />
                            Video
                          </span>
                        </div>
                      ) : post.mediaUri ? (
                        <img
                          src={post.mediaUri}
                          alt={post.caption || `${liveAuthor.name}'s saved hubb`}
                          loading="lazy"
                          className="max-h-72 w-full rounded-2xl object-cover"
                        />
                      ) : null}
                      <div className="flex items-center gap-4 border-t border-hubble-purpleBorder/50 pt-2 text-xs font-semibold text-hubble-textMuted dark:border-cosmic-border dark:text-cosmic-muted">
                        <span className="inline-flex items-center gap-1">
                          <Heart
                            className={`h-3.5 w-3.5 ${isPostLiked ? 'text-hubble-accentPink' : ''}`}
                            fill={isPostLiked ? 'currentColor' : 'none'}
                          />
                          {formatCompactCount(post.likesCount || 0)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Zap
                            className={`h-3.5 w-3.5 ${isPostBuzzed ? 'text-amber-500' : ''}`}
                            fill={isPostBuzzed ? 'currentColor' : 'none'}
                          />
                          {formatCompactCount(post.buzzesCount || 0)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
                          {getExactCommentCount(post)}
                        </span>
                        <span className="ml-auto text-[11px] font-semibold text-hubble-primary dark:text-cosmic-accent">
                          View Hubb
                        </span>
                      </div>
                    </button>
                  </article>
                  );
                })}
              </div>
            )}

            {/* Empty state for filtered sub-tab */}
            {((savedSubTab === 'posts' && savedPosts.length === 0) ||
              (savedSubTab === 'music' && savedMusic.length === 0)) && (
              <p className="py-6 text-center text-xs font-medium text-hubble-textMuted dark:text-cosmic-muted">
                No saved items in this category yet.
              </p>
            )}
          </section>
        )
      ) : (
        /* Tagged Section matching Screenshot 3 */
        <section className="hubble-card p-4 sm:p-5 space-y-4">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-hubble-purpleSoft text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
                <Tag className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-[#1E1438] dark:text-white">
                    Tagged
                  </h2>
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-hubble-primary px-1.5 text-[11px] font-bold text-white">
                    {taggedPeople.length}
                  </span>
                </div>
                <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  Friends and hubbers tagged in your universe
                </p>
              </div>
            </div>

            <Button
              size="sm"
              leftIcon={showTagForm ? <X className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
              onClick={() => setShowTagForm((prev) => !prev)}
            >
              {showTagForm ? 'Cancel' : '+ Tag Person'}
            </Button>
          </div>

          {/* Inline Tag Person Form */}
          {showTagForm && (
            <form
              onSubmit={handleAddTagPerson}
              className="space-y-3 rounded-2xl border border-hubble-purpleBorder bg-hubble-purpleBg/65 p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70"
            >
              <p className="text-xs font-bold text-hubble-textPrimary dark:text-white">
                Tag a Person in your Hubs
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Input
                  value={tagName}
                  onChange={(e) => setTagName(e.target.value)}
                  placeholder="Full Name (e.g. Alex Rivers)"
                  aria-label="Tagged person full name"
                />
                <Input
                  value={tagHandle}
                  onChange={(e) => setTagHandle(e.target.value)}
                  placeholder="Handle (@alex_r)"
                  aria-label="Tagged person handle"
                />
              </div>
              <Input
                value={tagNote}
                onChange={(e) => setTagNote(e.target.value)}
                placeholder="Tagged in (e.g. Stargazing into the cosmos)"
                aria-label="Tagged context"
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm">
                  Add Tag
                </Button>
              </div>
            </form>
          )}

          {/* Full-width 2-Pill Bar: Tagged People (3) | Tagged Hubbs (0) */}
          <div className="grid grid-cols-2 rounded-2xl border border-hubble-purpleBorder/80 bg-[#FBF9FF] p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80">
            <button
              type="button"
              onClick={() => setTaggedSubTab('people')}
              className={`focus-ring rounded-xl py-2 text-xs font-bold transition-all ${
                taggedSubTab === 'people'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary dark:text-cosmic-accent'
              }`}
            >
              Tagged People ({taggedPeople.length})
            </button>
            <button
              type="button"
              onClick={() => setTaggedSubTab('posts')}
              className={`focus-ring rounded-xl py-2 text-xs font-bold transition-all ${
                taggedSubTab === 'posts'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary dark:text-cosmic-accent'
              }`}
            >
              Tagged Hubbs (0)
            </button>
          </div>

          {/* Tagged List */}
          {taggedSubTab === 'people' ? (
            taggedPeople.length === 0 ? (
              <EmptyState
                icon={<Tag className="h-7 w-7" />}
                title="No tagged people yet."
                description="Tag your friends and teammates in hubbs to highlight them here!"
                actionLabel="+ Tag Someone"
                onAction={() => setShowTagForm(true)}
              />
            ) : (
              <div className="space-y-2.5">
                {taggedPeople.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-hubble-purpleBorder/70 bg-white px-3.5 py-3 dark:border-cosmic-border dark:bg-cosmic-surfaceAlt"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        src={person.avatar}
                        name={person.name}
                        size="md"
                        shape="rounded-square"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="text-sm font-bold text-[#1E1438] dark:text-white">
                            {person.name}
                          </span>
                          <span className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                            {person.handle}
                          </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                          <Tag className="h-3 w-3 shrink-0 text-hubble-primary dark:text-cosmic-accent" />
                          {person.taggedInTitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        removeTaggedPerson(person.id);
                        showToast(`Untagged ${person.name}`, 'info');
                      }}
                      className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#EF4444] transition-colors hover:bg-[#FEE2E2] dark:border-red-800 dark:bg-red-950/50 dark:text-red-300"
                    >
                      <Tag className="h-3 w-3" aria-hidden="true" />
                      Untag
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : (
            <EmptyState
              icon={<ImageIcon className="h-7 w-7" />}
              title="No tagged hubbs yet."
              description="Hubbs you are tagged in by friends will show up right here."
            />
          )}
        </section>
      )}

      {/* Hubbers (Followers) & Hubs (Following) Modal */}
      <AdaptiveModal
        open={hubbersModalOpen}
        onClose={() => setHubbersModalOpen(false)}
        title={
          hubModalTab === 'hub'
            ? `Hubbers (${hubFollowersList.length})`
            : `Hubs (${hubsFollowingList.length})`
        }
        subtitle={
          hubModalTab === 'hub'
            ? 'People who follow you'
            : 'People you follow'
        }
      >
        <div className="mb-4 grid grid-cols-2 rounded-2xl border border-hubble-purpleBorder/80 bg-[#FBF9FF] p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80">
          <button
            type="button"
            onClick={() => setHubModalTab('hub')}
            className={`focus-ring rounded-xl py-2 text-xs font-bold transition-all ${
              hubModalTab === 'hub'
                ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                : 'text-hubble-textPrimary dark:text-cosmic-accent'
            }`}
          >
            Hubbers ({hubFollowersList.length})
          </button>
          <button
            type="button"
            onClick={() => setHubModalTab('hubs')}
            className={`focus-ring rounded-xl py-2 text-xs font-bold transition-all ${
              hubModalTab === 'hubs'
                ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                : 'text-hubble-textPrimary dark:text-cosmic-accent'
            }`}
          >
            Hubs ({hubsFollowingList.length})
          </button>
        </div>

        {activeModalMembers.length === 0 ? (
          <p className="py-6 text-center text-xs font-medium text-hubble-textMuted dark:text-cosmic-muted">
            {hubModalTab === 'hub'
              ? 'No Hubbers yet. People who follow you will appear here.'
              : 'No Hubs yet. People you follow will appear here.'}
          </p>
        ) : (
          <ul className="space-y-3">
            {activeModalMembers.map((member) => {
              const isConnected = Boolean(followedAuthors[member.name]);
              return (
                <li key={member.id} className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setHubbersModalOpen(false);
                      navigate(
                        getUserProfilePath(
                          { id: member.id, name: member.name, handle: member.handle },
                          userDirectory,
                          currentUser
                        )
                      );
                    }}
                    className="focus-ring group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left"
                  >
                    <Avatar
                      src={member.avatar}
                      name={member.name}
                      size="sm"
                      shape="rounded-square"
                      ring
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                        {member.name}
                      </p>
                      <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {member.handle} ·{' '}
                        {getDynamicHubberCount(member.name, {
                          currentUser,
                          followedAuthors,
                          hubbedByUsers,
                        })}{' '}
                        Hubbers
                      </p>
                    </div>
                  </button>
                  <Button
                    size="sm"
                    variant={isConnected ? 'secondary' : 'primary'}
                    loading={Boolean(pendingFollow[member.name])}
                    onClick={() => handleToggleMemberHub(member)}
                  >
                    {isConnected ? 'Hubbers' : 'Hub'}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </AdaptiveModal>

      {/* Glowing Expo Settings Modal triggered from Profile top-left gear button */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onEditProfile={() => {
          setSettingsOpen(false);
          setEditProfileOpen(true);
        }}
        onEditCover={() => {
          setSettingsOpen(false);
          setEditCoverOpen(true);
        }}
      />

      <EditProfileModal open={editProfileOpen} onClose={() => setEditProfileOpen(false)} />
      <EditCoverModal open={editCoverOpen} onClose={() => setEditCoverOpen(false)} />
      <MaskSelectorModal
        open={maskModalOpen}
        onClose={() => setMaskModalOpen(false)}
        onProceedToAdjust={(mascot) => {
          setMaskModalOpen(false);
          setPendingAvatar({ src: mascot.avatarUrl, maskId: mascot.id });
        }}
      />
      <AdjustMaskModal
        open={Boolean(pendingAvatar)}
        imageSrc={pendingAvatar?.src || ''}
        onClose={closePendingAvatar}
        onSave={handleSaveAdjustedAvatar}
      />
      <CreateHubModal open={composerOpen} onClose={() => setComposerOpen(false)} initialMode="post" />
      <PostOptionsMenuModal post={menuPost} onClose={() => setMenuPost(null)} />

      {/* Saved Post Detail Modal */}
      <AdaptiveModal
        open={Boolean(activeDetailPost)}
        onClose={() => setDetailPostId(null)}
        title="Saved Hubb"
        maxWidthClass="md:max-w-lg"
      >
        {activeDetailPost && (() => {
          const detailAuthor = resolveLiveAuthor(activeDetailPost, currentUser, userDirectory);
          const isDetailLiked = Boolean(likedPosts[activeDetailPost.id]);
          const isDetailBuzzed = Boolean(buzzedPosts[activeDetailPost.id]);
          const isDetailSaved = Boolean(savedPostIds[activeDetailPost.id]);
          return (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDetailPostId(null);
                    navigate(
                      getUserProfilePath(
                        {
                          id: detailAuthor.id || activeDetailPost.authorId,
                          name: detailAuthor.name,
                          handle: detailAuthor.handle,
                          isUserCreated: activeDetailPost.isUserCreated,
                        },
                        userDirectory,
                        currentUser
                      )
                    );
                  }}
                  className="focus-ring group flex min-w-0 items-center gap-2.5 rounded-xl text-left"
                >
                  <Avatar
                    src={detailAuthor.avatar}
                    name={detailAuthor.name}
                    size="md"
                    shape="rounded-square"
                    ring
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                        {detailAuthor.name}
                      </p>
                      {activeDetailPost.isTrendingBuzz && <Badge variant="pink">Trending Buzz</Badge>}
                    </div>
                    <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                      {detailAuthor.handle}
                      {activeDetailPost.timeAgo ? ` · ${activeDetailPost.timeAgo}` : ''}
                    </p>
                  </div>
                </button>
                <Button
                  size="sm"
                  variant={isDetailSaved ? 'secondary' : 'primary'}
                  onClick={() => handleRemoveSavedPost(activeDetailPost.id)}
                >
                  <Bookmark className="mr-1 h-3.5 w-3.5" fill={isDetailSaved ? 'currentColor' : 'none'} />
                  {isDetailSaved ? 'Saved' : 'Save'}
                </Button>
              </div>

              {activeDetailPost.music && (
                <MusicBadge
                  variant="post"
                  contextId={`saved-detail-${activeDetailPost.id}`}
                  music={activeDetailPost.music}
                />
              )}

              {activeDetailPost.caption && (
                <p className="text-sm leading-relaxed text-hubble-textPrimary dark:text-white">
                  {activeDetailPost.caption}
                </p>
              )}

              {Array.isArray(activeDetailPost.tags) && activeDetailPost.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activeDetailPost.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs font-semibold text-hubble-primary dark:text-cosmic-accent"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {activeDetailPost.isVideo && (activeDetailPost.videoUrl || activeDetailPost.mediaUri) ? (
                <video
                  src={activeDetailPost.videoUrl || activeDetailPost.mediaUri}
                  poster={
                    activeDetailPost.mediaUri && activeDetailPost.videoUrl
                      ? activeDetailPost.mediaUri
                      : undefined
                  }
                  controls
                  playsInline
                  className="max-h-96 w-full rounded-2xl bg-black object-contain"
                />
              ) : activeDetailPost.mediaUri ? (
                <img
                  src={activeDetailPost.mediaUri}
                  alt={activeDetailPost.caption || `${detailAuthor.name}'s hubb`}
                  className="max-h-96 w-full rounded-2xl object-cover"
                />
              ) : null}

              <div className="flex items-center gap-4 border-t border-hubble-purpleBorder/60 pt-3 text-xs font-semibold text-hubble-textMuted dark:border-cosmic-border dark:text-cosmic-muted">
                <button
                  type="button"
                  onClick={() => postService.toggleLike(activeDetailPost.id)}
                  className={`focus-ring inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors ${
                    isDetailLiked
                      ? 'text-hubble-accentPink'
                      : 'hover:text-hubble-accentPink'
                  }`}
                >
                  <Heart className="h-4 w-4" fill={isDetailLiked ? 'currentColor' : 'none'} />
                  {formatCompactCount(activeDetailPost.likesCount || 0)}
                </button>
                <button
                  type="button"
                  onClick={() => postService.toggleBuzz(activeDetailPost.id)}
                  className={`focus-ring inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors ${
                    isDetailBuzzed ? 'text-amber-500' : 'hover:text-amber-500'
                  }`}
                >
                  <Zap className="h-4 w-4" fill={isDetailBuzzed ? 'currentColor' : 'none'} />
                  {formatCompactCount(activeDetailPost.buzzesCount || 0)}
                </button>
                <span className="inline-flex items-center gap-1.5 px-2 py-1">
                  <MessageCircle className="h-4 w-4 text-hubble-primary dark:text-cosmic-accent" />
                  {getExactCommentCount(activeDetailPost)}
                </span>
              </div>

              {Array.isArray(activeDetailPost.comments) && activeDetailPost.comments.length > 0 && (
                <div className="max-h-48 space-y-2 overflow-y-auto border-t border-hubble-purpleBorder/60 pt-3 dark:border-cosmic-border">
                  {activeDetailPost.comments.map((c) => {
                    const cAuthor = resolveLiveAuthor(c, currentUser, userDirectory);
                    return (
                      <div
                        key={c.id}
                        className="flex items-start gap-2 rounded-xl bg-hubble-purpleBg/60 px-3 py-2 dark:bg-cosmic-elevated"
                      >
                        <Avatar
                          src={cAuthor.avatar}
                          name={cAuthor.name}
                          size="xs"
                          shape="rounded-square"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
                              {cAuthor.name}
                            </span>
                            <span className="text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                              {c.timeAgo}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-hubble-textBody dark:text-cosmic-muted">
                            {c.text}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </AdaptiveModal>
    </div>
  );
}
