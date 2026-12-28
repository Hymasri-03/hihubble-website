import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  Camera,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Copy,
  Film,
  Heart,
  LogIn,
  LogOut,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Tag,
  User,
  UserCheck,
  Volume2,
  VolumeX,
  X,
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
  AdaptiveModal,
  Avatar,
  Badge,
  Button,
  EmptyState,
  FeedCardSkeleton,
  Input,
  Switch,
} from '@/components/ui';
import { CreateHubModal } from '@/features/create/CreateHubModal';
import { BuzzFeedView } from '@/features/buzz/BuzzFeedView';
import { MusicBadge } from '@/features/music';
import { ShareHubModal } from '@/features/share/ShareHubModal';
import { PostOptionsMenuModal } from '@/features/posts/PostOptionsMenuModal';
import { StoriesBar } from '@/features/stories/StoriesBar';
import { StoryViewerModal } from '@/features/stories/StoryViewerModal';
import { formatCompactCount, getExactCommentCount } from '@/utils/format';
import { getUserProfilePath } from '@/utils/profileNav';
import { getDynamicHubberCount } from '@/utils/hubCounts';
import { resolveLiveAuthor } from '@/utils/authorProfile';
import { readSessionState, writeSessionState } from '@/utils/navigation';

const FLOATING_HEARTS = [
  { id: 'fh1', anim: 'animate-love-float-1', size: 'h-4 w-4', color: '#FF3B8A', delay: '0ms', offset: '-left-1 top-0' },
  { id: 'fh2', anim: 'animate-love-float-2', size: 'h-3.5 w-3.5', color: '#FB7185', delay: '70ms', offset: 'right-0 top-1' },
  { id: 'fh3', anim: 'animate-love-float-3', size: 'h-5 w-5', color: '#EF4444', delay: '35ms', offset: 'left-1 -top-1' },
  { id: 'fh4', anim: 'animate-love-float-1', size: 'h-3 w-3', color: '#FF6BA9', delay: '130ms', offset: 'left-0 top-2' },
  { id: 'fh5', anim: 'animate-love-float-2', size: 'h-4 w-4', color: '#F43F5E', delay: '165ms', offset: '-right-1 top-0' },
];

function FloatingLoveHearts({ large = false }) {
  return (
    <span className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
      {FLOATING_HEARTS.map((h) => (
        <Heart
          key={h.id}
          className={`absolute ${h.offset} ${large ? 'h-6 w-6' : h.size} ${h.anim} drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]`}
          style={{
            color: h.color,
            fill: h.color,
            animationDelay: h.delay,
          }}
        />
      ))}
    </span>
  );
}

const FEED_TABS = [
  { id: 'for-you', label: 'For you' },
  { id: 'following', label: 'Hubs' },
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
    emptyDescription: 'Capture a moment or hubb an update to share with your hubbers!',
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
    subtitle: 'Hubbing requests, Buzzes, and story highlights',
    emptyTitle: 'No notifications yet.',
    emptyDescription: 'New Hubbing requests and Buzz alerts will appear right here.',
    emptyCta: 'Refresh Alerts',
    icon: Bell,
  },
  profile: {
    title: 'Profile',
    subtitle: 'Hubs, Hubclips, Saved, Hubbing & Hubbers',
    emptyTitle: 'No hubs shared yet.',
    emptyDescription: 'Capture a moment or hubb an update to share with your Hubbers!',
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

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

export default function PhaseRouteView({ section }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const showToast = useToastStore((s) => s.showToast);

  const themeMode = useAppStore((s) => s.themeMode);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const storePostsCount = useAppStore((s) => (s.posts ? s.posts.length : 0));
  const storeStoriesCount = useAppStore((s) =>
    s.storyGroups ? s.storyGroups.reduce((acc, g) => acc + (g?.stories?.length || 0), 0) : 0
  );
  const likedPosts = useAppStore((s) => s.likedPosts);
  const likedClips = useAppStore((s) => s.likedClips || {});
  const savedClipIds = useAppStore((s) => s.savedClipIds || {});
  const buzzedPosts = useAppStore((s) => s.buzzedPosts);
  const savedPostIds = useAppStore((s) => s.savedPostIds);
  const hiddenPostIds = useAppStore((s) => s.hiddenPostIds || {});
  const blockedUsers = useAppStore((s) => s.blockedUsers || []);
  const joinedBubbles = useAppStore((s) => s.joinedBubbles);
  const rawFollowedAuthors = useAppStore((s) => s.followedAuthors);
  const rawHubbedByUsers = useAppStore((s) => s.hubbedByUsers);
  const rawStorePosts = useAppStore((s) => s.posts);
  const rawStoreHubClips = useAppStore((s) => s.hubclips);
  const followedAuthors = rawFollowedAuthors || EMPTY_OBJECT;
  const hubbedByUsers = rawHubbedByUsers || EMPTY_ARRAY;
  const storePosts = rawStorePosts || EMPTY_ARRAY;
  const storeHubClips = rawStoreHubClips || EMPTY_ARRAY;

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [feedTab, setFeedTab] = useState(() =>
    readSessionState('hihubble_home_feed_tab', 'for-you')
  );
  const [tabTransitionDir, setTabTransitionDir] = useState('right');
  const [profileTab, setProfileTab] = useState('hubs');

  useEffect(() => {
    writeSessionState('hihubble_home_feed_tab', feedTab);
  }, [feedTab]);

  const tabScrollPosRef = useRef({ 'for-you': 0, following: 0, buzz: 0 });
  const loadedSectionsRef = useRef({});

  const [posts, setPosts] = useState(() => useAppStore.getState().posts || EMPTY_ARRAY);
  const [storyGroups, setStoryGroups] = useState(
    () => useAppStore.getState().storyGroups || EMPTY_ARRAY
  );
  const [activeStoryGroup, setActiveStoryGroup] = useState(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerMode, setComposerMode] = useState('post');
  const [composerBuzzMode, setComposerBuzzMode] = useState(false);

  const [clips, setClips] = useState(() => useAppStore.getState().hubclips || EMPTY_ARRAY);
  const [activeClipIndex, setActiveClipIndex] = useState(0);
  const [clipMuted, setClipMuted] = useState(true);
  const [bubbles, setBubbles] = useState(() => useAppStore.getState().bubbles || EMPTY_ARRAY);
  const [chats, setChats] = useState(() => useAppStore.getState().chats || EMPTY_ARRAY);
  const [activeChatId, setActiveChatId] = useState(
    () => useAppStore.getState().chats?.[0]?.id || null
  );
  const [chatDraft, setChatDraft] = useState('');
  const [notifications, setNotifications] = useState(
    () => useAppStore.getState().notifications || EMPTY_ARRAY
  );
  const [searchQuery, setSearchQuery] = useState(() =>
    section === 'search' ? searchParams.get('q') || '' : ''
  );
  const [liveHistory, setLiveHistory] = useState(
    () => useAppStore.getState().liveHistory || EMPTY_ARRAY
  );
  const [pendingFollow, setPendingFollow] = useState({});
  const [heartBurst, setHeartBurst] = useState(null);
  const [commentsPostId, setCommentsPostId] = useState(null);
  const [commentsClipId, setCommentsClipId] = useState(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [sharePostId, setSharePostId] = useState(null);
  const [shareClipId, setShareClipId] = useState(null);
  const [menuPostId, setMenuPostId] = useState(null);
  const [homeVideoMuted, setHomeVideoMuted] = useState(true);
  const [fullscreenVideo, setFullscreenVideo] = useState(null);
  const [fullscreenVideoError, setFullscreenVideoError] = useState(false);

  const lastTapRef = useRef({ postId: null, time: 0 });
  const heartTimerRef = useRef(null);
  const homeVideoRefs = useRef({});
  const fullscreenVideoRef = useRef(null);

  const openFullscreenHomeVideo = useCallback((post) => {
    if (!post?.videoUrl) return;
    const inlineVid = homeVideoRefs.current[post.id];
    const startTime =
      inlineVid && Number.isFinite(inlineVid.currentTime) ? inlineVid.currentTime : 0;

    // Pause all inline Home videos to prevent multiple simultaneous playback instances
    Object.values(homeVideoRefs.current).forEach((vid) => {
      if (vid && !vid.paused) {
        try {
          vid.pause();
        } catch {
          // Ignore pause errors
        }
      }
    });

    setFullscreenVideoError(false);
    setFullscreenVideo({
      postId: post.id,
      videoUrl: post.videoUrl,
      poster: post.mediaUri || '',
      caption: post.caption || '',
      startTime,
    });
  }, []);

  const closeFullscreenHomeVideo = useCallback(() => {
    setFullscreenVideo((current) => {
      if (!current) return null;
      const fsVid = fullscreenVideoRef.current;
      const resumeTime =
        fsVid && Number.isFinite(fsVid.currentTime) ? fsVid.currentTime : current.startTime || 0;
      if (fsVid) {
        try {
          fsVid.pause();
        } catch {
          // Ignore pause errors
        }
      }

      const inlineVid = homeVideoRefs.current[current.postId];
      if (inlineVid) {
        try {
          if (Number.isFinite(resumeTime)) {
            inlineVid.currentTime = resumeTime;
          }
          const playPromise = inlineVid.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
          }
        } catch {
          // Ignore resume errors
        }
      }
      return null;
    });
    setFullscreenVideoError(false);
  }, []);

  useEffect(() => {
    if (!fullscreenVideo) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeFullscreenHomeVideo();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [fullscreenVideo, closeFullscreenHomeVideo]);

  useEffect(() => {
    if (fullscreenVideoRef.current) {
      fullscreenVideoRef.current.muted = homeVideoMuted;
    }
    Object.values(homeVideoRefs.current).forEach((vid) => {
      if (vid) vid.muted = homeVideoMuted;
    });
  }, [homeVideoMuted]);

  const meta = SECTION_META[section] || SECTION_META.home;
  const Icon = meta.icon;

  const loadSectionData = useCallback(async ({ silent = false } = {}) => {
    const storeState = useAppStore.getState();
    const hasCachedData =
      loadedSectionsRef.current[section] ||
      (section === 'home' && (storeState.posts?.length > 0 || storeState.storyGroups?.length > 0)) ||
      (section === 'search' && storeState.posts?.length > 0) ||
      (section === 'profile' && storeState.posts?.length > 0) ||
      (section === 'hubbing' && storeState.hubclips?.length > 0) ||
      (section === 'bubbles' && storeState.bubbles?.length > 0) ||
      (section === 'chats' && storeState.chats?.length > 0) ||
      (section === 'notifications' && storeState.notifications?.length > 0) ||
      (section === 'settings' && storeState.liveHistory?.length > 0) ||
      section === 'auth';

    if (!silent && !hasCachedData) {
      setLoading(true);
    }
    setLoadError(null);
    try {
      if (section === 'home') {
        const stories = await storyService.getStories();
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
        setActiveClipIndex((prev) => (prev < list.length ? prev : 0));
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
      loadedSectionsRef.current[section] = true;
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
  }, [section, showToast]);

  useEffect(() => {
    if (section === 'search') {
      const paramQ = searchParams.get('q') || '';
      setSearchQuery((prev) => (prev === paramQ ? prev : paramQ));
    }
  }, [section, searchParams]);

  const handleSearchQueryChange = (nextVal) => {
    setSearchQuery(nextVal);
    if (section === 'search') {
      if (nextVal.trim()) {
        setSearchParams({ q: nextVal }, { replace: true });
      } else {
        setSearchParams({}, { replace: true });
      }
    }
  };

  useEffect(() => {
    loadSectionData({ silent: Boolean(loadedSectionsRef.current[section]) });
  }, [loadSectionData, section, storePostsCount, storeStoriesCount]);

  useEffect(() => {
    if (section === 'home') {
      const blockedSet = new Set(blockedUsers.map((h) => h.toLowerCase()));
      const visiblePosts = storePosts.filter(
        (p) =>
          !hiddenPostIds[p.id] &&
          !blockedSet.has((p.handle || '').toLowerCase())
      );
      if (feedTab === 'following') {
        setPosts(
          visiblePosts.filter((p) => Boolean(followedAuthors[p.authorName]) || p.isUserCreated)
        );
      } else if (feedTab === 'buzz') {
        setPosts(visiblePosts.filter((p) => p.isTrendingBuzz));
      } else {
        setPosts(visiblePosts);
      }
    }
  }, [section, feedTab, followedAuthors, storePosts, hiddenPostIds, blockedUsers]);

  useEffect(() => {
    return () => {
      if (heartTimerRef.current) clearTimeout(heartTimerRef.current);
    };
  }, []);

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

  const handleSwitchFeedTab = (nextTabId) => {
    if (nextTabId === feedTab) return;
    // Save current tab's scroll position before switching
    tabScrollPosRef.current[feedTab] = window.scrollY;

    const currentIdx = FEED_TABS.findIndex((t) => t.id === feedTab);
    const nextIdx = FEED_TABS.findIndex((t) => t.id === nextTabId);
    setTabTransitionDir(nextIdx >= currentIdx ? 'right' : 'left');
    setFeedTab(nextTabId);

    // Restore previous scroll position for the target tab without flicker
    const savedY = tabScrollPosRef.current[nextTabId] ?? 0;
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedY, behavior: 'instant' });
    });
  };

  const openComposer = (mode = 'post') => {
    setComposerMode(mode);
    setComposerOpen(true);
  };

  const triggerHeartBurst = (postId, source = 'doubletap') => {
    if (heartTimerRef.current) clearTimeout(heartTimerRef.current);
    setHeartBurst({ postId, source, key: Date.now() });
    heartTimerRef.current = setTimeout(() => {
      setHeartBurst(null);
    }, 1150);
  };

  const handleLikePost = async (postId) => {
    if (guardGuestWrite()) return;
    try {
      const isLiked = await postService.toggleLike(postId);
      if (isLiked) {
        triggerHeartBurst(postId, 'button');
      }
    } catch {
      showToast('Could not update like', 'error');
    }
  };

  const handleDoubleTapLike = async (postId) => {
    if (guardGuestWrite()) return;
    triggerHeartBurst(postId, 'doubletap');
    try {
      await postService.likePostOnce(postId);
    } catch {
      showToast('Could not update like', 'error');
    }
  };

  const handleMediaTouchEnd = (postId) => {
    const now = Date.now();
    const prev = lastTapRef.current;
    if (prev.postId === postId && now - prev.time < 300) {
      lastTapRef.current = { postId: null, time: 0 };
      handleDoubleTapLike(postId);
    } else {
      lastTapRef.current = { postId, time: now };
    }
  };

  const handleBuzzPost = async (postId) => {
    if (guardGuestWrite()) return;
    try {
      const isBuzzed = await postService.toggleBuzz(postId);
      showToast(isBuzzed ? 'Buzzed this Hub ⚡' : 'Removed Buzz', 'success');
    } catch {
      showToast('Could not update Buzz', 'error');
    }
  };

  const handleSavePost = async (postId) => {
    if (guardGuestWrite()) return;
    try {
      await postService.toggleBookmark(postId);
    } catch {
      showToast('Could not update bookmark', 'error');
    }
  };

  const handleLikeClip = async (clipId) => {
    if (guardGuestWrite()) return;
    const wasLiked = Boolean(likedClips[clipId]);
    if (!wasLiked) {
      triggerHeartBurst(clipId, 'button');
    }
    try {
      await hubclipService.toggleLike(clipId);
    } catch {
      showToast('Could not update like', 'error');
    }
  };

  const handleDoubleTapLikeClip = async (clipId) => {
    if (guardGuestWrite()) return;
    triggerHeartBurst(clipId, 'doubletap');
    try {
      await hubclipService.likeOnce(clipId);
    } catch {
      showToast('Could not update like', 'error');
    }
  };

  const handleSaveClip = async (clipId) => {
    if (guardGuestWrite()) return;
    try {
      await hubclipService.toggleSave(clipId);
    } catch {
      showToast('Could not update bookmark', 'error');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (guardGuestWrite()) return;
    if (!commentsPostId && !commentsClipId) return;
    const text = commentDraft.trim();
    if (!text) return;

    const newComment = {
      id: `pc_${Date.now()}`,
      authorId: currentUser?.id,
      isCurrentUser: true,
      authorName: currentUser?.name || 'You',
      authorHandle: currentUser?.handle || '@you',
      authorAvatar: currentUser?.avatarUrl || '',
      text,
      timeAgo: 'Just now',
      likes: 0,
    };
    setCommentDraft('');
    try {
      if (commentsClipId) {
        await hubclipService.addComment(commentsClipId, newComment);
      } else {
        await postService.addComment(commentsPostId, newComment);
      }
    } catch {
      showToast('Could not hubb comment', 'error');
    }
  };

  const handleConfirmShare = async (post, method = 'copy') => {
    if (!post) return;
    const shareUrl = `${window.location.origin}/?post=${post.id}`;
    try {
      if (method === 'native' && typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${post.authorName} on HiHubble`,
          text: post.caption || 'Check out this Hub on HiHubble!',
          url: shareUrl,
        });
      } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      await postService.sharePost(post.id);
      setSharePostId(null);
      showToast(
        method === 'dm'
          ? 'Link copied — paste in DMs to share!'
          : 'Hubb link shared!',
        'success'
      );
    } catch (err) {
      if (err?.name !== 'AbortError') {
        await postService.sharePost(post.id);
        setSharePostId(null);
        showToast('Hubb shared!', 'success');
      }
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

  const liveClips = storeHubClips.length > 0 ? storeHubClips : clips;
  const activeClip = liveClips[activeClipIndex] || null;
  const activeChat = chats.find((c) => c.id === activeChatId) || null;
  const savedPostsList = posts.filter((p) => Boolean(savedPostIds[p.id]));
  const userCreatedHubs = posts.filter((p) => p.isUserCreated);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredSearchAccounts = Object.values(userDirectory).filter((u) => {
    if (!u?.id || !u?.name) return false;
    if (!normalizedSearch) return true;
    const cleanQ = normalizedSearch.replace(/^@/, '');
    return (
      u.name.toLowerCase().includes(normalizedSearch) ||
      (u.handle || '').toLowerCase().includes(normalizedSearch) ||
      (u.handle || '').replace(/^@/, '').toLowerCase().includes(cleanQ) ||
      (u.id || '').toLowerCase().includes(normalizedSearch)
    );
  });

  const filteredSearchPosts = normalizedSearch
    ? posts.filter(
        (p) =>
          (p.caption || '').toLowerCase().includes(normalizedSearch) ||
          (p.authorName || '').toLowerCase().includes(normalizedSearch) ||
          (p.handle || '').toLowerCase().includes(normalizedSearch) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(normalizedSearch))
      )
    : posts;

  const resolveAuthorProfileId = (authorName, handle, postObj = null) => {
    if (postObj?.authorId) return postObj.authorId;
    if (postObj?.isUserCreated && currentUser?.id) return currentUser.id;
    const byName = userDirectory[authorName];
    if (byName?.id) return byName.id;
    const cleanHandle = (handle || '').replace(/^@/, '').toLowerCase();
    if (cleanHandle) {
      const byHandle = Object.values(userDirectory).find(
        (u) => (u?.handle || '').replace(/^@/, '').toLowerCase() === cleanHandle
      );
      if (byHandle?.id) return byHandle.id;
    }
    return authorName;
  };

  return (
    <div className="space-y-4">
      {/* Stories Bar on Home (with + Story & Music Stickers) */}
      {section === 'home' && !loading && !loadError && (
        <StoriesBar
          storyGroups={storyGroups}
          onAddStory={() => navigate('/share-hubbs')}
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
                  onClick={() => handleSwitchFeedTab(tab.id)}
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
        <div
          key={`home-tab-${feedTab}`}
          className={
            tabTransitionDir === 'right'
              ? 'animate-tab-slide-right'
              : 'animate-tab-slide-left'
          }
        >
          {feedTab === 'buzz' ? (
            <BuzzFeedView
              posts={posts}
              likedPosts={likedPosts}
              buzzedPosts={buzzedPosts}
              savedPostIds={savedPostIds}
              onLikePost={handleLikePost}
              onBuzzPost={handleBuzzPost}
              onSavePost={handleSavePost}
              onOpenComments={(postId) => setCommentsPostId(postId)}
              onOpenShare={(postId) => setSharePostId(postId)}
              onOpenMenu={(postId) => setMenuPostId(postId)}
              onCreateBuzzPost={() => {
                if (guardGuestWrite()) return;
                setComposerMode('post');
                setComposerBuzzMode(true);
                setComposerOpen(true);
              }}
            />
          ) : posts.length === 0 ? (
            <EmptyState
              icon={<Camera className="h-7 w-7" />}
              title={
                feedTab === 'following' ? 'No Hubs yet.' : meta.emptyTitle
              }
              description={
                feedTab === 'following'
                  ? 'Connect with friends and creators to see their cosmic updates here!'
                  : meta.emptyDescription
              }
              actionLabel={feedTab === 'following' ? '+ Discover Hubs' : meta.emptyCta}
              onAction={() => {
                if (feedTab === 'following') {
                  handleSwitchFeedTab('for-you');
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
              const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
              const authorProfileId = resolveAuthorProfileId(liveAuthor.name, liveAuthor.handle, post);
              const handleOpenAuthorProfile = (e) => {
                e.stopPropagation();
                navigate(`/profile/${encodeURIComponent(authorProfileId)}`);
              };
              return (
                <article key={post.id} className="hubble-card overflow-hidden p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleOpenAuthorProfile}
                      aria-label={`View ${liveAuthor.name}'s profile`}
                      className="focus-ring shrink-0 rounded-2xl transition-transform hover:scale-[1.03]"
                    >
                      <Avatar
                        src={liveAuthor.avatar}
                        name={liveAuthor.name}
                        size="md"
                        shape="rounded-square"
                        ring
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={handleOpenAuthorProfile}
                        className="focus-ring block max-w-full truncate rounded text-left text-sm font-bold text-hubble-textPrimary hover:text-hubble-primary hover:underline dark:text-white dark:hover:text-cosmic-accent"
                      >
                        {liveAuthor.name}
                      </button>
                      <div className="flex items-center gap-1 truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        <button
                          type="button"
                          onClick={handleOpenAuthorProfile}
                          className="focus-ring truncate rounded hover:text-hubble-primary hover:underline dark:hover:text-cosmic-accent"
                        >
                          {liveAuthor.handle}
                        </button>
                        <span className="shrink-0">· {post.timeAgo}</span>
                      </div>
                    </div>
                    {post.isTrendingBuzz && <Badge variant="pink">Trending Buzz</Badge>}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuPostId(post.id);
                      }}
                      aria-label="Hubb options"
                      className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
                    >
                      <MoreVertical className="h-4 w-4" aria-hidden="true" />
                    </button>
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
                    <div
                      onDoubleClick={() => handleDoubleTapLike(post.id)}
                      onTouchEnd={() => handleMediaTouchEnd(post.id)}
                      className="relative overflow-hidden rounded-2xl border border-hubble-purpleBorder/70 bg-cosmic-bg select-none dark:border-cosmic-border"
                    >
                      <video
                        ref={(el) => {
                          if (el) {
                            homeVideoRefs.current[post.id] = el;
                          } else {
                            delete homeVideoRefs.current[post.id];
                          }
                        }}
                        src={post.videoUrl}
                        poster={post.mediaUri}
                        autoPlay
                        loop
                        playsInline
                        muted={homeVideoMuted}
                        disablePictureInPicture
                        controlsList="nodownload noplaybackrate nofullscreen noremoteplayback"
                        onClick={(e) => {
                          e.stopPropagation();
                          openFullscreenHomeVideo(post);
                        }}
                        className="max-h-96 w-full cursor-pointer object-cover"
                      />

                      {/* Fixed Top-Right Mute / Unmute Button */}
                      <button
                        type="button"
                        aria-label={homeVideoMuted ? 'Unmute video' : 'Mute video'}
                        onClick={(e) => {
                          e.stopPropagation();
                          setHomeVideoMuted((m) => !m);
                        }}
                        onDoubleClick={(e) => e.stopPropagation()}
                        onTouchEnd={(e) => e.stopPropagation()}
                        className="focus-ring absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition hover:bg-black/75"
                      >
                        {homeVideoMuted ? (
                          <VolumeX className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      {/* Double-Tap Love Hearts Animation */}
                      {heartBurst?.postId === post.id && heartBurst.source === 'doubletap' && (
                        <div
                          key={heartBurst.key}
                          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
                        >
                          <div className="relative flex h-20 w-20 items-center justify-center">
                            <Heart className="animate-doubletap-heart h-20 w-20 fill-[#EF4444] text-[#EF4444] drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)]" />
                            <FloatingLoveHearts large />
                          </div>
                        </div>
                      )}

                      {/* Vertical Right-Side Engagement Actions */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => e.stopPropagation()}
                        className="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center gap-3.5"
                      >
                        <button
                          type="button"
                          aria-label={isLiked ? 'Unlike hubb' : 'Like hubb'}
                          onClick={() => handleLikePost(post.id)}
                          className="focus-ring relative flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                        >
                          {heartBurst?.postId === post.id && (
                            <FloatingLoveHearts key={`btn-${heartBurst.key}`} />
                          )}
                          <Heart
                            className={
                              isLiked
                                ? `h-6 w-6 fill-[#EF4444] text-[#EF4444] ${
                                    heartBurst?.postId === post.id ? 'animate-heart-pop' : ''
                                  }`
                                : 'h-6 w-6 text-white'
                            }
                            strokeWidth={2}
                          />
                          <span className="text-[11px] font-bold leading-none text-white">
                            {formatCompactCount(post.likesCount || 0)}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-label="Open comments"
                          onClick={() => setCommentsPostId(post.id)}
                          className="focus-ring flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                        >
                          <MessageCircle className="h-6 w-6 text-white" strokeWidth={2} />
                          <span className="text-[11px] font-bold leading-none text-white">
                            {getExactCommentCount(post)}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-label="Share hubb"
                          onClick={() => setSharePostId(post.id)}
                          className="focus-ring flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                        >
                          <Send className="h-6 w-6 text-white" strokeWidth={2} />
                          <span className="text-[11px] font-bold leading-none text-white">
                            {formatCompactCount(post.sharesCount || 0)}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-label={isSaved ? 'Remove bookmark' : 'Bookmark hubb'}
                          onClick={() => handleSavePost(post.id)}
                          className="focus-ring flex flex-col items-center rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                        >
                          <Bookmark
                            className={
                              isSaved
                                ? 'h-6 w-6 fill-white text-white'
                                : 'h-6 w-6 text-white'
                            }
                            strokeWidth={2}
                          />
                        </button>
                      </div>
                    </div>
                  ) : post.mediaUri ? (
                    <div
                      onDoubleClick={() => handleDoubleTapLike(post.id)}
                      onTouchEnd={() => handleMediaTouchEnd(post.id)}
                      className="relative overflow-hidden rounded-2xl border border-hubble-purpleBorder/70 select-none dark:border-cosmic-border"
                    >
                      <img
                        src={post.mediaUri}
                        alt={post.caption}
                        loading="lazy"
                        className="max-h-80 w-full object-cover"
                      />

                      {/* Double-Tap Love Hearts Animation */}
                      {heartBurst?.postId === post.id && heartBurst.source === 'doubletap' && (
                        <div
                          key={heartBurst.key}
                          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
                        >
                          <div className="relative flex h-20 w-20 items-center justify-center">
                            <Heart className="animate-doubletap-heart h-20 w-20 fill-[#EF4444] text-[#EF4444] drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)]" />
                            <FloatingLoveHearts large />
                          </div>
                        </div>
                      )}

                      {/* Vertical Right-Side Engagement Actions */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => e.stopPropagation()}
                        className="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center gap-3.5"
                      >
                        <button
                          type="button"
                          aria-label={isLiked ? 'Unlike hubb' : 'Like hubb'}
                          onClick={() => handleLikePost(post.id)}
                          className="focus-ring relative flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                        >
                          {heartBurst?.postId === post.id && (
                            <FloatingLoveHearts key={`btn-${heartBurst.key}`} />
                          )}
                          <Heart
                            className={
                              isLiked
                                ? `h-6 w-6 fill-[#EF4444] text-[#EF4444] ${
                                    heartBurst?.postId === post.id ? 'animate-heart-pop' : ''
                                  }`
                                : 'h-6 w-6 text-white'
                            }
                            strokeWidth={2}
                          />
                          <span className="text-[11px] font-bold leading-none text-white">
                            {formatCompactCount(post.likesCount || 0)}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-label="Open comments"
                          onClick={() => setCommentsPostId(post.id)}
                          className="focus-ring flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                        >
                          <MessageCircle className="h-6 w-6 text-white" strokeWidth={2} />
                          <span className="text-[11px] font-bold leading-none text-white">
                            {getExactCommentCount(post)}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-label="Share hubb"
                          onClick={() => setSharePostId(post.id)}
                          className="focus-ring flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                        >
                          <Send className="h-6 w-6 text-white" strokeWidth={2} />
                          <span className="text-[11px] font-bold leading-none text-white">
                            {formatCompactCount(post.sharesCount || 0)}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-label={isSaved ? 'Remove bookmark' : 'Bookmark hubb'}
                          onClick={() => handleSavePost(post.id)}
                          className="focus-ring flex flex-col items-center rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                        >
                          <Bookmark
                            className={
                              isSaved
                                ? 'h-6 w-6 fill-white text-white'
                                : 'h-6 w-6 text-white'
                            }
                            strokeWidth={2}
                          />
                        </button>
                      </div>
                    </div>
                  ) : (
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
                          {formatCompactCount(post.likesCount || 0)}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                          onClick={() => setCommentsPostId(post.id)}
                        >
                          {getExactCommentCount(post)}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          leftIcon={<Send className="h-3.5 w-3.5" />}
                          onClick={() => setSharePostId(post.id)}
                        >
                          {formatCompactCount(post.sharesCount || 0)}
                        </Button>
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
                      />
                    </div>
                  )}
                </article>
              );
            })}
            </div>
          )}
        </div>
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
                <Avatar
                  src={activeClip.avatar}
                  name={activeClip.author}
                  size="sm"
                  shape="rounded-square"
                  ring
                />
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
                  loading={Boolean(pendingFollow[activeClip.author])}
                  onClick={async () => {
                    if (guardGuestWrite()) return;
                    if (pendingFollow[activeClip.author]) return;
                    setPendingFollow((prev) => ({ ...prev, [activeClip.author]: true }));
                    try {
                      await postService.toggleFollow(activeClip.author, {
                        handle: activeClip.handle,
                        avatar: activeClip.avatar,
                        isVerified: activeClip.isVerified,
                      });
                    } finally {
                      setPendingFollow((prev) => ({ ...prev, [activeClip.author]: false }));
                    }
                  }}
                >
                  {followedAuthors[activeClip.author] ? 'Hubbers' : 'Hub'}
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

            <div
              onDoubleClick={() => handleDoubleTapLikeClip(activeClip.id)}
              className="relative overflow-hidden rounded-2xl bg-cosmic-bg select-none"
            >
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

              {/* Double-Tap Love Hearts Animation */}
              {heartBurst?.postId === activeClip.id && heartBurst.source === 'doubletap' && (
                <div
                  key={heartBurst.key}
                  className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
                >
                  <div className="relative flex h-20 w-20 items-center justify-center">
                    <Heart className="animate-doubletap-heart h-20 w-20 fill-[#EF4444] text-[#EF4444] drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)]" />
                    <FloatingLoveHearts large />
                  </div>
                </div>
              )}

              {/* Vertical Right-Side Engagement Actions (Like, Comment, Share, Save) */}
              {(() => {
                const isClipLiked = Boolean(likedClips[activeClip.id]);
                const isClipSaved = Boolean(savedClipIds[activeClip.id]);
                return (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => e.stopPropagation()}
                    className="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center gap-3.5"
                  >
                    <button
                      type="button"
                      aria-label={isClipLiked ? 'Unlike HubClip' : 'Like HubClip'}
                      onClick={() => handleLikeClip(activeClip.id)}
                      className="focus-ring relative flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                    >
                      {heartBurst?.postId === activeClip.id && (
                        <FloatingLoveHearts key={`clip-btn-${heartBurst.key}`} />
                      )}
                      <Heart
                        className={
                          isClipLiked
                            ? `h-6 w-6 fill-[#EF4444] text-[#EF4444] ${
                                heartBurst?.postId === activeClip.id ? 'animate-heart-pop' : ''
                              }`
                            : 'h-6 w-6 text-white'
                        }
                        strokeWidth={2}
                      />
                      <span className="text-[11px] font-bold leading-none text-white">
                        {formatCompactCount(activeClip.likesCount || 0)}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-label="Open HubClip comments"
                      onClick={() => {
                        setCommentsPostId(null);
                        setCommentsClipId(activeClip.id);
                      }}
                      className="focus-ring flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                    >
                      <MessageCircle className="h-6 w-6 text-white" strokeWidth={2} />
                      <span className="text-[11px] font-bold leading-none text-white">
                        {getExactCommentCount(activeClip)}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-label="Share HubClip"
                      onClick={() => {
                        setSharePostId(null);
                        setShareClipId(activeClip.id);
                      }}
                      className="focus-ring flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                    >
                      <Send className="h-6 w-6 text-white" strokeWidth={2} />
                      <span className="text-[11px] font-bold leading-none text-white">
                        {formatCompactCount(activeClip.sharesCount || 0)}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-label={isClipSaved ? 'Remove bookmark' : 'Save HubClip'}
                      onClick={() => handleSaveClip(activeClip.id)}
                      className="focus-ring flex flex-col items-center rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-transform active:scale-90"
                    >
                      <Bookmark
                        className={
                          isClipSaved
                            ? 'h-6 w-6 fill-white text-white'
                            : 'h-6 w-6 text-white'
                        }
                        strokeWidth={2}
                      />
                    </button>
                  </div>
                );
              })()}
            </div>

            <p className="text-sm text-hubble-textBody dark:text-cosmic-muted">
              {activeClip.caption}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hubble-purpleBorder/70 pt-3 dark:border-cosmic-border">
              <div className="flex items-center gap-2 text-xs font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                <Badge variant="purple">
                  Clip {activeClipIndex + 1} / {liveClips.length}
                </Badge>
                <span>{formatCompactCount(activeClip.likesCount || 0)} Likes</span>
                <span>{getExactCommentCount(activeClip)} Comments</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setActiveClipIndex((i) => (i - 1 + liveClips.length) % liveClips.length)
                  }
                >
                  Previous Clip
                </Button>
                <Button
                  size="sm"
                  onClick={() => setActiveClipIndex((i) => (i + 1) % liveClips.length)}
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
              {notifications.map((item) => {
                const openProfile = (e) => {
                  e.stopPropagation();
                  navigate(
                    getUserProfilePath(
                      {
                        id: item.senderId || item.userId,
                        name: item.displayName || item.username,
                        handle: item.username,
                      },
                      userDirectory,
                      currentUser
                    )
                  );
                };
                return (
                  <li key={item.id} className="flex items-center gap-3 py-3">
                    <button
                      type="button"
                      onClick={openProfile}
                      aria-label={`View ${item.displayName || item.username}'s profile`}
                      className="focus-ring shrink-0 rounded-xl"
                    >
                      <Avatar
                        src={item.avatar}
                        name={item.displayName}
                        size="sm"
                        shape="rounded-square"
                        ring={item.isUnread}
                      />
                    </button>
                    <div className="min-w-0 flex-1 text-sm">
                      <button
                        type="button"
                        onClick={openProfile}
                        className="focus-ring rounded font-bold text-hubble-textPrimary hover:text-hubble-primary hover:underline dark:text-white dark:hover:text-cosmic-accent"
                      >
                        {item.username}
                      </button>{' '}
                      <span className="text-hubble-textBody dark:text-cosmic-muted">
                        {item.actionText}
                      </span>
                      <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {item.timeAgo}
                      </p>
                    </div>
                    {item.isUnread && <Badge variant="pink">New</Badge>}
                  </li>
                );
              })}
            </ul>
          </section>
        )
      ) : section === 'search' ? (
        <div className="space-y-4">
          <div className="hubble-card p-4">
            <Input
              value={searchQuery}
              onChange={(e) => handleSearchQueryChange(e.target.value)}
              placeholder="Search creators, usernames, user IDs, #tags, or Hubs..."
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search HiHubble"
            />
          </div>
          {filteredSearchAccounts.length === 0 && filteredSearchPosts.length === 0 ? (
            <EmptyState
              icon={<Search className="h-7 w-7" />}
              title={meta.emptyTitle}
              description={meta.emptyDescription}
              actionLabel="Clear Search"
              onAction={() => handleSearchQueryChange('')}
            />
          ) : (
            <div className="space-y-4">
              {/* Matching Accounts (clickable -> /profile/:userId) */}
              {filteredSearchAccounts.length > 0 && (
                <section aria-label="Matching accounts" className="hubble-card p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-hubble-textPrimary dark:text-white">
                      Accounts ({filteredSearchAccounts.length})
                    </h2>
                  </div>
                  <ul className="divide-y divide-hubble-purpleBorder/60 dark:divide-cosmic-border">
                    {filteredSearchAccounts.map((account) => (
                      <li key={account.id}>
                        <button
                          type="button"
                          onClick={() => navigate(`/profile/${encodeURIComponent(account.id)}`)}
                          className="focus-ring group flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-hubble-purpleBg/70 dark:hover:bg-cosmic-elevated/70"
                        >
                          <Avatar
                            src={account.avatar}
                            name={account.name}
                            size="sm"
                            shape="rounded-square"
                            ring
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary dark:text-white dark:group-hover:text-cosmic-accent">
                                {account.name}
                              </span>
                              {account.isVerified && (
                                <CheckCircle2
                                  className="h-3.5 w-3.5 shrink-0 text-hubble-brandDeep dark:text-cosmic-accent"
                                  aria-label="Verified"
                                />
                              )}
                            </div>
                            <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                              {account.handle} · ID: {account.id} ·{' '}
                              {getDynamicHubberCount(account.name, {
                                currentUser,
                                followedAuthors,
                                hubbedByUsers,
                              })}{' '}
                              Hubbers
                            </p>
                          </div>
                          <ChevronRight
                            className="h-4 w-4 shrink-0 text-hubble-textMuted transition-transform group-hover:translate-x-0.5 group-hover:text-hubble-primary dark:text-cosmic-muted dark:group-hover:text-cosmic-accent"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Matching Posts */}
              {filteredSearchPosts.length > 0 && (
                <div className="space-y-3">
                  {filteredSearchPosts.map((post) => {
                    const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
                    const authorProfileId = resolveAuthorProfileId(liveAuthor.name, liveAuthor.handle, post);
                    return (
                      <article key={post.id} className="hubble-card p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/profile/${encodeURIComponent(authorProfileId)}`)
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
                              <p className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary dark:text-white dark:group-hover:text-cosmic-accent">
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
                              setMenuPostId(post.id);
                            }}
                            aria-label="Hubb options"
                            className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
                          >
                            <MoreVertical className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        {post.music && (
                          <MusicBadge variant="post" contextId={`search-${post.id}`} music={post.music} />
                        )}
                        <p className="text-sm text-hubble-textBody dark:text-cosmic-muted">
                          {post.caption}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      ) : section === 'profile' ? (
        <div className="space-y-4">
          <section className="hubble-card overflow-hidden">
            <div className="h-28 bg-hubble-brand-gradient" />
            <div className="px-5 pb-5">
              <div className="-mt-10 flex items-end justify-between">
                <Avatar
                  src={currentUser.avatarUrl}
                  name={currentUser.name}
                  size="xl"
                  shape="rounded-square"
                  ring
                />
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
                    {hubbedByUsers.length}
                  </p>
                  <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">Hubbing</p>
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
                    {Object.values(followedAuthors).filter(Boolean).length}
                  </p>
                  <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">Hubbers</p>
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
                description="Capture a moment or hubb an update to share with your hubbers!"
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
              description="Tag your friends and teammates in hubbs to highlight them here!"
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

      {/* Story Viewer Modal (with interactive Music Sticker & auto next-user playback) */}
      <StoryViewerModal
        group={activeStoryGroup}
        groups={storyGroups}
        onSelectGroup={(nextGroup) => setActiveStoryGroup(nextGroup)}
        onClose={() => setActiveStoryGroup(null)}
      />

      {/* Local Post/Story Composer trigger for Home, Buzz & Profile buttons */}
      <CreateHubModal
        open={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setComposerBuzzMode(false);
        }}
        initialMode={composerMode}
        isBuzzPost={composerBuzzMode}
      />

      {/* Post & HubClip Comments Modal */}
      {(() => {
        const activeCommentsPost = storePosts.find((p) => p.id === commentsPostId) || null;
        const activeCommentsClip = liveClips.find((c) => c.id === commentsClipId) || null;
        const activeTarget = activeCommentsClip
          ? {
              authorName: activeCommentsClip.author,
              handle: activeCommentsClip.handle,
              commentsCount: activeCommentsClip.commentsCount || 0,
              comments: activeCommentsClip.comments || [],
            }
          : activeCommentsPost;
        return (
          <AdaptiveModal
            open={Boolean(activeTarget)}
            onClose={() => {
              setCommentsPostId(null);
              setCommentsClipId(null);
              setCommentDraft('');
            }}
            title={`Comments (${getExactCommentCount(activeTarget)})`}
            subtitle={
              activeTarget
                ? (() => {
                    const targetAuthor = resolveLiveAuthor(activeTarget, currentUser, userDirectory);
                    return `${targetAuthor.name} · ${targetAuthor.handle}`;
                  })()
                : ''
            }
          >
            <div className="space-y-4">
              <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                {!activeTarget?.comments?.length ? (
                  <p className="py-6 text-center text-xs text-hubble-textMuted dark:text-cosmic-muted">
                    No comments yet. Be the first to share your thoughts!
                  </p>
                ) : (
                  activeTarget.comments.map((c) => {
                    const liveCommenter = resolveLiveAuthor(c, currentUser, userDirectory);
                    const cName = liveCommenter.name;
                    const cAvatar = liveCommenter.avatar;
                    const openCommenter = () => {
                      const path = getUserProfilePath(
                        { id: liveCommenter.id, name: cName, handle: liveCommenter.handle },
                        userDirectory,
                        currentUser
                      );
                      setCommentsPostId(null);
                      setCommentsClipId(null);
                      setCommentDraft('');
                      navigate(path);
                    };
                    return (
                      <div key={c.id} className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={openCommenter}
                          aria-label={`View ${cName}'s profile`}
                          className="focus-ring shrink-0 rounded-lg"
                        >
                          <Avatar
                            src={cAvatar}
                            name={cName}
                            size="xs"
                            shape="rounded-square"
                          />
                        </button>
                        <div className="min-w-0 flex-1 rounded-2xl bg-hubble-purpleBg/70 px-3 py-2 dark:bg-cosmic-elevated">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={openCommenter}
                              className="focus-ring truncate rounded text-xs font-bold text-hubble-textPrimary hover:text-hubble-primary hover:underline dark:text-white dark:hover:text-cosmic-accent"
                            >
                              {cName}
                            </button>
                            <span className="shrink-0 text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                              {c.timeAgo}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-hubble-textBody dark:text-cosmic-muted">
                            {c.text}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleAddComment} className="flex items-center gap-2 pt-1">
                <Input
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Write a comment..."
                  aria-label="Write a comment"
                />
                <Button type="submit" size="sm" leftIcon={<Send className="h-3.5 w-3.5" />}>
                  Hubb
                </Button>
              </form>
            </div>
          </AdaptiveModal>
        );
      })()}

      {/* Share Hub Bottom-Sheet Modal (Posts & HubClips) */}
      {(() => {
        const shareClip = liveClips.find((c) => c.id === shareClipId) || null;
        const shareTarget = shareClip
          ? {
              id: shareClip.id,
              isHubClip: true,
              authorName: shareClip.author,
              handle: shareClip.handle,
              authorAvatar: shareClip.avatar,
              caption: shareClip.caption,
              mediaUri: shareClip.posterUri,
            }
          : storePosts.find((p) => p.id === sharePostId) || null;
        return (
          <ShareHubModal
            post={shareTarget}
            onClose={() => {
              setSharePostId(null);
              setShareClipId(null);
            }}
          />
        );
      })()}
      {/* Three-Dots Post Options Popup Menu */}
      <PostOptionsMenuModal
        post={storePosts.find((p) => p.id === menuPostId) || null}
        onClose={() => setMenuPostId(null)}
      />

      {/* Full-Screen Home Page Video Viewer (No 3-dot menu, no zoom-out icon, fixed top-right mute) */}
      {fullscreenVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen video viewer"
          onClick={closeFullscreenHomeVideo}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black"
        >
          {/* Exit Full-Screen Button (Top-Left) */}
          <button
            type="button"
            aria-label="Exit full screen"
            onClick={(e) => {
              e.stopPropagation();
              closeFullscreenHomeVideo();
            }}
            className="focus-ring fixed left-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Fixed Top-Right Mute / Unmute Button */}
          <button
            type="button"
            aria-label={homeVideoMuted ? 'Unmute video' : 'Mute video'}
            onClick={(e) => {
              e.stopPropagation();
              setHomeVideoMuted((m) => !m);
            }}
            className="focus-ring fixed right-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80"
          >
            {homeVideoMuted ? (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          {fullscreenVideoError ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mx-4 max-w-sm rounded-2xl border border-white/15 bg-white/10 p-6 text-center text-white backdrop-blur-md"
            >
              <p className="text-sm font-semibold">Unable to play this video right now.</p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setFullscreenVideoError(false)}
                >
                  Retry
                </Button>
                <Button size="sm" onClick={closeFullscreenHomeVideo}>
                  Close
                </Button>
              </div>
            </div>
          ) : (
            <video
              ref={fullscreenVideoRef}
              key={fullscreenVideo.postId}
              src={fullscreenVideo.videoUrl}
              poster={fullscreenVideo.poster || undefined}
              autoPlay
              loop
              playsInline
              muted={homeVideoMuted}
              disablePictureInPicture
              controlsList="nodownload noplaybackrate nofullscreen noremoteplayback"
              onClick={(e) => e.stopPropagation()}
              onLoadedMetadata={(e) => {
                const vid = e.currentTarget;
                if (
                  fullscreenVideo.startTime > 0 &&
                  Number.isFinite(vid.duration) &&
                  fullscreenVideo.startTime < vid.duration
                ) {
                  try {
                    vid.currentTime = fullscreenVideo.startTime;
                  } catch {
                    // Ignore seek errors
                  }
                }
                const p = vid.play();
                if (p && typeof p.catch === 'function') {
                  p.catch(() => {});
                }
              }}
              onError={() => setFullscreenVideoError(true)}
              className="h-full w-full object-contain"
            />
          )}
        </div>
      )}
    </div>
  );
}
