import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  Camera,
  CheckCheck,
  Film,
  Heart,
  LogIn,
  LogOut,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Tag,
  User,
  UserCheck,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  authService,
  bubbleService,
  chatService,
  hubclipService,
  notificationService,
  postService,
  profileService,
  storyService,
} from '@/services';
import { useAppStore, useToastStore } from '@/store';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  FeedCardSkeleton,
  Input,
  Switch,
} from '@/components/ui';
import { CreateHubModal } from '@/features/create/CreateHubModal';
import { MusicBadge } from '@/features/music';
import { StoriesBar } from '@/features/stories/StoriesBar';
import { StoryViewerModal } from '@/features/stories/StoryViewerModal';
import { formatCompactCount } from '@/utils/format';

const FEED_TABS = [
  { id: 'for-you', label: 'For you' },
  { id: 'following', label: 'Following' },
  { id: 'buzz', label: 'Buzz' },
];

const PROFILE_TABS = [
  { id: 'hubs', label: 'Hubs' },
  { id: 'hubclips', label: 'Hubclips' },
  { id: 'saved', label: 'Saved' },
  { id: 'tagged', label: 'Tagged' },
];

const SECTION_META = {
  home: {
    title: 'Home',
    subtitle: 'Discover Hubs, stories, and trending Buzz across HiHubble',
    emptyTitle: 'No hubs shared yet.',
    emptyDescription: 'Capture a moment or post an update to share with your hubbers!',
    emptyCta: '+ Create First Hub',
    icon: Camera,
  },
  auth: {
    title: 'Session & Auth Access',
    subtitle: 'CONNECT · SHARE · BELONG — Switch sessions or explore as Guest',
    emptyTitle: 'No active session',
    emptyDescription: 'Sign in or explore as a guest to browse HiHubble.',
    emptyCta: 'Sign In Demo',
    icon: ShieldCheck,
  },
  hubbing: {
    title: 'Hubbing',
    subtitle: 'Short-form HubClips video stream',
    emptyTitle: 'No Hubclips yet.',
    emptyDescription: 'Share short video clips and let your creativity shine across Hubble!',
    emptyCta: '+ Record Hubclip',
    icon: Film,
  },
  bubbles: {
    title: 'Bubbles',
    subtitle: 'Communities for discussions and debates, plus your group chats.',
    emptyTitle: 'No Bubbles yet.',
    emptyDescription: 'Communities for discussions and debates, plus your group chats.',
    emptyCta: 'Discover Bubbles',
    icon: MessageSquare,
  },
  chats: {
    title: 'DMs & Group Chats',
    subtitle: 'Direct messages & creator group chats',
    emptyTitle: 'Start chatting...',
    emptyDescription: 'Select a conversation or start a new Hubbie chat.',
    emptyCta: 'Refresh Chats',
    icon: MessageCircle,
  },
  search: {
    title: 'Search HiHubble',
    subtitle: 'Discover creators, trending hashtags, and Hubs',
    emptyTitle: 'No matching results found.',
    emptyDescription: 'Try searching for @alex_rivers, #Hubbing, or #trending.',
    emptyCta: 'Clear Search',
    icon: Search,
  },
  notifications: {
    title: 'Notifications',
    subtitle: 'Hubbies requests, Buzzes, and story highlights',
    emptyTitle: 'No notifications yet.',
    emptyDescription: 'New Hubbies requests and Buzz alerts will appear right here.',
    emptyCta: 'Refresh Alerts',
    icon: Bell,
  },
  profile: {
    title: 'Profile',
    subtitle: 'Hubs, Hubclips, Saved, Hubbers & Hubbies',
    emptyTitle: 'No hubs shared yet.',
    emptyDescription: 'Capture a moment or post an update to share with your hubbers!',
    emptyCta: '+ Create First Hub',
    icon: User,
  },
  settings: {
    title: 'Settings & Accessibility',
    subtitle: 'Cosmic dark mode, high contrast, larger text & reduced motion apply app-wide',
    emptyTitle: 'No live sessions recorded yet.',
    emptyDescription: 'Your recorded live replays will appear here automatically.',
    emptyCta: 'Refresh History',
    icon: Settings,
  },
};

export default function PhaseRouteView({ section }) {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const themeMode = useAppStore((s) => s.themeMode);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const storePostsCount = useAppStore((s) => (s.posts || []).length);
  const storeStoriesCount = useAppStore((s) =>
    (s.storyGroups || []).reduce((acc, g) => acc + (g?.stories?.length || 0), 0)
  );
  const likedPosts = useAppStore((s) => s.likedPosts);
  const buzzedPosts = useAppStore((s) => s.buzzedPosts);
  const savedPostIds = useAppStore((s) => s.savedPostIds);
  const joinedBubbles = useAppStore((s) => s.joinedBubbles);
  const followedAuthors = useAppStore((s) => s.followedAuthors);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [feedTab, setFeedTab] = useState('for-you');
  const [profileTab, setProfileTab] = useState('hubs');

  const [posts, setPosts] = useState([]);
  const [storyGroups, setStoryGroups] = useState([]);
  const [activeStoryGroup, setActiveStoryGroup] = useState(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerMode, setComposerMode] = useState('post');

  const [clips, setClips] = useState([]);
  const [activeClipIndex, setActiveClipIndex] = useState(0);
  const [clipMuted, setClipMuted] = useState(true);
  const [bubbles, setBubbles] = useState([]);
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [chatDraft, setChatDraft] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [liveHistory, setLiveHistory] = useState([]);

  const meta = SECTION_META[section] || SECTION_META.home;
  const Icon = meta.icon;

  const loadSectionData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      if (section === 'home') {
        const [feed, stories] = await Promise.all([
          postService.getFeed(feedTab, 'trending'),
          storyService.getStories(),
        ]);
        setPosts(feed);
        setStoryGroups(stories);
      } else if (section === 'search') {
        const feed = await postService.getFeed('for-you', 'trending');
        setPosts(feed);
      } else if (section === 'profile') {
        const [feed, clipList] = await Promise.all([
          postService.getFeed('for-you', 'trending'),
          hubclipService.getHubClips(),
        ]);
        setPosts(feed);
        setClips(clipList);
      } else if (section === 'hubbing') {
        const list = await hubclipService.getHubClips();
        setClips(list);
        setActiveClipIndex(0);
      } else if (section === 'bubbles') {
        const list = await bubbleService.getCommunities();
        setBubbles(list);
      } else if (section === 'chats') {
        const list = await chatService.getConversations();
        setChats(list);
        setActiveChatId((prev) => prev || list[0]?.id || null);
      } else if (section === 'notifications') {
        const list = await notificationService.getNotifications();
        setNotifications(list);
      } else if (section === 'settings') {
        const history = await profileService.getLiveHistory();
        setLiveHistory(history);
      } else {
        await postService.getMoods();
      }
    } catch {
      const msg = 'Unable to load data right now. Please try again.';
      setLoadError(msg);
      showToast('Failed to load content', 'error', msg, {
        actionLabel: 'Retry',
        onAction: () => {
          loadSectionData();
        },
      });
    } finally {
      setLoading(false);
    }
  }, [section, feedTab, showToast]);

  useEffect(() => {
    loadSectionData();
  }, [loadSectionData, storePostsCount, storeStoriesCount]);

  const guardGuestWrite = () => {
    if (!session || session.isGuest) {
      showToast(
        'Guest mode is read-only',
        'error',
        'Sign in to like, buzz, bookmark, join Bubbles, or send messages.',
        {
          actionLabel: 'Open Auth',
          onAction: () => navigate('/auth'),
        }
      );
      return true;
    }
    return false;
  };

  const openComposer = (mode = 'post') => {
    setComposerMode(mode);
    setComposerOpen(true);
  };

  const handleLikePost = async (postId) => {
    if (guardGuestWrite()) return;
    try {
      const isLiked = await postService.toggleLike(postId);
      const updated = await postService.getFeed(feedTab, 'trending');
      setPosts(updated);
      showToast(isLiked ? 'Liked Hub!' : 'Removed like', 'info');
    } catch {
      showToast('Could not update like', 'error');
    }
  };

  const handleBuzzPost = async (postId) => {
    if (guardGuestWrite()) return;
    try {
      const isBuzzed = await postService.toggleBuzz(postId);
      const updated = await postService.getFeed(feedTab, 'trending');
      setPosts(updated);
      showToast(isBuzzed ? 'Buzzed this Hub ⚡' : 'Removed Buzz', 'success');
    } catch {
      showToast('Could not update Buzz', 'error');
    }
  };

  const handleSavePost = async (postId) => {
    if (guardGuestWrite()) return;
    try {
      const isSaved = await postService.toggleBookmark(postId);
      const updated = await postService.getFeed(feedTab, 'trending');
      setPosts(updated);
      showToast(isSaved ? 'Saved to your Hubs' : 'Removed from Saved', 'info');
    } catch {
      showToast('Could not update bookmark', 'error');
    }
  };

  const handleToggleBubble = async (name) => {
    if (guardGuestWrite()) return;
    try {
      const joined = await bubbleService.toggleJoin(name);
      showToast(joined ? `Joined ${name}` : `Left ${name}`, 'success');
    } catch {
      showToast('Could not update Bubble membership', 'error');
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (guardGuestWrite()) return;
    if (!activeChatId) return;

    if (!chatDraft.trim()) {
      showToast('Message cannot be empty', 'error', 'Type a message before sending.');
      return;
    }

    const msg = {
      id: `msg_${Date.now()}`,
      sender: 'user',
      senderName: currentUser.name,
      text: chatDraft.trim(),
      time: 'Just now',
      read: true,
    };
    setChatDraft('');
    try {
      await chatService.sendMessage(activeChatId, msg);
      setChats(useAppStore.getState().chats);
    } catch {
      showToast('Message failed to send', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications(useAppStore.getState().notifications);
      showToast('All notifications marked as read', 'success');
    } catch {
      showToast('Could not update notifications', 'error');
    }
  };

  const activeClip = clips[activeClipIndex] || null;
  const activeChat = chats.find((c) => c.id === activeChatId) || null;
  const savedPostsList = posts.filter((p) => Boolean(savedPostIds[p.id]));
  const userCreatedHubs = posts.filter((p) => p.isUserCreated);

  const filteredSearchPosts = searchQuery.trim()
    ? posts.filter(
        (p) =>
          (p.caption || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.authorName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.handle || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : posts;

  return (
    <div className="space-y-4">
      {/* Stories Bar on Home (with + Story & Music Stickers) */}
      {section === 'home' && !loading && !loadError && (
        <StoriesBar
          storyGroups={storyGroups}
          onAddStory={() => openComposer('story')}
          onSelectGroup={(group) => setActiveStoryGroup(group)}
        />
      )}

      {/* Header Card */}
      <section className="hubble-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-hubble-textPrimary dark:text-white">
                {meta.title}
              </h1>
              {session?.isGuest && <Badge variant="warning">Guest (Read-Only)</Badge>}
            </div>
            <p className="text-sm text-hubble-textMuted dark:text-cosmic-muted">
              {meta.subtitle}
            </p>
          </div>

          {section === 'home' && (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => openComposer('story')}
              >
                Add Story
              </Button>
              <Button
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => openComposer('post')}
              >
                New Post
              </Button>
            </div>
          )}
        </div>

        {/* Feed Tabs matching Expo FeedTabs.tsx */}
        {section === 'home' && (
          <div
            role="tablist"
            aria-label="Feed filter tabs"
            className="mt-4 flex items-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg/80 p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80"
          >
            {FEED_TABS.map((tab) => {
              const isSelected = feedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFeedTab(tab.id)}
                  className={`focus-ring flex-1 rounded-full py-2 text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                      : 'text-hubble-textPrimary hover:text-hubble-brandDeep dark:text-cosmic-accent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Theme & Accessibility Toggles on Settings */}
        {section === 'settings' && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-hubble-purpleBorder/70 pt-4 dark:border-cosmic-border sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl bg-hubble-purpleBg/80 px-3.5 py-2.5 dark:bg-cosmic-elevated/80">
              <span className="text-xs font-semibold text-hubble-textPrimary dark:text-white">
                Cosmic Dark Theme
              </span>
              <Switch
                checked={themeMode === 'dark'}
                onChange={() => toggleTheme()}
                label="Toggle Cosmic Dark Theme"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-hubble-purpleBg/80 px-3.5 py-2.5 dark:bg-cosmic-elevated/80">
              <span className="text-xs font-semibold text-hubble-textPrimary dark:text-white">
                Larger Text (A11y)
              </span>
              <Switch
                checked={settings.largerText}
                onChange={(val) => updateSettings({ largerText: val })}
                label="Toggle Larger Text"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-hubble-purpleBg/80 px-3.5 py-2.5 dark:bg-cosmic-elevated/80">
              <span className="text-xs font-semibold text-hubble-textPrimary dark:text-white">
                High Contrast (A11y)
              </span>
              <Switch
                checked={settings.highContrast}
                onChange={(val) => updateSettings({ highContrast: val })}
                label="Toggle High Contrast"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-hubble-purpleBg/80 px-3.5 py-2.5 dark:bg-cosmic-elevated/80">
              <span className="text-xs font-semibold text-hubble-textPrimary dark:text-white">
                Reduce Motion (A11y)
              </span>
              <Switch
                checked={settings.reduceMotion}
                onChange={(val) => updateSettings({ reduceMotion: val })}
                label="Toggle Reduce Motion"
              />
            </div>
          </div>
        )}
      </section>

      {/* Loading / Error / Real Content & Real Empty States */}
      {loading ? (
        <div className="space-y-4">
          <FeedCardSkeleton />
          <FeedCardSkeleton />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={<RefreshCw className="h-7 w-7" />}
          title="Something went wrong"
          description={loadError}
          actionLabel="Try Again"
          onAction={loadSectionData}
        />
      ) : section === 'home' ? (
        posts.length === 0 ? (
          <EmptyState
            icon={<Camera className="h-7 w-7" />}
            title={
              feedTab === 'following' ? 'Not following anyone yet.' : meta.emptyTitle
            }
            description={
              feedTab === 'following'
                ? 'Follow friends and creators to see their cosmic updates here!'
                : meta.emptyDescription
            }
            actionLabel={feedTab === 'following' ? '+ Follow Hubbies' : meta.emptyCta}
            onAction={() => {
              if (feedTab === 'following') {
                setFeedTab('for-you');
              } else {
                openComposer('post');
              }
            }}
          />
        ) : (
          <div className="space-y-4">
            {posts.map((post) => {
              const isLiked = Boolean(likedPosts[post.id]);
              const isBuzzed = Boolean(buzzedPosts[post.id]);
              const isSaved = Boolean(savedPostIds[post.id]);
              return (
                <article key={post.id} className="hubble-card overflow-hidden p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={post.authorAvatar} name={post.authorName} size="md" ring />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                        {post.authorName}
                      </p>
                      <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {post.handle} · {post.timeAgo}
                      </p>
                    </div>
                    {post.isTrendingBuzz && <Badge variant="pink">Trending Buzz</Badge>}
                  </div>

                  {/* Attached Music Bar (Song Title, Artist & Playable Clip Portion) */}
                  {post.music && (
                    <MusicBadge
                      variant="post"
                      contextId={post.id}
                      music={post.music}
                    />
                  )}

                  <p className="text-sm leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
                    {post.caption}
                  </p>

                  {post.isVideo && post.videoUrl ? (
                    <div className="overflow-hidden rounded-2xl border border-hubble-purpleBorder/70 bg-cosmic-bg dark:border-cosmic-border">
                      <video
                        src={post.videoUrl}
                        poster={post.mediaUri}
                        controls
                        playsInline
                        muted
                        className="max-h-96 w-full object-cover"
                      />
                    </div>
                  ) : (
                    post.mediaUri && (
                      <div className="overflow-hidden rounded-2xl border border-hubble-purpleBorder/70 dark:border-cosmic-border">
                        <img
                          src={post.mediaUri}
                          alt={post.caption}
                          loading="lazy"
                          className="max-h-80 w-full object-cover"
                        />
                      </div>
                    )
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={isLiked ? 'primary' : 'ghost'}
                        leftIcon={
                          <Heart
                            className={isLiked ? 'h-3.5 w-3.5 fill-current' : 'h-3.5 w-3.5'}
                          />
                        }
                        onClick={() => handleLikePost(post.id)}
                      >
                        {formatCompactCount(post.likesCount)}
                      </Button>
                      <Button
                        size="sm"
                        variant={isBuzzed ? 'secondary' : 'ghost'}
                        leftIcon={<Zap className="h-3.5 w-3.5" />}
                        onClick={() => handleBuzzPost(post.id)}
                      >
                        {formatCompactCount(post.buzzesCount)}
                      </Button>
                      <span className="px-2 text-xs font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                        {formatCompactCount(post.commentsCount)} Comments
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant={isSaved ? 'secondary' : 'ghost'}
                      aria-label={isSaved ? 'Remove bookmark' : 'Bookmark Hub'}
                      leftIcon={
                        <Bookmark
                          className={isSaved ? 'h-3.5 w-3.5 fill-current' : 'h-3.5 w-3.5'}
                        />
                      }
                      onClick={() => handleSavePost(post.id)}
                    >
                      {formatCompactCount(post.bookmarksCount)}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : section === 'hubbing' ? (
        !activeClip ? (
          <EmptyState
            icon={<Film className="h-7 w-7" />}
            title={meta.emptyTitle}
            description={meta.emptyDescription}
            actionLabel={meta.emptyCta}
            onAction={() => loadSectionData()}
          />
        ) : (
          <section className="hubble-card overflow-hidden p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Avatar src={activeClip.avatar} name={activeClip.author} size="sm" ring />
                <div>
                  <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">
                    {activeClip.author}
                  </p>
                  <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                    {activeClip.handle} · {activeClip.musicTitle}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={followedAuthors[activeClip.author] ? 'secondary' : 'primary'}
                  onClick={async () => {
                    if (guardGuestWrite()) return;
                    const nowFollowing = await postService.toggleFollow(activeClip.author);
                    showToast(
                      nowFollowing
                        ? `Connected with ${activeClip.author}`
                        : `Disconnected from ${activeClip.author}`,
                      'success'
                    );
                  }}
                >
                  {followedAuthors[activeClip.author] ? 'Connected' : 'Connect'}
                </Button>
                <button
                  type="button"
                  aria-label={clipMuted ? 'Unmute HubClip' : 'Mute HubClip'}
                  onClick={() => setClipMuted((m) => !m)}
                  className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-hubble-purpleBg text-hubble-brandDeep dark:bg-cosmic-elevated dark:text-cosmic-accent"
                >
                  {clipMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-cosmic-bg">
              <video
                key={activeClip.id}
                src={activeClip.videoUri}
                poster={activeClip.posterUri}
                controls
                playsInline
                muted={clipMuted}
                loop
                className="aspect-[9/12] max-h-[480px] w-full object-cover"
              />
            </div>

            <p className="text-sm text-hubble-textBody dark:text-cosmic-muted">
              {activeClip.caption}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hubble-purpleBorder/70 pt-3 dark:border-cosmic-border">
              <div className="flex items-center gap-2 text-xs font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                <Badge variant="purple">
                  Clip {activeClipIndex + 1} / {clips.length}
                </Badge>
                <span>{formatCompactCount(activeClip.likesCount)} Likes</span>
                <span>{formatCompactCount(activeClip.commentsCount)} Comments</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setActiveClipIndex((i) => (i - 1 + clips.length) % clips.length)
                  }
                >
                  Previous Clip
                </Button>
                <Button
                  size="sm"
                  onClick={() => setActiveClipIndex((i) => (i + 1) % clips.length)}
                >
                  Next Clip
                </Button>
              </div>
            </div>
          </section>
        )
      ) : section === 'bubbles' ? (
        bubbles.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-7 w-7" />}
            title={meta.emptyTitle}
            description={meta.emptyDescription}
            actionLabel={meta.emptyCta}
            onAction={loadSectionData}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {bubbles.map((bubble) => {
              const isJoined = Boolean(joinedBubbles[bubble.name]);
              return (
                <article key={bubble.id} className="hubble-card flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                        {bubble.name}
                      </h2>
                      <Badge variant="purple">{bubble.members}</Badge>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-hubble-textMuted dark:text-cosmic-muted">
                      {bubble.description}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="mt-4 w-full"
                    variant={isJoined ? 'secondary' : 'primary'}
                    onClick={() => handleToggleBubble(bubble.name)}
                  >
                    {isJoined ? 'Joined Bubble' : '+ Join Bubble'}
                  </Button>
                </article>
              );
            })}
          </div>
        )
      ) : section === 'chats' ? (
        chats.length === 0 ? (
          <EmptyState
            icon={<MessageCircle className="h-7 w-7" />}
            title={meta.emptyTitle}
            description={meta.emptyDescription}
            actionLabel={meta.emptyCta}
            onAction={loadSectionData}
          />
        ) : (
          <section className="hubble-card overflow-hidden">
            <div className="flex gap-2 overflow-x-auto border-b border-hubble-purpleBorder/80 p-3 scrollbar-none dark:border-cosmic-border">
              {chats.map((chat) => (
                <button
                  key={chat.id}
                  type="button"
                  onClick={async () => {
                    setActiveChatId(chat.id);
                    await chatService.markRead(chat.id);
                    setChats(useAppStore.getState().chats);
                  }}
                  className={`focus-ring flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeChatId === chat.id
                      ? 'border-transparent bg-hubble-gradient text-white'
                      : 'border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                  }`}
                >
                  <span>{chat.name}</span>
                  {chat.unreadCount > 0 && (
                    <span className="rounded-full bg-hubble-accentPink px-1.5 py-0.5 text-[10px] text-white">
                      {chat.unreadCount}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeChat && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-hubble-purpleBorder/60 pb-2.5 dark:border-cosmic-border">
                  <div>
                    <h2 className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                      {activeChat.name}
                    </h2>
                    <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                      {activeChat.status}
                    </p>
                  </div>
                  <Badge variant="purple">{activeChat.isGroup ? 'Group' : 'DM'}</Badge>
                </div>

                <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {activeChat.messages.length === 0 ? (
                    <div className="py-6">
                      <EmptyState
                        icon={<MessageCircle className="h-6 w-6" />}
                        title="Start chatting..."
                        description={`Send a hello message to ${activeChat.name}!`}
                      />
                    </div>
                  ) : (
                    activeChat.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                            m.sender === 'user'
                              ? 'bg-hubble-gradient text-white'
                              : 'bg-hubble-purpleBg text-hubble-textPrimary dark:bg-cosmic-elevated dark:text-white'
                          }`}
                        >
                          {m.sender !== 'user' && m.senderName && (
                            <p className="mb-0.5 text-[11px] font-bold opacity-75">
                              {m.senderName}
                            </p>
                          )}
                          <p>{m.text}</p>
                          <p className="mt-1 text-right text-[10px] opacity-70">{m.time}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSendChat} className="flex items-center gap-2 pt-2">
                  <Input
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder={`Message ${activeChat.name}...`}
                    aria-label="Message text"
                  />
                  <Button
                    type="submit"
                    aria-label="Send message"
                    leftIcon={<Send className="h-4 w-4" />}
                  >
                    Send
                  </Button>
                </form>
              </div>
            )}
          </section>
        )
      ) : section === 'notifications' ? (
        notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-7 w-7" />}
            title={meta.emptyTitle}
            description={meta.emptyDescription}
            actionLabel={meta.emptyCta}
            onAction={loadSectionData}
          />
        ) : (
          <section className="hubble-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                Recent Activity
              </h2>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
                onClick={handleMarkAllRead}
              >
                Mark all read
              </Button>
            </div>
            <ul className="divide-y divide-hubble-purpleBorder/60 dark:divide-cosmic-border">
              {notifications.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <Avatar
                    src={item.avatar}
                    name={item.displayName}
                    size="sm"
                    ring={item.isUnread}
                  />
                  <div className="min-w-0 flex-1 text-sm">
                    <span className="font-bold text-hubble-textPrimary dark:text-white">
                      {item.username}
                    </span>{' '}
                    <span className="text-hubble-textBody dark:text-cosmic-muted">
                      {item.actionText}
                    </span>
                    <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                      {item.timeAgo}
                    </p>
                  </div>
                  {item.isUnread && <Badge variant="pink">New</Badge>}
                </li>
              ))}
            </ul>
          </section>
        )
      ) : section === 'search' ? (
        <div className="space-y-4">
          <div className="hubble-card p-4">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search creators, #tags, or Hubs..."
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search HiHubble"
            />
          </div>
          {filteredSearchPosts.length === 0 ? (
            <EmptyState
              icon={<Search className="h-7 w-7" />}
              title={meta.emptyTitle}
              description={meta.emptyDescription}
              actionLabel="Clear Search"
              onAction={() => setSearchQuery('')}
            />
          ) : (
            <div className="space-y-3">
              {filteredSearchPosts.map((post) => (
                <article key={post.id} className="hubble-card p-4 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <Avatar src={post.authorAvatar} name={post.authorName} size="sm" ring />
                    <div>
                      <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">
                        {post.authorName}
                      </p>
                      <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {post.handle}
                      </p>
                    </div>
                  </div>
                  {post.music && (
                    <MusicBadge variant="post" contextId={`search-${post.id}`} music={post.music} />
                  )}
                  <p className="text-sm text-hubble-textBody dark:text-cosmic-muted">
                    {post.caption}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : section === 'profile' ? (
        <div className="space-y-4">
          <section className="hubble-card overflow-hidden">
            <div className="h-28 bg-hubble-brand-gradient" />
            <div className="px-5 pb-5">
              <div className="-mt-10 flex items-end justify-between">
                <Avatar src={currentUser.avatarUrl} name={currentUser.name} size="xl" ring />
                <Badge variant="purple">{currentUser.roleBadge}</Badge>
              </div>
              <h2 className="mt-3 font-display text-xl font-bold text-hubble-textPrimary dark:text-white">
                {currentUser.name}
              </h2>
              <p className="text-xs font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                {currentUser.handle} · {currentUser.joinedDate}
              </p>
              <p className="mt-2 text-sm text-hubble-textBody dark:text-cosmic-muted">
                {currentUser.bio}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-hubble-purpleBg p-3 text-center dark:bg-cosmic-elevated">
                <div>
                  <p className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
                    {userCreatedHubs.length}
                  </p>
                  <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">Hubs</p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
                    8
                  </p>
                  <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">Hubbers</p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
                    {Object.values(followedAuthors).filter(Boolean).length}
                  </p>
                  <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">Hubbies</p>
                </div>
              </div>

              {/* Profile Sub-Tabs */}
              <div
                role="tablist"
                aria-label="Profile sections"
                className="mt-4 flex items-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg/80 p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80"
              >
                {PROFILE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={profileTab === tab.id}
                    onClick={() => setProfileTab(tab.id)}
                    className={`focus-ring flex-1 rounded-full py-1.5 text-xs font-bold transition-all ${
                      profileTab === tab.id
                        ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                        : 'text-hubble-textPrimary dark:text-cosmic-accent'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {profileTab === 'hubs' ? (
            userCreatedHubs.length === 0 ? (
              <EmptyState
                icon={<Camera className="h-7 w-7" />}
                title="No hubs shared yet."
                description="Capture a moment or post an update to share with your hubbers!"
                actionLabel="+ Create First Hub"
                onAction={() => openComposer('post')}
              />
            ) : (
              <div className="space-y-3">
                {userCreatedHubs.map((p) => (
                  <article key={p.id} className="hubble-card p-4 space-y-2.5">
                    {p.music && (
                      <MusicBadge variant="post" contextId={`profile-${p.id}`} music={p.music} />
                    )}
                    <p className="text-sm text-hubble-textPrimary dark:text-white">{p.caption}</p>
                    {p.mediaUri && !p.isVideo && (
                      <img
                        src={p.mediaUri}
                        alt={p.caption}
                        loading="lazy"
                        className="max-h-64 w-full rounded-2xl object-cover"
                      />
                    )}
                  </article>
                ))}
              </div>
            )
          ) : profileTab === 'hubclips' ? (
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
                    <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">
                      ▶ {formatCompactCount(clip.likesCount)}
                    </span>
                  </button>
                ))}
              </div>
            )
          ) : profileTab === 'saved' ? (
            savedPostsList.length === 0 ? (
              <EmptyState
                icon={<Bookmark className="h-7 w-7" />}
                title="No saved Hubs yet."
                description="Items you bookmark will appear here for easy access anytime."
                actionLabel="Explore Hubs"
                onAction={() => navigate('/')}
              />
            ) : (
              <div className="space-y-3">
                {savedPostsList.map((post) => (
                  <article key={post.id} className="hubble-card p-4 space-y-2">
                    <p className="text-xs font-bold text-hubble-primary dark:text-cosmic-accent">
                      {post.authorName} · {post.handle}
                    </p>
                    {post.music && (
                      <MusicBadge variant="post" contextId={`saved-${post.id}`} music={post.music} />
                    )}
                    <p className="text-sm text-hubble-textBody dark:text-cosmic-muted">
                      {post.caption}
                    </p>
                  </article>
                ))}
              </div>
            )
          ) : (
            <EmptyState
              icon={<Tag className="h-7 w-7" />}
              title="No tagged people yet."
              description="Tag your friends and teammates in posts to highlight them here!"
              actionLabel="+ Tag Someone"
              onAction={() => navigate('/')}
            />
          )}
        </div>
      ) : section === 'auth' ? (
        <section className="hubble-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
                Active Session Status
              </h2>
              <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                {!session
                  ? 'No active session'
                  : session.isGuest
                    ? 'Guest Explorer (read-only)'
                    : `Signed in as ${session.fullName} (${session.email})`}
              </p>
            </div>
            <Badge variant={!session ? 'neutral' : session.isGuest ? 'warning' : 'success'}>
              {!session ? 'Signed Out' : session.isGuest ? 'Guest' : 'Authenticated'}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              leftIcon={<LogIn className="h-4 w-4" />}
              onClick={async () => {
                await authService.login({ email: currentUser.email, password: 'password123' });
                showToast(`Signed in as ${currentUser.name}`, 'success');
              }}
            >
              Sign In Demo Account
            </Button>
            <Button
              variant="secondary"
              leftIcon={<UserCheck className="h-4 w-4" />}
              onClick={async () => {
                await authService.enterGuestMode();
                showToast('Switched to Guest Mode (read-only)', 'info');
              }}
            >
              Explore as Guest
            </Button>
            {session && (
              <Button
                variant="outline"
                leftIcon={<LogOut className="h-4 w-4" />}
                onClick={async () => {
                  await authService.logout();
                  showToast('Signed out', 'info');
                }}
              >
                Sign Out
              </Button>
            )}
          </div>
        </section>
      ) : liveHistory.length === 0 ? (
        <EmptyState
          icon={<Icon className="h-7 w-7" />}
          title={meta.emptyTitle}
          description={meta.emptyDescription}
          actionLabel={meta.emptyCta}
          onAction={loadSectionData}
        />
      ) : (
        <section className="hubble-card p-4 space-y-3">
          <h2 className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
            Recent Live Session History
          </h2>
          <div className="space-y-2.5">
            {liveHistory.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-hubble-purpleBorder/70 p-3 dark:border-cosmic-border"
              >
                <img
                  src={item.thumbnailUri}
                  alt={item.title}
                  loading="lazy"
                  className="h-12 w-16 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                    {item.recordedAt} · {item.duration} · {item.viewersPeak} peak viewers
                  </p>
                </div>
                <Badge variant="purple">{item.sizeLabel}</Badge>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Story Viewer Modal (with interactive Music Sticker) */}
      <StoryViewerModal
        group={activeStoryGroup}
        onClose={() => setActiveStoryGroup(null)}
      />

      {/* Local Post/Story Composer trigger for Home & Profile buttons */}
      <CreateHubModal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        initialMode={composerMode}
      />
    </div>
  );
}
