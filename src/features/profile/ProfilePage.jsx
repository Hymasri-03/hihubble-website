import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Camera,
  Film,
  Image as ImageIcon,
  MoreVertical,
  Pencil,
  Settings as SettingsIcon,
  Tag,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { hubclipService, postService, profileService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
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
import { createLocalMediaUrl, formatCompactCount } from '@/utils/format';
import { getUserProfilePath } from '@/utils/profileNav';
import { getDynamicHubberCount } from '@/utils/hubCounts';
import { resolveLiveAuthor } from '@/utils/authorProfile';

const PROFILE_ICON_TABS = [
  { id: 'posts', label: 'Your Posts', icon: ImageIcon },
  { id: 'hubclips', label: 'Hubclips', icon: Video },
  { id: 'saved', label: 'Saved Hubbs', icon: Bookmark },
  { id: 'tagged', label: 'Tagged', icon: Tag },
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const avatarInputRef = useRef(null);
  const showToast = useToastStore((s) => s.showToast);

  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const savedPostIds = useAppStore((s) => s.savedPostIds || {});
  const hiddenPostIds = useAppStore((s) => s.hiddenPostIds || {});
  const followedAuthors = useAppStore((s) => s.followedAuthors || {});
  const userDirectory = useAppStore((s) => s.userDirectory || {});
  const hubbedByUsers = useAppStore((s) => s.hubbedByUsers || []);
  const taggedPeople = useAppStore((s) => s.taggedPeople || []);
  const addTaggedPerson = useAppStore((s) => s.addTaggedPerson);
  const removeTaggedPerson = useAppStore((s) => s.removeTaggedPerson);
  const storePostsCount = useAppStore((s) => (s.posts || []).length);

  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState([]);
  const [clips, setClips] = useState([]);
  const [hubModalTab, setHubModalTab] = useState('hubbing');
  const [pendingFollow, setPendingFollow] = useState({});

  const [activeTab, setActiveTab] = useState('tagged');
  const [taggedSubTab, setTaggedSubTab] = useState('people');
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

  useEffect(() => {
    let active = true;
    setLoading(true);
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

  const userPosts = posts.filter((p) => p.isUserCreated && !hiddenPostIds[p.id]);
  const savedPosts = posts.filter((p) => Boolean(savedPostIds[p.id]) && !hiddenPostIds[p.id]);

  const hubbingList = useMemo(() => {
    return Object.keys(followedAuthors)
      .filter((name) => Boolean(followedAuthors[name]))
      .map((name) => {
        const record = userDirectory[name];
        return (
          record || {
            id: `usr_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
            name,
            handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
            avatar: '',
            roleBadge: 'Hubber on Hi-Hubble',
            hubbedCount: 1,
          }
        );
      });
  }, [followedAuthors, userDirectory]);

  const hubbedList = useMemo(() => {
    return Array.from(new Set(hubbedByUsers)).map((name) => {
      const record = userDirectory[name];
      return (
        record || {
          id: `usr_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
          name,
          handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
          avatar: '',
          roleBadge: 'Hubber on Hi-Hubble',
          hubbedCount: 0,
        }
      );
    });
  }, [hubbedByUsers, userDirectory]);

  const activeModalMembers = hubModalTab === 'hubbing' ? hubbingList : hubbedList;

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

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to change your avatar.');
      return;
    }
    const url = createLocalMediaUrl(file);
    setPendingAvatar({ src: url, maskId: null });
  };

  const handleSaveAdjustedAvatar = async (croppedUrl) => {
    const patch = { avatarUrl: croppedUrl };
    if (pendingAvatar?.maskId !== undefined) {
      patch.selectedMaskId = pendingAvatar.maskId;
    }
    await profileService.updateProfile(patch);
    setPendingAvatar(null);
    showToast('Profile photo updated!', 'success');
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
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop',
      taggedInTitle: tagNote.trim() || 'Latest Hub Post',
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
              {/* Rounded-Square Avatar with Camera Badge */}
              <div
                className="shrink-0"
                style={{ position: 'relative', zIndex: 30, marginTop: '-44px' }}
              >
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="block h-[78px] w-[78px] rounded-2xl border-[3px] border-white bg-[#140E33] object-cover shadow-hubble dark:border-cosmic-surface"
                />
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

          {/* 3-Column Stats Row matching Screenshot 3 (YOUR POSTS | HUBBERS | HUBS) */}
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              className="focus-ring flex flex-col items-center justify-center rounded-2xl border border-hubble-purpleBorder/80 bg-white py-3 text-center shadow-[0_2px_6px_rgba(124,58,237,0.05)] transition-colors hover:bg-hubble-purpleBg/40 dark:border-cosmic-border dark:bg-cosmic-elevated/70"
            >
              <span className="font-display text-lg font-bold text-[#1E1438] dark:text-white">
                {userPosts.length}
              </span>
              <span className="mt-0.5 text-[10px] font-bold tracking-wider text-hubble-textMuted dark:text-cosmic-muted">
                YOUR POSTS
              </span>
            </button>

            <button
              type="button"
              onClick={() => setHubbersModalOpen(true)}
              className="focus-ring flex flex-col items-center justify-center rounded-2xl border border-hubble-purpleBorder/80 bg-white py-3 text-center shadow-[0_2px_6px_rgba(124,58,237,0.05)] transition-colors hover:bg-hubble-purpleBg/40 dark:border-cosmic-border dark:bg-cosmic-elevated/70"
            >
              <span className="font-display text-lg font-bold text-[#1E1438] dark:text-white">
                {hubbingList.length}
              </span>
              <span className="mt-0.5 text-[10px] font-bold tracking-wider text-hubble-textMuted dark:text-cosmic-muted">
                HUBBERS
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('hubclips')}
              className="focus-ring flex flex-col items-center justify-center rounded-2xl border border-hubble-purpleBorder/80 bg-white py-3 text-center shadow-[0_2px_6px_rgba(124,58,237,0.05)] transition-colors hover:bg-hubble-purpleBg/40 dark:border-cosmic-border dark:bg-cosmic-elevated/70"
            >
              <span className="font-display text-lg font-bold text-[#1E1438] dark:text-white">
                {clips.length}
              </span>
              <span className="mt-0.5 text-[10px] font-bold tracking-wider text-hubble-textMuted dark:text-cosmic-muted">
                HUBS
              </span>
            </button>
          </div>
        </div>

        {/* 4-Icon Underline Tab Bar matching Screenshot 3 */}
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
            description="Capture a moment or post an update to share with your hubbers!"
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
                    aria-label="Post options"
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
        savedPosts.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-7 w-7" />}
            title="No saved Hubs yet."
            description="Items you bookmark will appear here for easy access anytime."
            actionLabel="Explore Hubs"
            onAction={() => navigate('/')}
          />
        ) : (
          <div className="space-y-3">
            {savedPosts.map((post) => {
              const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
              return (
              <article key={post.id} className="hubble-card p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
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
                      <p className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                        {liveAuthor.name}
                      </p>
                      <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {liveAuthor.handle}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuPost(post);
                    }}
                    aria-label="Post options"
                    className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
                  >
                    <MoreVertical className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {post.music && (
                  <MusicBadge variant="post" contextId={`saved-${post.id}`} music={post.music} />
                )}
                <p className="text-sm text-hubble-textBody dark:text-cosmic-muted">{post.caption}</p>
              </article>
              );
            })}
          </div>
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

          {/* Full-width 2-Pill Bar: Tagged People (3) | Tagged Posts (0) */}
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
              Tagged Posts (0)
            </button>
          </div>

          {/* Tagged List */}
          {taggedSubTab === 'people' ? (
            taggedPeople.length === 0 ? (
              <EmptyState
                icon={<Tag className="h-7 w-7" />}
                title="No tagged people yet."
                description="Tag your friends and teammates in posts to highlight them here!"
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
              title="No tagged posts yet."
              description="Posts you are tagged in by friends will show up right here."
            />
          )}
        </section>
      )}

      {/* Hubbers Modal */}
      <AdaptiveModal
        open={hubbersModalOpen}
        onClose={() => setHubbersModalOpen(false)}
        title={
          hubModalTab === 'hubbing'
            ? `Hubbing (${hubbingList.length})`
            : `Hubbed (${hubbedList.length})`
        }
        subtitle="People connected with your Hi-Hubble universe"
      >
        <div className="mb-4 grid grid-cols-2 rounded-2xl border border-hubble-purpleBorder/80 bg-[#FBF9FF] p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80">
          <button
            type="button"
            onClick={() => setHubModalTab('hubbing')}
            className={`focus-ring rounded-xl py-2 text-xs font-bold transition-all ${
              hubModalTab === 'hubbing'
                ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                : 'text-hubble-textPrimary dark:text-cosmic-accent'
            }`}
          >
            Hubbing ({hubbingList.length})
          </button>
          <button
            type="button"
            onClick={() => setHubModalTab('hubbed')}
            className={`focus-ring rounded-xl py-2 text-xs font-bold transition-all ${
              hubModalTab === 'hubbed'
                ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                : 'text-hubble-textPrimary dark:text-cosmic-accent'
            }`}
          >
            Hubbed ({hubbedList.length})
          </button>
        </div>

        {activeModalMembers.length === 0 ? (
          <p className="py-6 text-center text-xs font-medium text-hubble-textMuted dark:text-cosmic-muted">
            {hubModalTab === 'hubbing'
              ? 'You have not Hubbed anyone yet.'
              : 'No one has Hubbed you yet.'}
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
        onClose={() => setPendingAvatar(null)}
        onSave={handleSaveAdjustedAvatar}
      />
      <CreateHubModal open={composerOpen} onClose={() => setComposerOpen(false)} initialMode="post" />
      <PostOptionsMenuModal post={menuPost} onClose={() => setMenuPost(null)} />
    </div>
  );
}
