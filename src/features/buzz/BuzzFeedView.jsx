import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart2,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  Flame,
  Hash,
  Heart,
  ImagePlus,
  ListChecks,
  MessageCircle,
  MoreVertical,
  Plus,
  Quote,
  Repeat2,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import mascotImg from '@/assets/mascot.png';
import { MOCK_SUGGESTED_USERS } from '@/mocks';
import { postService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Avatar, Badge, Button, EmptyState } from '@/components/ui';
import { MusicBadge } from '@/features/music';
import { createLocalMediaUrl, formatCompactCount, getExactCommentCount } from '@/utils/format';
import { getUserProfilePath } from '@/utils/profileNav';
import { getDynamicHubberCount } from '@/utils/hubCounts';
import { resolveLiveAuthor } from '@/utils/authorProfile';

const GIF_PRESETS = [
  {
    id: 'gif_celebrate',
    label: 'Celebrate',
    url: 'https://media.giphy.com/media/26tOZ42Mg6pbTUPHW/giphy.gif',
  },
  {
    id: 'gif_mindblown',
    label: 'Mind Blown',
    url: 'https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif',
  },
  {
    id: 'gif_applause',
    label: 'Applause',
    url: 'https://media.giphy.com/media/l3q2XhfQ8oCkm1Ts4/giphy.gif',
  },
  {
    id: 'gif_rocket',
    label: 'Launch',
    url: 'https://media.giphy.com/media/3o7abB06u9bNzA8lu8/giphy.gif',
  },
];

const EMPTY_OBJECT = Object.freeze({});
const EMPTY_ARRAY = Object.freeze([]);
const MAX_POST_CHARS = 280;

function extractHashtags(text = '') {
  const matches = text.match(/#[A-Za-z0-9_]+/g) || [];
  return Array.from(new Set(matches));
}

function RichBuzzText({ text = '', tags = [], onClickHashtag, onClickMention }) {
  const existingText = (text || '').trim();
  const missingTags = (tags || []).filter(
    (t) => !existingText.toLowerCase().includes(t.toLowerCase())
  );
  const fullText =
    missingTags.length > 0 ? `${existingText} ${missingTags.join(' ')}`.trim() : existingText;

  const parts = fullText.split(/(https?:\/\/[^\s]+|#[A-Za-z0-9_]+|@[A-Za-z0-9_]+)/g);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="font-semibold text-hubble-primary underline decoration-hubble-primary/40 hover:decoration-hubble-primary dark:text-cosmic-accent"
        >
          {part}
        </a>
      );
    }
    if (part.startsWith('#')) {
      return (
        <button
          key={idx}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClickHashtag?.(part);
          }}
          className="font-semibold text-hubble-primary hover:underline dark:text-cosmic-accent"
        >
          {part}
        </button>
      );
    }
    if (part.startsWith('@')) {
      return (
        <button
          key={idx}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClickMention?.(part);
          }}
          className="font-semibold text-hubble-primary hover:underline dark:text-cosmic-accent"
        >
          {part}
        </button>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function BuzzFeedView({
  posts = [],
  likedPosts = {},
  buzzedPosts = {},
  savedPostIds = {},
  onLikePost,
  onBuzzPost,
  onSavePost,
  onOpenComments,
  onOpenShare,
  onOpenMenu,
}) {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const rawFollowedAuthors = useAppStore((s) => s.followedAuthors);
  const rawHubbedByUsers = useAppStore((s) => s.hubbedByUsers);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const rawPollVotes = useAppStore((s) => s.pollVotes);
  const votePostPoll = useAppStore((s) => s.votePostPoll);
  const followedAuthors = rawFollowedAuthors || EMPTY_OBJECT;
  const hubbedByUsers = rawHubbedByUsers || EMPTY_ARRAY;
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const pollVotes = rawPollVotes || EMPTY_OBJECT;
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const currentUserId = session?.userId || currentUser?.id || '';
  const relState = { currentUser, followedAuthors, hubbedByUsers };

  // Sub-feed navigation & search
  const [buzzTab, setBuzzTab] = useState('for-you'); // 'for-you' | 'following'
  const [searchQuery, setSearchQuery] = useState('');
  const [activeHashtag, setActiveHashtag] = useState('');

  // Inline "What's happening?" Composer state
  const [composerText, setComposerText] = useState('');
  const [threadItems, setThreadItems] = useState([]); // Array<string> for connected thread posts
  const [mediaUri, setMediaUri] = useState('');
  const [mediaIsVideo, setMediaIsVideo] = useState(false);
  const [gifUrl, setGifUrl] = useState('');
  const [gifPickerOpen, setGifPickerOpen] = useState(false);
  const [customGifInput, setCustomGifInput] = useState('');
  const [pollOpen, setPollOpen] = useState(false);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [publishing, setPublishing] = useState(false);
  const [composerError, setComposerError] = useState('');

  // Repost / Quote menu & modal state
  const [repostMenuPostId, setRepostMenuPostId] = useState(null);
  const [quotePost, setQuotePost] = useState(null);
  const [quoteText, setQuoteText] = useState('');
  const [publishingQuote, setPublishingQuote] = useState(false);

  // Threaded Replies modal state
  const [replyPostId, setReplyPostId] = useState(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyingTo, setReplyingTo] = useState(null); // { id, authorName, authorHandle } | null
  const [sendingReply, setSendingReply] = useState(false);

  const [pendingHub, setPendingHub] = useState({});
  const suggestedScrollRef = useRef(null);
  const mediaInputRef = useRef(null);
  const submittingRef = useRef(false);
  const quoteSubmittingRef = useRef(false);
  const replySubmittingRef = useRef(false);

  useEffect(() => {
    const el = suggestedScrollRef.current;
    if (!el) return;
    const handleWheel = (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) {
        el.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    if (!repostMenuPostId) return;
    const closeMenu = () => setRepostMenuPostId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, [repostMenuPostId]);

  const guardGuestWrite = (actionLabel = 'interact on Buzz') => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', `Sign in to ${actionLabel}.`);
      return true;
    }
    return false;
  };

  // Compute Trending Topics / Popular Hashtags from live Buzz posts
  const trendingHashtags = useMemo(() => {
    const counts = new Map();
    posts.forEach((p) => {
      const tagSet = new Set([
        ...(Array.isArray(p.tags) ? p.tags : []),
        ...extractHashtags(p.caption || ''),
      ]);
      tagSet.forEach((rawTag) => {
        const clean = rawTag.startsWith('#') ? rawTag : `#${rawTag}`;
        const key = clean.toLowerCase();
        const prev = counts.get(key);
        counts.set(key, {
          tag: prev?.tag || clean,
          count: (prev?.count || 0) + 1,
        });
      });
    });
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [posts]);

  // Filter posts for For You / Following + search + activeHashtag
  const filteredBuzzPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const tagLower = activeHashtag.trim().toLowerCase();

    return posts.filter((post) => {
      const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);

      if (buzzTab === 'following') {
        const isOwn = Boolean(
          post.isUserCreated ||
            (currentUser?.name &&
              liveAuthor.name.toLowerCase() === currentUser.name.toLowerCase())
        );
        if (!isOwn && !followedAuthors[liveAuthor.name]) return false;
      }

      if (tagLower) {
        const hasTag =
          (post.caption || '').toLowerCase().includes(tagLower) ||
          (Array.isArray(post.tags) &&
            post.tags.some((t) => t.toLowerCase() === tagLower));
        if (!hasTag) return false;
      }

      if (q) {
        const inCaption = (post.caption || '').toLowerCase().includes(q);
        const inAuthor =
          liveAuthor.name.toLowerCase().includes(q) ||
          liveAuthor.handle.toLowerCase().includes(q);
        const inTags =
          Array.isArray(post.tags) && post.tags.some((t) => t.toLowerCase().includes(q));
        const inThread =
          Array.isArray(post.threadItems) &&
          post.threadItems.some((item) => (item || '').toLowerCase().includes(q));
        if (!inCaption && !inAuthor && !inTags && !inThread) return false;
      }

      return true;
    });
  }, [posts, buzzTab, searchQuery, activeHashtag, followedAuthors, currentUser, userDirectory]);

  const handleScrollSuggested = (direction) => {
    const el = suggestedScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 260, behavior: 'smooth' });
  };

  const handleHubToggle = async (user) => {
    if (guardGuestWrite('Hub creators')) return;
    if (pendingHub[user.name]) return;
    setPendingHub((prev) => ({ ...prev, [user.name]: true }));
    try {
      await postService.toggleFollow(user.name, {
        id: user.id,
        handle: user.handle,
        avatar: user.avatar,
        isVerified: user.isVerified,
        roleBadge: 'Creator on Hi-Hubble',
      });
    } catch {
      showToast('Could not update Hub status', 'error');
    } finally {
      setPendingHub((prev) => ({ ...prev, [user.name]: false }));
    }
  };

  const handleMediaFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    setMediaUri(createLocalMediaUrl(file));
    setMediaIsVideo(isVideo);
    setGifUrl('');
    setComposerError('');
  };

  const handleAddThreadItem = () => {
    if (threadItems.length >= 4) return;
    setThreadItems((prev) => [...prev, '']);
  };

  const handlePublishBuzz = async (e) => {
    e.preventDefault();
    if (guardGuestWrite('publish Buzz posts')) return;
    if (submittingRef.current || publishing) return;

    const cleanText = composerText.trim();
    const validPollOptions = pollOpen
      ? pollOptions.map((o) => o.trim()).filter(Boolean)
      : [];
    const validThreadItems = threadItems.map((t) => t.trim()).filter(Boolean);

    if (!cleanText && !mediaUri && !gifUrl && validPollOptions.length < 2) {
      setComposerError('Write something, attach media/GIF, or add at least 2 poll options.');
      return;
    }
    if (pollOpen && validPollOptions.length < 2) {
      setComposerError('Please enter at least 2 poll options.');
      return;
    }

    submittingRef.current = true;
    setPublishing(true);
    setComposerError('');

    try {
      const detectedTags = extractHashtags(
        [cleanText, ...validThreadItems].join(' ')
      );
      const newPost = {
        id: `buzz_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        authorId: currentUser?.id || currentUserId,
        authorName: currentUser?.name || 'You',
        handle: currentUser?.handle || '@you',
        authorAvatar: currentUser?.avatarUrl || '',
        timeAgo: 'Just now',
        caption: cleanText,
        mediaUri: !mediaIsVideo ? mediaUri || gifUrl || undefined : undefined,
        isVideo: Boolean(mediaUri && mediaIsVideo),
        videoUrl: mediaUri && mediaIsVideo ? mediaUri : undefined,
        isGif: Boolean(gifUrl && !mediaUri),
        poll:
          pollOpen && validPollOptions.length >= 2
            ? {
                options: validPollOptions.map((label, idx) => ({
                  id: `opt_${idx}`,
                  label,
                  votes: 0,
                })),
              }
            : undefined,
        threadItems: validThreadItems.length > 0 ? validThreadItems : undefined,
        allowDownload: true,
        allowComments: true,
        isTrendingBuzz: true,
        likesCount: 0,
        buzzesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        bookmarksCount: 0,
        tags: detectedTags.length > 0 ? detectedTags : ['#Buzz'],
        comments: [],
        isUserCreated: true,
      };

      await postService.createPost(newPost);

      setComposerText('');
      setThreadItems([]);
      setMediaUri('');
      setMediaIsVideo(false);
      setGifUrl('');
      setGifPickerOpen(false);
      setCustomGifInput('');
      setPollOpen(false);
      setPollOptions(['', '']);
      setComposerError('');
    } catch {
      setComposerError('Could not publish your Buzz post. Please try again.');
    } finally {
      submittingRef.current = false;
      setPublishing(false);
    }
  };

  const handlePublishQuote = async (e) => {
    e.preventDefault();
    if (!quotePost || guardGuestWrite('quote posts')) return;
    if (quoteSubmittingRef.current || publishingQuote) return;

    const cleanNote = quoteText.trim();
    if (!cleanNote) {
      showToast('Add a message to quote this post', 'error');
      return;
    }

    quoteSubmittingRef.current = true;
    setPublishingQuote(true);
    try {
      const quotedAuthor = resolveLiveAuthor(quotePost, currentUser, userDirectory);
      const detectedTags = extractHashtags(cleanNote);
      const quotedBuzz = {
        id: `buzz_quote_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        authorId: currentUser?.id || currentUserId,
        authorName: currentUser?.name || 'You',
        handle: currentUser?.handle || '@you',
        authorAvatar: currentUser?.avatarUrl || '',
        timeAgo: 'Just now',
        caption: cleanNote,
        quotedPost: {
          id: quotePost.id,
          authorId: quotedAuthor.id || quotePost.authorId || '',
          authorName: quotedAuthor.name,
          handle: quotedAuthor.handle,
          authorAvatar: quotedAuthor.avatar,
          caption: quotePost.caption || '',
          mediaUri: quotePost.mediaUri || '',
          timeAgo: quotePost.timeAgo || '',
        },
        allowDownload: true,
        allowComments: true,
        isTrendingBuzz: true,
        likesCount: 0,
        buzzesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        bookmarksCount: 0,
        tags: detectedTags.length > 0 ? detectedTags : ['#Buzz'],
        comments: [],
        isUserCreated: true,
      };
      await postService.createPost(quotedBuzz);
      if (!buzzedPosts[quotePost.id]) {
        onBuzzPost?.(quotePost.id);
      }
      setQuotePost(null);
      setQuoteText('');
    } catch {
      showToast('Could not publish quote post', 'error');
    } finally {
      quoteSubmittingRef.current = false;
      setPublishingQuote(false);
    }
  };

  const activeReplyPost = useMemo(
    () => (replyPostId ? posts.find((p) => p.id === replyPostId) || null : null),
    [replyPostId, posts]
  );

  const handleSendThreadedReply = async (e) => {
    e.preventDefault();
    if (!activeReplyPost || guardGuestWrite('reply to Buzz posts')) return;
    if (replySubmittingRef.current || sendingReply) return;

    const cleanText = replyDraft.trim();
    if (!cleanText) return;

    replySubmittingRef.current = true;
    setSendingReply(true);
    try {
      await postService.addComment(activeReplyPost.id, {
        id: `br_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        authorId: currentUser?.id || currentUserId,
        isCurrentUser: true,
        authorName: currentUser?.name || 'You',
        authorHandle: currentUser?.handle || '@you',
        authorAvatar: currentUser?.avatarUrl || '',
        parentCommentId: replyingTo?.id || null,
        replyToHandle: replyingTo?.authorHandle || null,
        text: cleanText,
        timeAgo: 'Just now',
        likes: 0,
      });
      setReplyDraft('');
      setReplyingTo(null);
    } catch {
      showToast('Could not post reply', 'error');
    } finally {
      replySubmittingRef.current = false;
      setSendingReply(false);
    }
  };

  const handleMentionClick = (mention) => {
    const path = getUserProfilePath({ handle: mention }, userDirectory, currentUser);
    navigate(path);
  };

  const renderBuzzPost = (post) => {
    const isLiked = Boolean(likedPosts[post.id]);
    const isBuzzed = Boolean(buzzedPosts[post.id]);
    const isSaved = Boolean(savedPostIds[post.id]);
    const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
    const authorPath = getUserProfilePath(
      {
        id: liveAuthor.id || post.authorId,
        name: liveAuthor.name,
        handle: liveAuthor.handle,
        isUserCreated: post.isUserCreated,
      },
      userDirectory,
      currentUser
    );
    const handleOpenAuthorProfile = (e) => {
      e.stopPropagation();
      navigate(authorPath);
    };

    const userPollChoice = currentUserId ? pollVotes[post.id]?.[currentUserId] : undefined;
    const totalPollVotes = post.poll?.options?.reduce(
      (sum, opt) => sum + (opt.votes || 0),
      0
    );

    const hasThread = Array.isArray(post.threadItems) && post.threadItems.length > 0;

    return (
      <article
        key={post.id}
        className="border-b border-hubble-purpleBorder/60 bg-white px-4 py-3.5 transition-colors hover:bg-hubble-purpleBg/20 dark:border-cosmic-border dark:bg-cosmic-surface/95 dark:hover:bg-cosmic-elevated/35"
      >
        <div className="flex items-start gap-3">
          {/* Avatar + Thread Connector Line */}
          <div className="flex shrink-0 flex-col items-center">
            <button
              type="button"
              onClick={handleOpenAuthorProfile}
              aria-label={`View ${liveAuthor.name}'s profile`}
              className="focus-ring rounded-2xl transition-transform hover:scale-[1.03]"
            >
              <Avatar
                src={liveAuthor.avatar}
                name={liveAuthor.name}
                size="md"
                shape="rounded-square"
                ring
              />
            </button>
            {hasThread && (
              <span
                aria-hidden="true"
                className="mt-1.5 w-0.5 flex-1 rounded-full bg-hubble-purpleBorder dark:bg-cosmic-border"
                style={{ minHeight: 28 }}
              />
            )}
          </div>

          <div className="min-w-0 flex-1">
            {/* Author Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-baseline gap-1.5">
                <button
                  type="button"
                  onClick={handleOpenAuthorProfile}
                  className="focus-ring truncate rounded text-sm font-bold text-hubble-textPrimary hover:text-hubble-primary hover:underline dark:text-white dark:hover:text-cosmic-accent"
                >
                  {liveAuthor.name}
                </button>
                <button
                  type="button"
                  onClick={handleOpenAuthorProfile}
                  className="focus-ring truncate rounded text-xs text-hubble-textMuted hover:text-hubble-primary hover:underline dark:text-cosmic-muted dark:hover:text-cosmic-accent"
                >
                  {liveAuthor.handle}
                </button>
                <span className="shrink-0 text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  · {post.timeAgo}
                </span>
                {hasThread && <Badge variant="purple">Thread</Badge>}
              </div>

              <button
                type="button"
                aria-label="Post options"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onOpenMenu) {
                    onOpenMenu(post.id);
                  } else {
                    onOpenShare?.(post.id);
                  }
                }}
                className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
              >
                <MoreVertical className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Buzz Text with Clickable Hashtags, Mentions & Links */}
            {post.caption && (
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
                <RichBuzzText
                  text={post.caption}
                  tags={post.tags}
                  onClickHashtag={(tag) => setActiveHashtag(tag)}
                  onClickMention={handleMentionClick}
                />
              </p>
            )}

            {/* Attached Music */}
            {post.music && (
              <div className="mt-2">
                <MusicBadge variant="post" contextId={`buzz-${post.id}`} music={post.music} />
              </div>
            )}

            {/* Attached Photo / GIF / Video */}
            {post.isVideo && (post.videoUrl || post.mediaUri) ? (
              <video
                src={post.videoUrl || post.mediaUri}
                poster={post.mediaUri && post.videoUrl ? post.mediaUri : undefined}
                controls
                playsInline
                preload="metadata"
                className="mt-2.5 max-h-80 w-full rounded-2xl bg-black object-contain"
              />
            ) : post.mediaUri ? (
              <div className="relative mt-2.5 overflow-hidden rounded-2xl border border-hubble-purpleBorder/50 dark:border-cosmic-border">
                <img
                  src={post.mediaUri}
                  alt={post.caption || `${liveAuthor.name}'s Buzz media`}
                  loading="lazy"
                  className="max-h-80 w-full object-cover"
                />
                {post.isGif && (
                  <span className="absolute bottom-2 left-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
                    GIF
                  </span>
                )}
              </div>
            ) : null}

            {/* Interactive Poll */}
            {post.poll && Array.isArray(post.poll.options) && post.poll.options.length >= 2 && (
              <div className="mt-2.5 space-y-2 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/45 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/50">
                {post.poll.options.map((opt, idx) => {
                  const pct =
                    totalPollVotes > 0 ? Math.round(((opt.votes || 0) / totalPollVotes) * 100) : 0;
                  const isChosen = userPollChoice === idx;
                  const hasVoted = typeof userPollChoice === 'number';
                  return (
                    <button
                      key={opt.id || idx}
                      type="button"
                      onClick={() => {
                        if (guardGuestWrite('vote in polls')) return;
                        votePostPoll(post.id, idx);
                      }}
                      className={`focus-ring relative flex w-full items-center justify-between overflow-hidden rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        isChosen
                          ? 'border-hubble-primary bg-white text-hubble-primary dark:border-cosmic-accent dark:bg-cosmic-surface dark:text-cosmic-accent'
                          : 'border-hubble-purpleBorder/80 bg-white/90 text-hubble-textPrimary hover:border-hubble-primary/50 dark:border-cosmic-border dark:bg-cosmic-surface/80 dark:text-white'
                      }`}
                    >
                      {hasVoted && (
                        <span
                          aria-hidden="true"
                          className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                            isChosen
                              ? 'bg-hubble-primary/15 dark:bg-cosmic-accent/20'
                              : 'bg-hubble-purpleSoft/60 dark:bg-cosmic-elevated/70'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-1.5">
                        {isChosen && <Check className="h-3.5 w-3.5 shrink-0" />}
                        <span>{opt.label}</span>
                      </span>
                      {hasVoted && (
                        <span className="relative z-10 font-bold">{pct}%</span>
                      )}
                    </button>
                  );
                })}
                <p className="text-[11px] font-medium text-hubble-textMuted dark:text-cosmic-muted">
                  {totalPollVotes || 0} {totalPollVotes === 1 ? 'vote' : 'votes'}
                </p>
              </div>
            )}

            {/* Embedded Quote Post Card */}
            {post.quotedPost && (() => {
              const qAuthor = resolveLiveAuthor(post.quotedPost, currentUser, userDirectory);
              return (
                <div className="mt-2.5 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/35 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/50">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        getUserProfilePath(
                          { id: qAuthor.id, name: qAuthor.name, handle: qAuthor.handle },
                          userDirectory,
                          currentUser
                        )
                      )
                    }
                    className="focus-ring flex items-center gap-2 rounded-lg text-left"
                  >
                    <Avatar
                      src={qAuthor.avatar}
                      name={qAuthor.name}
                      size="xs"
                      shape="rounded-square"
                    />
                    <span className="truncate text-xs font-bold text-hubble-textPrimary hover:underline dark:text-white">
                      {qAuthor.name}
                    </span>
                    <span className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                      {qAuthor.handle}
                    </span>
                  </button>
                  {post.quotedPost.caption && (
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
                      {post.quotedPost.caption}
                    </p>
                  )}
                  {post.quotedPost.mediaUri && (
                    <img
                      src={post.quotedPost.mediaUri}
                      alt="Quoted media"
                      loading="lazy"
                      className="mt-2 max-h-44 w-full rounded-xl object-cover"
                    />
                  )}
                </div>
              );
            })()}

            {/* Connected Thread Items */}
            {hasThread && (
              <div className="mt-2.5 space-y-2 border-l-2 border-hubble-purpleBorder pl-3 dark:border-cosmic-border">
                {post.threadItems.map((itemText, idx) => (
                  <p
                    key={idx}
                    className="whitespace-pre-wrap break-words text-sm leading-relaxed text-hubble-textBody dark:text-cosmic-muted"
                  >
                    <RichBuzzText
                      text={itemText}
                      onClickHashtag={(tag) => setActiveHashtag(tag)}
                      onClickMention={handleMentionClick}
                    />
                  </p>
                ))}
              </div>
            )}

            {/* Bottom Engagement Row: Reply | Repost/Quote | Like | Views | Bookmark & Share */}
            <div className="mt-3 flex items-center justify-between gap-2 text-xs font-semibold text-hubble-textMuted dark:text-cosmic-muted">
              <button
                type="button"
                onClick={() => {
                  setReplyPostId(post.id);
                  setReplyingTo(null);
                  setReplyDraft('');
                }}
                aria-label="Reply"
                className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{getExactCommentCount(post)}</span>
              </button>

              {/* Repost / Quote Popover Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRepostMenuPostId((prev) => (prev === post.id ? null : post.id));
                  }}
                  aria-label="Repost or Quote"
                  className={`focus-ring inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-hubble-purpleBg dark:hover:bg-cosmic-elevated ${
                    isBuzzed
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'hover:text-emerald-600 dark:hover:text-emerald-400'
                  }`}
                >
                  <Repeat2 className="h-4 w-4" />
                  <span>{formatCompactCount(post.buzzesCount || 0)}</span>
                </button>

                {repostMenuPostId === post.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute bottom-full left-0 z-30 mb-1.5 w-36 overflow-hidden rounded-2xl border border-hubble-purpleBorder bg-white p-1 shadow-xl dark:border-cosmic-border dark:bg-cosmic-surface"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setRepostMenuPostId(null);
                        onBuzzPost?.(post.id);
                      }}
                      className="focus-ring flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-hubble-textPrimary hover:bg-hubble-purpleBg dark:text-white dark:hover:bg-cosmic-elevated"
                    >
                      <Repeat2 className="h-3.5 w-3.5 text-emerald-600" />
                      {isBuzzed ? 'Undo Repost' : 'Repost'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRepostMenuPostId(null);
                        if (guardGuestWrite('quote posts')) return;
                        setQuotePost(post);
                        setQuoteText('');
                      }}
                      className="focus-ring flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-hubble-textPrimary hover:bg-hubble-purpleBg dark:text-white dark:hover:bg-cosmic-elevated"
                    >
                      <Quote className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
                      Quote Post
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onLikePost?.(post.id)}
                aria-label={isLiked ? 'Unlike post' : 'Like post'}
                className={`focus-ring inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-rose-50 dark:hover:bg-cosmic-elevated ${
                  isLiked
                    ? 'text-hubble-accentPink'
                    : 'hover:text-hubble-accentPink'
                }`}
              >
                <Heart className={isLiked ? 'h-4 w-4 fill-current' : 'h-4 w-4'} />
                <span>{formatCompactCount(post.likesCount || 0)}</span>
              </button>

              <span className="hidden items-center gap-1 px-1.5 py-1 sm:inline-flex">
                <BarChart2 className="h-4 w-4" />
                <span>
                  {formatCompactCount(
                    (post.likesCount || 0) * 6 +
                      (post.buzzesCount || 0) * 4 +
                      getExactCommentCount(post) * 3 +
                      12
                  )}
                </span>
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={isSaved ? 'Remove bookmark' : 'Bookmark Buzz'}
                  onClick={() => onSavePost?.(post.id)}
                  className={`focus-ring flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-hubble-purpleBg dark:hover:bg-cosmic-elevated ${
                    isSaved ? 'text-hubble-primary dark:text-cosmic-accent' : ''
                  }`}
                >
                  <Bookmark className={isSaved ? 'h-4 w-4 fill-current' : 'h-4 w-4'} />
                </button>
                <button
                  type="button"
                  aria-label="Share Buzz"
                  onClick={() => onOpenShare?.(post.id)}
                  className="focus-ring flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
                >
                  <Send className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  };

  const firstPost = filteredBuzzPosts[0] || null;
  const remainingPosts = filteredBuzzPosts.slice(1);

  return (
    <div className="space-y-4">
      {/* Buzz Navigation Header: For You / Following + Search + Trending Hashtags */}
      <section className="hubble-card space-y-3 p-4">
        <div
          role="tablist"
          aria-label="Buzz timeline tabs"
          className="grid grid-cols-2 rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg/80 p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={buzzTab === 'for-you'}
            onClick={() => setBuzzTab('for-you')}
            className={`focus-ring rounded-full py-1.5 text-xs font-bold transition-all ${
              buzzTab === 'for-you'
                ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                : 'text-hubble-textPrimary hover:text-hubble-brandDeep dark:text-cosmic-accent'
            }`}
          >
            For You
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={buzzTab === 'following'}
            onClick={() => setBuzzTab('following')}
            className={`focus-ring rounded-full py-1.5 text-xs font-bold transition-all ${
              buzzTab === 'following'
                ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                : 'text-hubble-textPrimary hover:text-hubble-brandDeep dark:text-cosmic-accent'
            }`}
          >
            Following
          </button>
        </div>

        {/* Buzz Search */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-hubble-textMuted"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Buzz posts, @users, or #hashtags..."
            aria-label="Search Buzz"
            className="focus-ring w-full rounded-full border border-hubble-purpleBorder bg-hubble-inputBg py-2 pl-10 pr-9 text-xs text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white sm:text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="focus-ring absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-hubble-textMuted hover:bg-hubble-purpleSoft hover:text-hubble-primary"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Trending Topics & Popular Hashtags */}
        {trendingHashtags.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-bold text-hubble-brandDeep dark:text-cosmic-accent">
              <Flame className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
              Trending:
            </span>
            {trendingHashtags.map(({ tag, count }) => {
              const isSelected = activeHashtag.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveHashtag(isSelected ? '' : tag)}
                  className={`focus-ring inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    isSelected
                      ? 'border-transparent bg-hubble-gradient text-white shadow-xs'
                      : 'border-hubble-purpleBorder bg-hubble-purpleBg/70 text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                  }`}
                >
                  <span>{tag}</span>
                  <span className="opacity-75">({count})</span>
                </button>
              );
            })}
            {activeHashtag && (
              <button
                type="button"
                onClick={() => setActiveHashtag('')}
                className="focus-ring shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold text-rose-600 hover:underline dark:text-rose-400"
              >
                Clear
              </button>
            )}
          </div>
        )}
      </section>

      {/* Prominent "What's happening?" Inline Composer */}
      <section className="hubble-card p-4">
        <form onSubmit={handlePublishBuzz} className="space-y-3">
          <div className="flex items-start gap-3">
            <Avatar
              src={currentUser?.avatarUrl}
              name={currentUser?.name || 'You'}
              size="md"
              shape="rounded-square"
              ring
            />
            <div className="min-w-0 flex-1 space-y-2.5">
              <textarea
                rows={2}
                maxLength={MAX_POST_CHARS}
                value={composerText}
                onChange={(e) => {
                  setComposerText(e.target.value);
                  if (composerError) setComposerError('');
                }}
                placeholder="What's happening?"
                aria-label="What's happening?"
                className="w-full resize-none bg-transparent text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder focus:outline-none dark:text-white dark:placeholder:text-cosmic-muted sm:text-base"
              />

              {/* Connected Thread Inputs */}
              {threadItems.map((itemVal, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 border-l-2 border-hubble-primary/50 pl-3"
                >
                  <textarea
                    rows={2}
                    maxLength={MAX_POST_CHARS}
                    value={itemVal}
                    onChange={(e) =>
                      setThreadItems((prev) =>
                        prev.map((v, i) => (i === idx ? e.target.value : v))
                      )
                    }
                    placeholder={`Add post ${idx + 2} to thread...`}
                    className="min-w-0 flex-1 resize-none rounded-xl border border-hubble-purpleBorder/70 bg-hubble-inputBg px-3 py-2 text-xs text-hubble-textPrimary placeholder:text-hubble-placeholder focus:border-hubble-primary focus:outline-none dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
                  />
                  <button
                    type="button"
                    aria-label="Remove thread item"
                    onClick={() =>
                      setThreadItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="focus-ring flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-hubble-textMuted hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {/* Attached Media / GIF Preview */}
              {(mediaUri || gifUrl) && (
                <div className="relative overflow-hidden rounded-2xl border border-hubble-purpleBorder/70 dark:border-cosmic-border">
                  {mediaUri && mediaIsVideo ? (
                    <video
                      src={mediaUri}
                      controls
                      className="max-h-60 w-full bg-black object-contain"
                    />
                  ) : (
                    <img
                      src={mediaUri || gifUrl}
                      alt="Attachment preview"
                      className="max-h-60 w-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    aria-label="Remove media"
                    onClick={() => {
                      setMediaUri('');
                      setMediaIsVideo(false);
                      setGifUrl('');
                    }}
                    className="focus-ring absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* GIF Picker Drawer */}
              {gifPickerOpen && (
                <div className="space-y-2 rounded-2xl border border-hubble-purpleBorder bg-hubble-purpleBg/50 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-hubble-brandDeep dark:text-white">
                      Choose a GIF
                    </span>
                    <button
                      type="button"
                      onClick={() => setGifPickerOpen(false)}
                      className="text-hubble-textMuted hover:text-hubble-primary"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {GIF_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setGifUrl(preset.url);
                          setMediaUri('');
                          setMediaIsVideo(false);
                          setGifPickerOpen(false);
                        }}
                        className="focus-ring group relative overflow-hidden rounded-xl border border-hubble-purpleBorder/70"
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          loading="lazy"
                          className="h-16 w-full object-cover transition group-hover:scale-105"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-[10px] font-bold text-white">
                          {preset.label}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={customGifInput}
                      onChange={(e) => setCustomGifInput(e.target.value)}
                      placeholder="Or paste GIF URL..."
                      className="min-w-0 flex-1 rounded-xl border border-hubble-purpleBorder bg-white px-2.5 py-1.5 text-xs text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        if (!customGifInput.trim()) return;
                        setGifUrl(customGifInput.trim());
                        setMediaUri('');
                        setMediaIsVideo(false);
                        setGifPickerOpen(false);
                        setCustomGifInput('');
                      }}
                    >
                      Use
                    </Button>
                  </div>
                </div>
              )}

              {/* Poll Builder */}
              {pollOpen && (
                <div className="space-y-2 rounded-2xl border border-hubble-purpleBorder bg-hubble-purpleBg/50 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-hubble-brandDeep dark:text-white">
                      Poll Options
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPollOpen(false);
                        setPollOptions(['', '']);
                      }}
                      className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                    >
                      Remove poll
                    </button>
                  </div>
                  {pollOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={60}
                        value={opt}
                        onChange={(e) =>
                          setPollOptions((prev) =>
                            prev.map((v, i) => (i === idx ? e.target.value : v))
                          )
                        }
                        placeholder={`Choice ${idx + 1}`}
                        className="min-w-0 flex-1 rounded-xl border border-hubble-purpleBorder bg-white px-3 py-1.5 text-xs text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white"
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          aria-label={`Remove choice ${idx + 1}`}
                          onClick={() =>
                            setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-hubble-textMuted hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {pollOptions.length < 4 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ''])}
                      className="text-xs font-bold text-hubble-primary hover:underline dark:text-cosmic-accent"
                    >
                      + Add choice
                    </button>
                  )}
                </div>
              )}

              {composerError && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                  <span>{composerError}</span>
                  <button
                    type="button"
                    onClick={() => setComposerError('')}
                    className="underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          </div>

          <input
            ref={mediaInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleMediaFile}
            className="hidden"
            aria-label="Attach photo or video"
          />

          {/* Composer Toolbar + Publish Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hubble-purpleBorder/60 pt-2.5 dark:border-cosmic-border">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => mediaInputRef.current?.click()}
                aria-label="Attach photo or video"
                title="Photo / Video"
                className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-hubble-primary transition hover:bg-hubble-purpleBg dark:text-cosmic-accent dark:hover:bg-cosmic-elevated"
              >
                <ImagePlus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setGifPickerOpen((v) => !v)}
                aria-label="Add GIF"
                title="Add GIF"
                className={`focus-ring flex h-8 items-center justify-center rounded-full px-2 text-[11px] font-extrabold transition ${
                  gifPickerOpen
                    ? 'bg-hubble-purpleSoft text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent'
                    : 'text-hubble-primary hover:bg-hubble-purpleBg dark:text-cosmic-accent dark:hover:bg-cosmic-elevated'
                }`}
              >
                GIF
              </button>
              <button
                type="button"
                onClick={() => setPollOpen((v) => !v)}
                aria-label="Create Poll"
                title="Create Poll"
                className={`focus-ring flex h-8 w-8 items-center justify-center rounded-full transition ${
                  pollOpen
                    ? 'bg-hubble-purpleSoft text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent'
                    : 'text-hubble-primary hover:bg-hubble-purpleBg dark:text-cosmic-accent dark:hover:bg-cosmic-elevated'
                }`}
              >
                <ListChecks className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleAddThreadItem}
                aria-label="Add to thread"
                title="Add to thread"
                className="focus-ring inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold text-hubble-primary transition hover:bg-hubble-purpleBg dark:text-cosmic-accent dark:hover:bg-cosmic-elevated"
              >
                <Plus className="h-3.5 w-3.5" />
                Thread
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`text-[11px] font-semibold ${
                  composerText.length > MAX_POST_CHARS - 20
                    ? 'text-rose-500'
                    : 'text-hubble-textMuted dark:text-cosmic-muted'
                }`}
              >
                {MAX_POST_CHARS - composerText.length}
              </span>
              <Button
                type="submit"
                size="sm"
                loading={publishing}
                disabled={publishing}
              >
                Post Buzz
              </Button>
            </div>
          </div>
        </form>
      </section>

      {/* Buzz Timeline Feed */}
      {filteredBuzzPosts.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-7 w-7" />}
          title={
            activeHashtag || searchQuery
              ? 'No matching Buzz posts'
              : buzzTab === 'following'
                ? 'No Buzz from people you Hub yet'
                : 'No Buzz posts yet'
          }
          description={
            activeHashtag || searchQuery
              ? 'Try another search term or clear your active filter.'
              : buzzTab === 'following'
                ? 'Hub creators to see their latest Buzz updates and threads here.'
                : 'Start the conversation using the composer above!'
          }
          actionLabel={
            activeHashtag || searchQuery
              ? 'Clear Filters'
              : buzzTab === 'following'
                ? 'Switch to For You'
                : undefined
          }
          onAction={
            activeHashtag || searchQuery
              ? () => {
                  setSearchQuery('');
                  setActiveHashtag('');
                }
              : buzzTab === 'following'
                ? () => setBuzzTab('for-you')
                : undefined
          }
        />
      ) : (
        <div className="hubble-card overflow-hidden">
          {firstPost && renderBuzzPost(firstPost)}

          {/* Inline Suggested for You Carousel (For You tab without search filter) */}
          {buzzTab === 'for-you' && !searchQuery && !activeHashtag && (
            <section
              aria-label="Suggested for You"
              className="border-b border-hubble-purpleBorder/60 bg-hubble-purpleBg/35 px-4 py-4 dark:border-cosmic-border dark:bg-cosmic-elevated/35"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-hubble-textPrimary dark:text-white">
                  Suggested for You
                </h2>
                <div className="flex items-center gap-2">
                  <div className="hidden items-center gap-1 sm:flex">
                    <button
                      type="button"
                      onClick={() => handleScrollSuggested(-1)}
                      aria-label="Scroll suggested users left"
                      className="focus-ring flex h-6 w-6 items-center justify-center rounded-full border border-hubble-purpleBorder bg-white text-hubble-primary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleScrollSuggested(1)}
                      aria-label="Scroll suggested users right"
                      className="focus-ring flex h-6 w-6 items-center justify-center rounded-full border border-hubble-purpleBorder bg-white text-hubble-primary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/search')}
                    className="focus-ring rounded-md text-xs font-semibold text-hubble-primary hover:underline dark:text-cosmic-accent"
                  >
                    See All
                  </button>
                </div>
              </div>

              <div
                ref={suggestedScrollRef}
                className="flex flex-nowrap items-stretch gap-3 overflow-x-auto overflow-y-hidden scroll-smooth snap-x snap-mandatory touch-pan-x overscroll-x-contain pb-1 scrollbar-none"
              >
                {MOCK_SUGGESTED_USERS.map((user) => {
                  const isHubbed = Boolean(followedAuthors[user.name]);
                  const liveCount = getDynamicHubberCount(user.name, relState);
                  const hubbersLabel = `${liveCount} ${liveCount === 1 ? 'Hubber' : 'Hubbers'}`;

                  return (
                    <div
                      key={user.id}
                      className="flex w-[128px] shrink-0 snap-start flex-col items-center justify-between rounded-2xl border border-hubble-purpleBorder/80 bg-white px-3 py-3 text-center shadow-[0_2px_8px_rgba(124,58,237,0.06)] dark:border-cosmic-border dark:bg-cosmic-surface"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            getUserProfilePath(
                              { id: user.id, name: user.name, handle: user.handle },
                              userDirectory,
                              currentUser
                            )
                          )
                        }
                        className="focus-ring group flex w-full flex-col items-center rounded-xl"
                      >
                        <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-hubble-purpleBg p-0.5 ring-2 ring-hubble-primary/35 dark:bg-cosmic-elevated">
                          <img
                            src={user.avatar || mascotImg}
                            alt={user.name}
                            className="h-full w-full rounded-full object-cover"
                          />
                        </div>
                        <p className="mt-2 w-full truncate text-xs font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                          {user.name}
                        </p>
                        <p className="mt-0.5 w-full truncate text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                          {hubbersLabel}
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(pendingHub[user.name])}
                        onClick={() => handleHubToggle(user)}
                        className={`focus-ring mt-2.5 w-full rounded-full py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                          isHubbed
                            ? 'border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                            : 'bg-hubble-gradient text-white shadow-hubble-sm hover:brightness-105'
                        }`}
                      >
                        {isHubbed ? 'Hubbers' : 'Hub'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {remainingPosts.map((post) => renderBuzzPost(post))}
        </div>
      )}

      {/* Quote Post Modal */}
      <AdaptiveModal
        open={Boolean(quotePost)}
        onClose={() => {
          setQuotePost(null);
          setQuoteText('');
        }}
        title="Quote Buzz Post"
        maxWidthClass="md:max-w-md"
      >
        {quotePost && (() => {
          const qAuthor = resolveLiveAuthor(quotePost, currentUser, userDirectory);
          return (
            <form onSubmit={handlePublishQuote} className="space-y-3.5">
              <textarea
                rows={3}
                maxLength={MAX_POST_CHARS}
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="Add your thoughts..."
                className="w-full resize-none rounded-2xl border border-hubble-purpleBorder bg-hubble-inputBg p-3 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder focus:border-hubble-primary focus:outline-none dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
              />
              <div className="rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/40 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
                <div className="flex items-center gap-2">
                  <Avatar
                    src={qAuthor.avatar}
                    name={qAuthor.name}
                    size="xs"
                    shape="rounded-square"
                  />
                  <span className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
                    {qAuthor.name}
                  </span>
                  <span className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                    {qAuthor.handle}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-3 text-xs text-hubble-textBody dark:text-cosmic-muted">
                  {quotePost.caption}
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setQuotePost(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  loading={publishingQuote}
                  disabled={publishingQuote || !quoteText.trim()}
                >
                  Publish Quote
                </Button>
              </div>
            </form>
          );
        })()}
      </AdaptiveModal>

      {/* Threaded Replies Modal */}
      <AdaptiveModal
        open={Boolean(activeReplyPost)}
        onClose={() => {
          setReplyPostId(null);
          setReplyingTo(null);
          setReplyDraft('');
        }}
        title={`Replies (${getExactCommentCount(activeReplyPost)})`}
        maxWidthClass="md:max-w-lg"
      >
        {activeReplyPost && (() => {
          const rootAuthor = resolveLiveAuthor(activeReplyPost, currentUser, userDirectory);
          const allReplies = Array.isArray(activeReplyPost.comments)
            ? activeReplyPost.comments
            : EMPTY_ARRAY;
          const topLevel = allReplies.filter((c) => !c.parentCommentId);
          const nestedByParent = {};
          allReplies.forEach((c) => {
            if (c.parentCommentId) {
              if (!nestedByParent[c.parentCommentId]) nestedByParent[c.parentCommentId] = [];
              nestedByParent[c.parentCommentId].push(c);
            }
          });

          return (
            <div className="space-y-4">
              {/* Original Buzz snippet */}
              <div className="rounded-2xl border border-hubble-purpleBorder/70 bg-hubble-purpleBg/40 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
                <div className="flex items-center gap-2">
                  <Avatar
                    src={rootAuthor.avatar}
                    name={rootAuthor.name}
                    size="xs"
                    shape="rounded-square"
                  />
                  <span className="text-xs font-bold text-hubble-textPrimary dark:text-white">
                    {rootAuthor.name}
                  </span>
                  <span className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                    {rootAuthor.handle}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-hubble-textBody dark:text-cosmic-muted">
                  {activeReplyPost.caption}
                </p>
              </div>

              {/* Threaded Replies List */}
              <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                {allReplies.length === 0 ? (
                  <p className="py-6 text-center text-xs text-hubble-textMuted dark:text-cosmic-muted">
                    No replies yet. Start the thread!
                  </p>
                ) : (
                  topLevel.map((reply) => {
                    const rAuthor = resolveLiveAuthor(reply, currentUser, userDirectory);
                    const children = nestedByParent[reply.id] || EMPTY_ARRAY;
                    return (
                      <div key={reply.id} className="space-y-2">
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyPostId(null);
                              navigate(
                                getUserProfilePath(
                                  { id: rAuthor.id, name: rAuthor.name, handle: rAuthor.handle },
                                  userDirectory,
                                  currentUser
                                )
                              );
                            }}
                            className="focus-ring shrink-0 rounded-lg"
                          >
                            <Avatar
                              src={rAuthor.avatar}
                              name={rAuthor.name}
                              size="xs"
                              shape="rounded-square"
                            />
                          </button>
                          <div className="min-w-0 flex-1 rounded-2xl bg-hubble-purpleBg/70 px-3 py-2 dark:bg-cosmic-elevated">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
                                {rAuthor.name}{' '}
                                <span className="font-normal text-hubble-textMuted dark:text-cosmic-muted">
                                  {rAuthor.handle}
                                </span>
                              </span>
                              <span className="shrink-0 text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                                {reply.timeAgo}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-hubble-textBody dark:text-cosmic-muted">
                              {reply.text}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setReplyingTo({
                                  id: reply.id,
                                  authorName: rAuthor.name,
                                  authorHandle: rAuthor.handle,
                                })
                              }
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-hubble-primary hover:underline dark:text-cosmic-accent"
                            >
                              <CornerDownRight className="h-3 w-3" />
                              Reply
                            </button>
                          </div>
                        </div>

                        {/* Nested Child Replies */}
                        {children.length > 0 && (
                          <div className="ml-7 space-y-2 border-l-2 border-hubble-purpleBorder pl-3 dark:border-cosmic-border">
                            {children.map((child) => {
                              const cAuthor = resolveLiveAuthor(child, currentUser, userDirectory);
                              return (
                                <div key={child.id} className="flex items-start gap-2">
                                  <Avatar
                                    src={cAuthor.avatar}
                                    name={cAuthor.name}
                                    size="xs"
                                    shape="rounded-square"
                                  />
                                  <div className="min-w-0 flex-1 rounded-2xl bg-hubble-purpleBg/50 px-3 py-1.5 dark:bg-cosmic-elevated/70">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
                                        {cAuthor.name}
                                      </span>
                                      <span className="shrink-0 text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                                        {child.timeAgo}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 text-xs text-hubble-textBody dark:text-cosmic-muted">
                                      {child.replyToHandle && (
                                        <span className="mr-1 font-semibold text-hubble-primary dark:text-cosmic-accent">
                                          {child.replyToHandle}
                                        </span>
                                      )}
                                      {child.text}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Reply Input */}
              <form onSubmit={handleSendThreadedReply} className="space-y-2 border-t border-hubble-purpleBorder/60 pt-3 dark:border-cosmic-border">
                {replyingTo && (
                  <div className="flex items-center justify-between rounded-xl bg-hubble-purpleBg/70 px-3 py-1 text-[11px] font-semibold text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
                    <span>Replying to {replyingTo.authorHandle}</span>
                    <button type="button" onClick={() => setReplyingTo(null)}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder={
                      replyingTo
                        ? `Reply to ${replyingTo.authorHandle}...`
                        : 'Post your reply...'
                    }
                    className="focus-ring min-w-0 flex-1 rounded-full border border-hubble-purpleBorder bg-hubble-inputBg px-3.5 py-2 text-xs text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    loading={sendingReply}
                    disabled={sendingReply || !replyDraft.trim()}
                  >
                    Reply
                  </Button>
                </div>
              </form>
            </div>
          );
        })()}
      </AdaptiveModal>
    </div>
  );
}
