import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowBigDown,
  ArrowBigUp,
  ArrowLeft,
  Bell,
  ChevronRight,
  Compass,
  Flame,
  MapPin,
  MessageCircle,
  MessagesSquare,
  Palette,
  Plus,
  Rocket,
  Scale,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import { AdaptiveModal, Avatar, Badge, Button, EmptyState, Input } from '@/components/ui';
import { bubbleService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { formatCompactCount } from '@/utils/format';
import { getUserProfilePath } from '@/utils/profileNav';
import { resolveLiveAuthor } from '@/utils/authorProfile';

const TABS = [
  { id: 'your-bubbles', label: 'Your Bubbles' },
  { id: 'discover', label: 'Discover' },
  { id: 'group-chats', label: 'Group chats' },
];

const COLOR_OPTIONS = ['#6535EA', '#0EA5E9', '#10B981', '#EC4899', '#F59E0B', '#6366F1'];

function BubbleIcon({ iconName, className = 'h-4 w-4' }) {
  switch (iconName) {
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'map-pin':
      return <MapPin className={className} aria-hidden="true" />;
    case 'rocket':
      return <Rocket className={className} aria-hidden="true" />;
    case 'palette':
      return <Palette className={className} aria-hidden="true" />;
    default:
      return <MessagesSquare className={className} aria-hidden="true" />;
  }
}

function BubblePostCard({
  post,
  bubble,
  userVote,
  userDebateVote,
  onVotePost,
  onVoteDebate,
  onOpenCommunity,
  onOpenPost,
  onOpenAuthor,
}) {
  const totalDebateVotes = (post.forVotes || 0) + (post.againstVotes || 0);
  const forPct = totalDebateVotes > 0 ? Math.round(((post.forVotes || 0) / totalDebateVotes) * 100) : 50;
  const againstPct = totalDebateVotes > 0 ? 100 - forPct : 50;
  const netScore = (post.upvotes || 0) - (post.downvotes || 0);
  const commentsCount = Array.isArray(post.comments) ? post.comments.length : 0;

  return (
    <article className="hubble-card p-4 sm:p-5 space-y-3.5 transition-shadow hover:shadow-md">
      {/* Meta Row: Community, Author, Timestamp, Category Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onOpenCommunity(post.communityId)}
            className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-hubble-purpleBg px-2.5 py-1 font-bold text-hubble-primary transition hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-accent"
          >
            <span
              className="flex h-4 w-4 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: bubble?.color || '#6535EA' }}
            >
              <BubbleIcon iconName={bubble?.iconName} className="h-2.5 w-2.5" />
            </span>
            {post.communityName}
          </button>
          <span className="text-hubble-textMuted dark:text-cosmic-muted">•</span>
          <button
            type="button"
            onClick={() => onOpenAuthor?.({ name: post.authorName, handle: post.authorHandle })}
            className="focus-ring truncate rounded font-semibold text-hubble-textPrimary hover:text-hubble-primary hover:underline dark:text-white dark:hover:text-cosmic-accent"
          >
            {post.authorName}
          </button>
          <span className="text-hubble-textMuted dark:text-cosmic-muted">· {post.timeAgo}</span>
        </div>

        <Badge variant={post.isDebate ? 'pink' : 'purple'}>
          {post.isDebate && <Scale className="mr-1 inline h-3 w-3" aria-hidden="true" />}
          {post.category || 'Discussion'}
        </Badge>
      </div>

      {/* Title & Description */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenPost(post.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenPost(post.id);
          }
        }}
        className="focus-ring cursor-pointer space-y-1.5 rounded-xl text-left"
      >
        <h3 className="font-display text-base font-bold leading-snug text-hubble-textPrimary transition hover:text-hubble-primary dark:text-white dark:hover:text-cosmic-accent">
          {post.title}
        </h3>
        <p className="text-xs leading-relaxed text-hubble-textBody dark:text-cosmic-muted sm:text-sm">
          {post.description}
        </p>
      </div>

      {/* Debate Voting Section (For / Against) */}
      {post.isDebate && (
        <div className="space-y-2.5 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/55 p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-emerald-600 dark:text-emerald-400">
              For · {forPct}% ({formatCompactCount(post.forVotes || 0)})
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              Against · {againstPct}% ({formatCompactCount(post.againstVotes || 0)})
            </span>
          </div>

          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-cosmic-surface">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${forPct}%` }}
            />
            <div
              className="h-full bg-rose-500 transition-all duration-300"
              style={{ width: `${againstPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-0.5">
            <button
              type="button"
              onClick={() => onVoteDebate(post.id, 'for')}
              className={`focus-ring rounded-xl border py-2 text-xs font-bold transition ${
                userDebateVote === 'for'
                  ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm'
                  : 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-cosmic-surface dark:text-emerald-300'
              }`}
            >
              {userDebateVote === 'for' ? '✓ Voted For' : 'Vote For'}
            </button>
            <button
              type="button"
              onClick={() => onVoteDebate(post.id, 'against')}
              className={`focus-ring rounded-xl border py-2 text-xs font-bold transition ${
                userDebateVote === 'against'
                  ? 'border-rose-500 bg-rose-500 text-white shadow-sm'
                  : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-cosmic-surface dark:text-rose-300'
              }`}
            >
              {userDebateVote === 'against' ? '✓ Voted Against' : 'Vote Against'}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Controls: Upvote / Downvote & Comments */}
      <div className="flex items-center justify-between gap-3 border-t border-hubble-purpleBorder/60 pt-3 dark:border-cosmic-border">
        <div className="inline-flex items-center rounded-full border border-hubble-purpleBorder/80 bg-hubble-purpleBg/60 p-0.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
          <button
            type="button"
            onClick={() => onVotePost(post.id, 'up')}
            aria-label="Upvote post"
            aria-pressed={userVote === 'up'}
            className={`focus-ring inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition ${
              userVote === 'up'
                ? 'bg-hubble-gradient text-white shadow-xs'
                : 'text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:text-cosmic-accent dark:hover:bg-cosmic-surface'
            }`}
          >
            <ArrowBigUp
              className={`h-4 w-4 ${userVote === 'up' ? 'fill-white' : ''}`}
              aria-hidden="true"
            />
            <span>{formatCompactCount(post.upvotes || 0)}</span>
          </button>

          <span className="px-1.5 text-[11px] font-bold text-hubble-textMuted dark:text-cosmic-muted">
            {netScore >= 0 ? `+${formatCompactCount(netScore)}` : formatCompactCount(netScore)}
          </span>

          <button
            type="button"
            onClick={() => onVotePost(post.id, 'down')}
            aria-label="Downvote post"
            aria-pressed={userVote === 'down'}
            className={`focus-ring inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition ${
              userVote === 'down'
                ? 'bg-rose-500 text-white shadow-xs'
                : 'text-hubble-textMuted hover:bg-rose-50 hover:text-rose-600 dark:text-cosmic-muted dark:hover:bg-cosmic-surface'
            }`}
          >
            <ArrowBigDown
              className={`h-4 w-4 ${userVote === 'down' ? 'fill-white' : ''}`}
              aria-hidden="true"
            />
            <span>{formatCompactCount(post.downvotes || 0)}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenPost(post.id)}
          className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-hubble-purpleBorder/80 bg-white px-3 py-1.5 text-xs font-bold text-hubble-textPrimary transition hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {commentsCount} {commentsCount === 1 ? 'Comment' : 'Comments'}
          </span>
        </button>
      </div>
    </article>
  );
}

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

export default function BubblesPage() {
  const navigate = useNavigate();
  const { communityId, postId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const showToast = useToastStore((s) => s.showToast);

  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const rawBubbles = useAppStore((s) => s.bubbles);
  const rawJoinedBubbles = useAppStore((s) => s.joinedBubbles);
  const rawBubblePosts = useAppStore((s) => s.bubblePosts);
  const rawBubblePostVotes = useAppStore((s) => s.bubblePostVotes);
  const rawBubbleDebateVotes = useAppStore((s) => s.bubbleDebateVotes);
  const rawChats = useAppStore((s) => s.chats);
  const rawNotifications = useAppStore((s) => s.notifications);
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const bubbles = rawBubbles || EMPTY_ARRAY;
  const joinedBubbles = rawJoinedBubbles || EMPTY_OBJECT;
  const bubblePosts = rawBubblePosts || EMPTY_ARRAY;
  const bubblePostVotes = rawBubblePostVotes || EMPTY_OBJECT;
  const bubbleDebateVotes = rawBubbleDebateVotes || EMPTY_OBJECT;
  const chats = rawChats || EMPTY_ARRAY;
  const notifications = rawNotifications || EMPTY_ARRAY;

  const initialTabParam = searchParams.get('tab');
  const validTab = TABS.some((t) => t.id === initialTabParam) ? initialTabParam : 'your-bubbles';
  const [activeTab, setActiveTab] = useState(validTab);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && TABS.some((t) => t.id === paramTab) && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [searchParams, activeTab]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'your-bubbles') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: tabId }, { replace: true });
    }
  };
  const [discoverQuery, setDiscoverQuery] = useState('');
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [actionModalTab, setActionModalTab] = useState('create');
  const [newBubbleName, setNewBubbleName] = useState('');
  const [newBubbleDesc, setNewBubbleDesc] = useState('');
  const [newBubbleColor, setNewBubbleColor] = useState(COLOR_OPTIONS[0]);
  const [creating, setCreating] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');

  const unreadAlerts = notifications.filter((n) => n?.isUnread).length;

  const bubblesById = useMemo(() => {
    const map = {};
    bubbles.forEach((b) => {
      map[b.id] = b;
    });
    return map;
  }, [bubbles]);

  const joinedCommunities = useMemo(
    () => bubbles.filter((b) => Boolean(joinedBubbles[b.name])),
    [bubbles, joinedBubbles]
  );

  const hotPosts = useMemo(() => {
    const joinedIds = new Set(joinedCommunities.map((b) => b.id));
    const filtered = bubblePosts.filter((p) => joinedIds.has(p.communityId));
    return filtered.length > 0 ? filtered : bubblePosts;
  }, [bubblePosts, joinedCommunities]);

  const discoverList = useMemo(() => {
    const q = discoverQuery.trim().toLowerCase();
    if (!q) return bubbles;
    return bubbles.filter((b) => {
      const matchesMeta =
        b.name.toLowerCase().includes(q) || (b.description || '').toLowerCase().includes(q);
      if (matchesMeta) return true;
      return bubblePosts.some(
        (p) =>
          p.communityId === b.id &&
          ((p.title || '').toLowerCase().includes(q) ||
            (p.category || '').toLowerCase().includes(q) ||
            (p.description || '').toLowerCase().includes(q))
      );
    });
  }, [bubbles, bubblePosts, discoverQuery]);

  const groupChats = useMemo(() => chats.filter((c) => c?.isGroup), [chats]);

  const guardGuestWrite = () => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to join, vote, or comment in Bubbles.');
      return true;
    }
    return false;
  };

  const handleToggleJoin = async (communityName) => {
    if (guardGuestWrite()) return;
    try {
      const joined = await bubbleService.toggleJoin(communityName);
      showToast(joined ? `Joined ${communityName}` : `Left ${communityName}`, 'success');
    } catch {
      showToast('Could not update Bubble membership', 'error');
    }
  };

  const handleVotePost = (targetPostId, direction) => {
    if (guardGuestWrite()) return;
    bubbleService.votePost(targetPostId, direction);
  };

  const handleVoteDebate = (targetPostId, side) => {
    if (guardGuestWrite()) return;
    bubbleService.voteDebate(targetPostId, side);
  };

  const handleCreateBubble = async (e) => {
    e.preventDefault();
    if (guardGuestWrite()) return;

    const raw = newBubbleName.trim().replace(/^b\//i, '').replace(/\s+/g, '');
    if (!raw) {
      showToast('Enter a Bubble name', 'error');
      return;
    }

    const formattedName = `b/${raw}`;
    const alreadyExists = bubbles.some(
      (b) => b.name.toLowerCase() === formattedName.toLowerCase()
    );
    if (alreadyExists) {
      showToast(`${formattedName} already exists`, 'error', 'Try joining it from the Join tab.');
      return;
    }

    setCreating(true);
    try {
      const newCommunity = {
        id: raw.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: formattedName,
        iconName: 'messages-square',
        color: newBubbleColor,
        members: '1',
        description:
          newBubbleDesc.trim() || `Discussions, debates, and updates from ${formattedName}.`,
        joinedByDefault: true,
      };
      await bubbleService.createCommunity(newCommunity);
      showToast(`Created and joined ${formattedName}!`, 'success');
      setNewBubbleName('');
      setNewBubbleDesc('');
      setActionModalOpen(false);
    } catch {
      showToast('Could not create Bubble right now', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleSubmitComment = (e, targetPostId) => {
    e.preventDefault();
    if (guardGuestWrite()) return;
    const text = commentDraft.trim();
    if (!text) return;

    bubbleService.addComment(targetPostId, {
      id: `bpc_${Date.now()}`,
      authorId: currentUser?.id,
      isCurrentUser: true,
      authorName: currentUser?.name || 'You',
      authorHandle: currentUser?.handle || '@you',
      text,
      timeAgo: 'Just now',
    });
    setCommentDraft('');
  };

  // Dedicated Post Detail View (/bubbles/post/:postId)
  if (postId) {
    const activePost = bubblePosts.find((p) => p.id === postId);
    if (!activePost) {
      return (
        <EmptyState
          icon={<MessagesSquare className="h-7 w-7" />}
          title="Post not found"
          description="This Bubble discussion may have been removed."
          actionLabel="Back to Bubbles"
          onAction={() => navigate('/bubbles')}
        />
      );
    }

    const parentBubble = bubblesById[activePost.communityId];

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/bubbles')}
            className="focus-ring inline-flex items-center gap-2 rounded-full border border-hubble-purpleBorder bg-white px-3.5 py-2 text-xs font-bold text-hubble-textPrimary shadow-2xs hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Bubbles
          </button>
          <button
            type="button"
            onClick={() => navigate(`/bubbles/${activePost.communityId}`)}
            className="focus-ring text-xs font-bold text-hubble-primary hover:underline dark:text-cosmic-accent"
          >
            View {activePost.communityName}
          </button>
        </div>

        <BubblePostCard
          post={activePost}
          bubble={parentBubble}
          userVote={bubblePostVotes[activePost.id] || null}
          userDebateVote={bubbleDebateVotes[activePost.id] || null}
          onVotePost={handleVotePost}
          onVoteDebate={handleVoteDebate}
          onOpenCommunity={(id) => navigate(`/bubbles/${id}`)}
          onOpenPost={() => {}}
          onOpenAuthor={(author) => navigate(getUserProfilePath(author, userDirectory, currentUser))}
        />

        {/* Comments Thread */}
        <section className="hubble-card p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
            Comments ({activePost.comments?.length || 0})
          </h2>

          <form
            onSubmit={(e) => handleSubmitComment(e, activePost.id)}
            className="flex items-center gap-2"
          >
            <Input
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder="Add to the discussion..."
              aria-label="Write a comment"
            />
            <Button type="submit" size="sm" leftIcon={<Send className="h-3.5 w-3.5" />}>
              Post
            </Button>
          </form>

          {!activePost.comments?.length ? (
            <p className="py-4 text-center text-xs text-hubble-textMuted dark:text-cosmic-muted">
              No comments yet. Start the conversation!
            </p>
          ) : (
            <div className="space-y-3">
              {activePost.comments.map((c) => {
                const liveCommenter = resolveLiveAuthor(c, currentUser, userDirectory);
                return (
                <div
                  key={c.id}
                  className="rounded-2xl border border-hubble-purpleBorder/60 bg-hubble-purpleBg/45 p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          getUserProfilePath(
                            { id: liveCommenter.id, name: liveCommenter.name, handle: liveCommenter.handle },
                            userDirectory,
                            currentUser
                          )
                        )
                      }
                      className="focus-ring rounded text-xs font-bold text-hubble-textPrimary hover:text-hubble-primary hover:underline dark:text-white dark:hover:text-cosmic-accent"
                    >
                      {liveCommenter.name}
                    </button>
                    <span className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                      {c.timeAgo}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
                    {c.text}
                  </p>
                </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // Dedicated Community Detail View (/bubbles/:communityId)
  if (communityId) {
    const community = bubbles.find((b) => b.id === communityId);
    if (!community) {
      return (
        <EmptyState
          icon={<MessagesSquare className="h-7 w-7" />}
          title="Bubble not found"
          description="We couldn't find that community."
          actionLabel="Back to Bubbles"
          onAction={() => navigate('/bubbles')}
        />
      );
    }

    const isJoined = Boolean(joinedBubbles[community.name]);
    const communityPosts = bubblePosts.filter((p) => p.communityId === community.id);

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/bubbles')}
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-hubble-purpleBorder bg-white px-3.5 py-2 text-xs font-bold text-hubble-textPrimary shadow-2xs hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bubbles
        </button>

        <section className="hubble-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: community.color || '#6535EA' }}
              >
                <BubbleIcon iconName={community.iconName} className="h-6 w-6" />
              </span>
              <div>
                <h1 className="font-display text-xl font-bold text-hubble-textPrimary dark:text-white">
                  {community.name}
                </h1>
                <p className="text-xs font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                  {community.members} members
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant={isJoined ? 'secondary' : 'primary'}
              onClick={() => handleToggleJoin(community.name)}
            >
              {isJoined ? 'Joined' : '+ Join Bubble'}
            </Button>
          </div>
          <p className="mt-3 text-sm text-hubble-textBody dark:text-cosmic-muted">
            {community.description}
          </p>
        </section>

        <div className="space-y-3">
          <h2 className="px-1 font-display text-base font-bold text-hubble-textPrimary dark:text-white">
            Discussions in {community.name}
          </h2>
          {communityPosts.length === 0 ? (
            <EmptyState
              icon={<MessagesSquare className="h-7 w-7" />}
              title="No discussions yet"
              description={`Be the first to start a conversation in ${community.name}.`}
              actionLabel="Back to Bubbles"
              onAction={() => navigate('/bubbles')}
            />
          ) : (
            communityPosts.map((post) => (
              <BubblePostCard
                key={post.id}
                post={post}
                bubble={community}
                userVote={bubblePostVotes[post.id] || null}
                userDebateVote={bubbleDebateVotes[post.id] || null}
                onVotePost={handleVotePost}
                onVoteDebate={handleVoteDebate}
                onOpenCommunity={(id) => navigate(`/bubbles/${id}`)}
                onOpenPost={(id) => navigate(`/bubbles/post/${id}`)}
                onOpenAuthor={(author) =>
                  navigate(getUserProfilePath(author, userDirectory, currentUser))
                }
              />
            ))
          )}
        </div>
      </div>
    );
  }

  // Main Bubbles Page (/bubbles)
  return (
    <div className="space-y-4">
      {/* Header Card */}
      <section className="hubble-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl font-bold text-hubble-textPrimary dark:text-white">
              Bubbles
            </h1>
            <p className="text-sm text-hubble-textMuted dark:text-cosmic-muted">
              Communities for discussions and debates, plus your group chats.
            </p>
          </div>

          {/* Right side: Notification icon + (+) button */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              aria-label="Notifications"
              className="focus-ring relative flex h-10 w-10 items-center justify-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-brandDeep transition hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadAlerts > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-hubble-accentPink" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActionModalTab('create');
                setActionModalOpen(true);
              }}
              aria-label="Create or join a Bubble"
              className="focus-ring flex h-10 w-10 items-center justify-center rounded-full bg-hubble-gradient text-white shadow-hubble-sm transition hover:brightness-105 active:scale-95"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3 Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Bubbles sections"
          className="flex items-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg/80 p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80"
        >
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectTab(tab.id)}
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
      </section>

      {/* Tab 1: Your Bubbles */}
      {activeTab === 'your-bubbles' && (
        <div className="space-y-4">
          {/* Joined Bubble Categories Strip */}
          <section aria-label="Your joined Bubbles" className="hubble-card p-4">
            {joinedCommunities.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  You haven&apos;t joined any Bubbles yet.
                </p>
                <Button size="sm" onClick={() => handleSelectTab('discover')}>
                  Explore Discover
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5 scrollbar-none">
                {joinedCommunities.map((bubble) => (
                  <button
                    key={bubble.id}
                    type="button"
                    onClick={() => navigate(`/bubbles/${bubble.id}`)}
                    className="focus-ring flex shrink-0 items-center gap-2 rounded-2xl border border-hubble-purpleBorder bg-hubble-purpleBg/70 px-3.5 py-2 text-left transition hover:border-hubble-primary/50 hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:hover:bg-cosmic-elevated/80"
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs"
                      style={{ backgroundColor: bubble.color || '#6535EA' }}
                    >
                      <BubbleIcon iconName={bubble.iconName} className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
                        {bubble.name}
                      </p>
                      <p className="text-[10px] font-medium text-hubble-textMuted dark:text-cosmic-muted">
                        {bubble.members} members
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Hot in Your Bubbles */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="flex items-center gap-1.5 font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                <Flame className="h-4 w-4 text-hubble-primary dark:text-cosmic-accent" />
                Hot in Your Bubbles
              </h2>
              <span className="text-xs font-medium text-hubble-textMuted dark:text-cosmic-muted">
                {hotPosts.length} active threads
              </span>
            </div>

            {hotPosts.map((post) => (
              <BubblePostCard
                key={post.id}
                post={post}
                bubble={bubblesById[post.communityId]}
                userVote={bubblePostVotes[post.id] || null}
                userDebateVote={bubbleDebateVotes[post.id] || null}
                onVotePost={handleVotePost}
                onVoteDebate={handleVoteDebate}
                onOpenCommunity={(id) => navigate(`/bubbles/${id}`)}
                onOpenPost={(id) => navigate(`/bubbles/post/${id}`)}
                onOpenAuthor={(author) =>
                  navigate(getUserProfilePath(author, userDirectory, currentUser))
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Discover */}
      {activeTab === 'discover' && (
        <div className="space-y-4">
          <div className="hubble-card p-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-hubble-textMuted"
                aria-hidden="true"
              />
              <input
                type="text"
                value={discoverQuery}
                onChange={(e) => setDiscoverQuery(e.target.value)}
                placeholder="Search Bubbles by name or topic..."
                aria-label="Search Bubbles"
                className="focus-ring w-full rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg py-2.5 pl-10 pr-9 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
              />
              {discoverQuery && (
                <button
                  type="button"
                  onClick={() => setDiscoverQuery('')}
                  aria-label="Clear search"
                  className="focus-ring absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-hubble-textMuted hover:bg-hubble-purpleSoft hover:text-hubble-primary dark:text-cosmic-muted"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {discoverList.length === 0 ? (
            <EmptyState
              icon={<Compass className="h-7 w-7" />}
              title="No matching Bubbles"
              description="Try another search keyword or create a new Bubble with the (+) button."
              actionLabel="Clear Search"
              onAction={() => setDiscoverQuery('')}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {discoverList.map((bubble) => {
                const isJoined = Boolean(joinedBubbles[bubble.name]);
                return (
                  <article
                    key={bubble.id}
                    className="hubble-card flex flex-col justify-between p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/bubbles/${bubble.id}`)}
                          className="focus-ring flex min-w-0 items-center gap-2 rounded-lg text-left"
                        >
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{ backgroundColor: bubble.color || '#6535EA' }}
                          >
                            <BubbleIcon iconName={bubble.iconName} className="h-4 w-4" />
                          </span>
                          <h2 className="truncate font-display text-base font-bold text-hubble-textPrimary hover:text-hubble-primary dark:text-white dark:hover:text-cosmic-accent">
                            {bubble.name}
                          </h2>
                        </button>
                        <Badge variant="purple">{bubble.members}</Badge>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-hubble-textMuted dark:text-cosmic-muted">
                        {bubble.description}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      className="mt-4 w-full"
                      variant={isJoined ? 'secondary' : 'primary'}
                      onClick={() => handleToggleJoin(bubble.name)}
                    >
                      {isJoined ? 'Joined Bubble' : '+ Join Bubble'}
                    </Button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Group chats */}
      {activeTab === 'group-chats' && (
        <div className="space-y-3">
          {groupChats.length === 0 ? (
            <EmptyState
              icon={<Users className="h-7 w-7" />}
              title="No group chats yet"
              description="Join a Bubble or start a group chat in DMs."
              actionLabel="Open DMs"
              onAction={() => navigate('/chats')}
            />
          ) : (
            groupChats.map((chat) => {
              const latestMsg =
                Array.isArray(chat.messages) && chat.messages.length > 0
                  ? chat.messages[chat.messages.length - 1]
                  : null;
              const previewText = latestMsg
                ? latestMsg.sender === 'user'
                  ? `You: ${latestMsg.text || (latestMsg.mediaUri ? 'Photo' : latestMsg.isVoice ? 'Voice note' : 'Sticker')}`
                  : `${latestMsg.senderName ? `${latestMsg.senderName}: ` : ''}${latestMsg.text || ''}`
                : chat.lastMessage || 'No messages yet';
              const timestamp = latestMsg?.time || chat.time || '';

              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => navigate(`/chats?chatId=${encodeURIComponent(chat.id)}`)}
                  className="focus-ring hubble-card group flex w-full items-center gap-3.5 rounded-2xl bg-white p-4 text-left transition hover:border-hubble-primary/40 hover:shadow-md dark:bg-cosmic-surface"
                >
                  <Avatar
                    src={chat.avatar}
                    name={chat.name}
                    size="md"
                    shape="rounded-square"
                    className="shrink-0"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-hubble-textPrimary dark:text-white">
                      {chat.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                      {previewText}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <div className="flex flex-col items-end gap-1">
                      {timestamp && (
                        <span className="whitespace-nowrap text-[11px] font-medium text-hubble-textMuted dark:text-cosmic-muted">
                          {timestamp}
                        </span>
                      )}
                      {chat.unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-hubble-accentPink px-1.5 text-[10px] font-bold text-white">
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                    <ChevronRight
                      className="h-4 w-4 text-hubble-textMuted transition-transform group-hover:translate-x-0.5 group-hover:text-hubble-primary dark:text-cosmic-muted dark:group-hover:text-cosmic-accent"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* (+) Modal: Create or Join a Bubble */}
      <AdaptiveModal
        open={actionModalOpen}
        onClose={() => setActionModalOpen(false)}
        title="Bubbles"
        subtitle="Create a new community or join an existing Bubble"
        maxWidthClass="md:max-w-lg"
      >
        <div className="space-y-4">
          <div className="flex items-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg p-1 dark:border-cosmic-border dark:bg-cosmic-elevated">
            <button
              type="button"
              onClick={() => setActionModalTab('create')}
              className={`focus-ring flex-1 rounded-full py-2 text-xs font-bold transition ${
                actionModalTab === 'create'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary dark:text-cosmic-accent'
              }`}
            >
              Create Bubble
            </button>
            <button
              type="button"
              onClick={() => setActionModalTab('join')}
              className={`focus-ring flex-1 rounded-full py-2 text-xs font-bold transition ${
                actionModalTab === 'join'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary dark:text-cosmic-accent'
              }`}
            >
              Join Bubble
            </button>
          </div>

          {actionModalTab === 'create' ? (
            <form onSubmit={handleCreateBubble} className="space-y-3.5">
              <Input
                label="Bubble Name"
                value={newBubbleName}
                onChange={(e) => setNewBubbleName(e.target.value)}
                placeholder="e.g. TechTalks (saved as b/TechTalks)"
              />
              <div>
                <label
                  htmlFor="new-bubble-desc"
                  className="mb-1.5 block text-xs font-semibold text-hubble-textPrimary dark:text-cosmic-accent"
                >
                  Description
                </label>
                <textarea
                  id="new-bubble-desc"
                  rows={3}
                  value={newBubbleDesc}
                  onChange={(e) => setNewBubbleDesc(e.target.value)}
                  placeholder="What discussions or debates happen here?"
                  className="focus-ring w-full resize-none rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg px-3.5 py-2.5 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-hubble-textPrimary dark:text-cosmic-accent">
                  Accent:
                </span>
                {COLOR_OPTIONS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setNewBubbleColor(hex)}
                    aria-label={`Color ${hex}`}
                    className={`h-6 w-6 rounded-full transition ${
                      newBubbleColor === hex
                        ? 'scale-110 ring-2 ring-hubble-primary ring-offset-2'
                        : ''
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" onClick={() => setActionModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={creating}>
                  Create Bubble
                </Button>
              </div>
            </form>
          ) : (
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {bubbles.map((bubble) => {
                const isJoined = Boolean(joinedBubbles[bubble.name]);
                return (
                  <div
                    key={bubble.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-hubble-purpleBorder/80 p-3 dark:border-cosmic-border"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: bubble.color || '#6535EA' }}
                      >
                        <BubbleIcon iconName={bubble.iconName} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
                          {bubble.name}
                        </p>
                        <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                          {bubble.members} members
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={isJoined ? 'secondary' : 'primary'}
                      onClick={() => handleToggleJoin(bubble.name)}
                    >
                      {isJoined ? 'Joined' : 'Join'}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </AdaptiveModal>
    </div>
  );
}
