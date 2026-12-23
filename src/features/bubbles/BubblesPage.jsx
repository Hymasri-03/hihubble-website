import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowBigDown,
  ArrowBigUp,
  ArrowLeft,
  Bell,
  Check,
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
import { goBack } from '@/utils/navigation';
import { BubblesGroupChatView } from './BubblesGroupChatView';

function getBubbleMembersList(
  community,
  { bubbleMembers, joinedBubbles, bubblePosts, currentUser, userDirectory }
) {
  if (!community) return [];

  const communityPosts = (bubblePosts || []).filter((p) => p.communityId === community.id);
  const byKey = new Map();

  const normalizeKey = (entry) => {
    const handle = (entry?.handle || entry?.authorHandle || '')
      .replace(/^@/, '')
      .trim()
      .toLowerCase();
    const name = (entry?.name || entry?.authorName || '').trim().toLowerCase();
    return handle || name;
  };

  const upsertMember = (raw, { isCreator = false } = {}) => {
    const live = resolveLiveAuthor(raw, currentUser, userDirectory);
    const key = normalizeKey(live);
    if (!key) return;

    const existing = byKey.get(key);
    const isCurrent = Boolean(
      currentUser?.name && live.name.toLowerCase() === currentUser.name.toLowerCase()
    );
    const matchesCreator = Boolean(
      isCreator ||
        (community.creatorId &&
          live.id &&
          community.creatorId.toLowerCase() === live.id.toLowerCase()) ||
        (community.creatorName &&
          live.name.toLowerCase() === community.creatorName.toLowerCase())
    );

    byKey.set(key, {
      id: live.id || existing?.id || `usr_${key.replace(/[^a-z0-9]+/g, '_')}`,
      name: live.name || existing?.name || 'Member',
      handle: live.handle || existing?.handle || `@${key}`,
      avatar: live.avatar || existing?.avatar || '',
      isCreator: Boolean(existing?.isCreator || matchesCreator),
      isCurrentUser: Boolean(existing?.isCurrentUser || isCurrent),
      postsCount: existing?.postsCount || 0,
      commentsCount: existing?.commentsCount || 0,
    });
  };

  // 1. Explicit stored membership records
  const explicitList = Array.isArray(bubbleMembers?.[community.id])
    ? bubbleMembers[community.id]
    : [];
  explicitList.forEach((m) => upsertMember(m, { isCreator: m?.role === 'creator' }));

  // 2. Bubble creator
  if (community.creatorName || community.creatorId) {
    upsertMember(
      { id: community.creatorId, name: community.creatorName },
      { isCreator: true }
    );
  }

  // 3. Active contributors (posters and commenters) in this Bubble
  communityPosts.forEach((p) => {
    upsertMember({
      authorId: p.authorId,
      authorName: p.authorName,
      authorHandle: p.authorHandle,
      authorAvatar: p.authorAvatar,
    });
    const postAuthorKey = normalizeKey(resolveLiveAuthor(p, currentUser, userDirectory));
    if (postAuthorKey && byKey.has(postAuthorKey)) {
      byKey.get(postAuthorKey).postsCount += 1;
    }

    (p.comments || []).forEach((c) => {
      upsertMember({
        authorId: c.authorId,
        authorName: c.authorName,
        authorHandle: c.authorHandle,
        authorAvatar: c.authorAvatar,
      });
      const cKey = normalizeKey(resolveLiveAuthor(c, currentUser, userDirectory));
      if (cKey && byKey.has(cKey)) {
        byKey.get(cKey).commentsCount += 1;
      }
    });
  });

  // 4. Synchronize logged-in user based on current joinedBubbles state
  if (currentUser?.name) {
    const cuKey = normalizeKey({ name: currentUser.name, handle: currentUser.handle });
    if (joinedBubbles?.[community.name]) {
      upsertMember({
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorHandle: currentUser.handle,
        authorAvatar: currentUser.avatarUrl,
        isCurrentUser: true,
      });
    } else if (cuKey && byKey.has(cuKey) && !byKey.get(cuKey).isCreator) {
      byKey.delete(cuKey);
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    if (a.isCreator !== b.isCreator) return a.isCreator ? -1 : 1;
    if (a.isCurrentUser !== b.isCurrentUser) return a.isCurrentUser ? -1 : 1;
    return b.postsCount + b.commentsCount - (a.postsCount + a.commentsCount);
  });
}

const TABS = [
  { id: 'your-bubbles', label: 'Your Bubbles' },
  { id: 'discover', label: 'Discover' },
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
  currentUser,
  userDirectory,
  userVote,
  userDebateVote,
  onVotePost,
  onVoteDebate,
  onOpenCommunity,
  onOpenPost,
  onOpenAuthor,
}) {
  const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
  const totalDebateVotes = (post.forVotes || 0) + (post.againstVotes || 0);
  const forPct = totalDebateVotes > 0 ? Math.round(((post.forVotes || 0) / totalDebateVotes) * 100) : 50;
  const againstPct = totalDebateVotes > 0 ? 100 - forPct : 50;
  const netScore = (post.upvotes || 0) - (post.downvotes || 0);
  const commentsCount = Array.isArray(post.comments) ? post.comments.length : 0;

  return (
    <article className="hubble-card rounded-3xl border border-hubble-purpleBorder/80 bg-white p-4 sm:p-5 space-y-3.5 shadow-[0_2px_10px_rgba(124,58,237,0.05)] transition-shadow hover:shadow-md dark:border-cosmic-border dark:bg-cosmic-surface">
      {/* Meta Row: Community, Author Avatar & Name, Timestamp, Category Badge */}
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
            onClick={() =>
              onOpenAuthor?.({
                id: liveAuthor.id || post.authorId,
                name: liveAuthor.name,
                handle: liveAuthor.handle,
              })
            }
            className="focus-ring inline-flex min-w-0 items-center gap-1.5 rounded-full font-semibold text-hubble-textPrimary hover:text-hubble-primary hover:underline dark:text-white dark:hover:text-cosmic-accent"
          >
            <Avatar
              src={liveAuthor.avatar}
              name={liveAuthor.name}
              size="xs"
              shape="rounded-square"
            />
            <span className="truncate">{liveAuthor.name}</span>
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
        <h3 className="font-display text-base font-bold leading-snug text-hubble-brandDeep transition hover:text-hubble-primary dark:text-white dark:hover:text-cosmic-accent sm:text-[17px]">
          {post.title}
        </h3>
        <p className="text-xs leading-relaxed text-hubble-textBody dark:text-cosmic-muted sm:text-sm">
          {post.description}
        </p>
        {post.mediaUri && (
          <img
            src={post.mediaUri}
            alt={post.title}
            loading="lazy"
            className="mt-2 max-h-72 w-full rounded-2xl object-cover"
          />
        )}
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
  const { communityId, postId, groupChatId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const showToast = useToastStore((s) => s.showToast);

  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const rawBubbles = useAppStore((s) => s.bubbles);
  const rawJoinedBubbles = useAppStore((s) => s.joinedBubbles);
  const rawBubblePosts = useAppStore((s) => s.bubblePosts);
  const rawBubbleMembers = useAppStore((s) => s.bubbleMembers);
  const rawBubbleGroupChats = useAppStore((s) => s.bubbleGroupChats);
  const rawBubbleVotes = useAppStore((s) => s.bubbleVotes);
  const rawBubblePostVotes = useAppStore((s) => s.bubblePostVotes);
  const rawBubbleDebateVotes = useAppStore((s) => s.bubbleDebateVotes);
  const rawNotifications = useAppStore((s) => s.notifications);
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const bubbles = rawBubbles || EMPTY_ARRAY;
  const joinedBubbles = rawJoinedBubbles || EMPTY_OBJECT;
  const bubblePosts = rawBubblePosts || EMPTY_ARRAY;
  const bubbleMembers = rawBubbleMembers || EMPTY_OBJECT;
  const bubbleGroupChats = rawBubbleGroupChats || EMPTY_ARRAY;
  const bubbleVotes = rawBubbleVotes || EMPTY_OBJECT;
  const bubblePostVotes = rawBubblePostVotes || EMPTY_OBJECT;
  const bubbleDebateVotes = rawBubbleDebateVotes || EMPTY_OBJECT;
  const notifications = rawNotifications || EMPTY_ARRAY;
  const currentUserId = session?.userId || currentUser?.id || '';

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
  const [communityTab, setCommunityTab] = useState('discussions'); // 'discussions' | 'members'
  const [newPostOpen, setNewPostOpen] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostDesc, setNewPostDesc] = useState('');
  const [newPostCategory, setNewPostCategory] = useState('Discussion');
  const [newPostIsDebate, setNewPostIsDebate] = useState(false);
  const [creatingPost, setCreatingPost] = useState(false);

  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCommunityId, setNewGroupCommunityId] = useState('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState({});
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [votersModal, setVotersModal] = useState(null); // { bubbleId, side: 'for' | 'against' } | null

  useEffect(() => {
    setCommunityTab('discussions');
    setNewPostOpen(false);
  }, [communityId]);

  const unreadAlerts = notifications.filter((n) => n?.isUnread).length;

  const bubblesById = useMemo(() => {
    const map = {};
    bubbles.forEach((b) => {
      map[b.id] = b;
    });
    return map;
  }, [bubbles]);

  const myCreatedBubbles = useMemo(() => {
    if (!session || session.isGuest) return EMPTY_ARRAY;
    const cuIdLower = (currentUserId || '').toLowerCase();
    const cuNameLower = (currentUser?.name || '').toLowerCase();
    return bubbles.filter((b) => {
      if (cuIdLower && (b.creatorId || '').toLowerCase() === cuIdLower) return true;
      if (cuNameLower && (b.creatorName || '').toLowerCase() === cuNameLower) return true;
      return false;
    });
  }, [bubbles, currentUserId, currentUser?.name, session]);

  const publicDiscoverBubbles = useMemo(() => {
    const publicOnly = bubbles.filter((b) => !b.isPrivate);
    const q = discoverQuery.trim().toLowerCase();
    if (!q) return publicOnly;
    return publicOnly.filter((b) => {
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

  const getBubbleVoteStats = (bubbleId) => {
    const votesMap = bubbleVotes[bubbleId] || EMPTY_OBJECT;
    const allEntries = Object.values(votesMap).filter(
      (v) => v && (v.side === 'for' || v.side === 'against')
    );
    const resolveVoter = (entry) => {
      const live = resolveLiveAuthor(
        {
          authorId: entry.userId,
          authorName: entry.name,
          authorHandle: entry.handle,
          authorAvatar: entry.avatar,
          isCurrentUser: Boolean(
            currentUserId && entry.userId && entry.userId.toLowerCase() === currentUserId.toLowerCase()
          ),
        },
        currentUser,
        userDirectory
      );
      return {
        userId: entry.userId || live.id,
        name: live.name,
        handle: live.handle,
        avatar: live.avatar,
        side: entry.side,
        votedAt: entry.votedAt || 0,
      };
    };

    const forVoters = allEntries
      .filter((v) => v.side === 'for')
      .map(resolveVoter)
      .sort((a, b) => b.votedAt - a.votedAt);
    const againstVoters = allEntries
      .filter((v) => v.side === 'against')
      .map(resolveVoter)
      .sort((a, b) => b.votedAt - a.votedAt);

    const totalVotes = forVoters.length + againstVoters.length;
    const forPct = totalVotes > 0 ? Math.round((forVoters.length / totalVotes) * 100) : 0;
    const againstPct = totalVotes > 0 ? 100 - forPct : 0;
    const userVote = currentUserId && votesMap[currentUserId]?.side ? votesMap[currentUserId].side : null;

    return {
      forVoters,
      againstVoters,
      totalVotes,
      forPct,
      againstPct,
      userVote,
    };
  };

  const handleVoteBubble = (bubbleId, side) => {
    if (guardGuestWrite()) return;
    bubbleService.voteBubble(bubbleId, side);
  };

  const joinedCommunities = useMemo(
    () => bubbles.filter((b) => Boolean(joinedBubbles[b.name])),
    [bubbles, joinedBubbles]
  );

  const hotPosts = useMemo(() => {
    const joinedIds = new Set(joinedCommunities.map((b) => b.id));
    const filtered = bubblePosts.filter((p) => joinedIds.has(p.communityId));
    const getEngagementScore = (post) => {
      const upvotes = post.upvotes || 0;
      const downvotes = post.downvotes || 0;
      const comments = Array.isArray(post.comments) ? post.comments.length : 0;
      const debateTotal = (post.forVotes || 0) + (post.againstVotes || 0);
      return upvotes - downvotes + comments * 3 + debateTotal;
    };
    return [...filtered].sort((a, b) => getEngagementScore(b) - getEngagementScore(a));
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

  const groupChats = bubbleGroupChats;
  const unreadGroupCount = useMemo(
    () => groupChats.reduce((sum, g) => sum + (g.unreadCount || 0), 0),
    [groupChats]
  );

  const directoryMembersForGroup = useMemo(
    () =>
      Object.values(userDirectory).filter(
        (u) => u?.name && u.name.toLowerCase() !== (currentUser?.name || '').toLowerCase()
      ),
    [userDirectory, currentUser?.name]
  );

  const handleCreateBubbleGroupChat = async (e) => {
    e.preventDefault();
    if (guardGuestWrite()) return;
    const cleanName = newGroupName.trim();
    if (!cleanName) {
      showToast('Enter a group chat name', 'error');
      return;
    }

    const pickedMembers = directoryMembersForGroup.filter((u) =>
      Boolean(selectedGroupMembers[u.id || u.name])
    );
    const linkedCommunity = bubblesById[newGroupCommunityId] || null;

    setCreatingGroup(true);
    try {
      const result = await bubbleService.createGroupChat({
        id: `bgrp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        communityId: linkedCommunity?.id || '',
        communityName: linkedCommunity?.name || '',
        members: pickedMembers.map((u) => ({
          id: u.id,
          name: u.name,
          handle: u.handle,
          avatar: u.avatar || '',
        })),
      });
      if (!result?.ok) {
        showToast(result?.error || 'Could not create group chat', 'error');
        return;
      }
      setNewGroupName('');
      setNewGroupCommunityId('');
      setSelectedGroupMembers({});
      setCreateGroupOpen(false);
      navigate(`/bubbles/group/${encodeURIComponent(result.group.id)}`);
    } catch {
      showToast('Could not create group chat right now', 'error');
    } finally {
      setCreatingGroup(false);
    }
  };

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

  // Dedicated Bubbles Group Chat Conversation View (/bubbles/group/:groupChatId)
  if (groupChatId) {
    return <BubblesGroupChatView groupChatId={groupChatId} />;
  }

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
            onClick={() => goBack(navigate, '/bubbles')}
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
          currentUser={currentUser}
          userDirectory={userDirectory}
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
    const isCreator = Boolean(
      (community.creatorId &&
        currentUser?.id &&
        community.creatorId.toLowerCase() === currentUser.id.toLowerCase()) ||
        (community.creatorName &&
          currentUser?.name &&
          community.creatorName.toLowerCase() === currentUser.name.toLowerCase())
    );
    const canViewPrivate = !community.isPrivate || isJoined || isCreator;

    const communityMembers = getBubbleMembersList(community, {
      bubbleMembers,
      joinedBubbles,
      bubblePosts,
      currentUser,
      userDirectory,
    });
    const communityPosts = bubblePosts.filter((p) => p.communityId === community.id);

    const handleCreateCommunityPost = async (e) => {
      e.preventDefault();
      if (guardGuestWrite()) return;
      const cleanTitle = newPostTitle.trim();
      const cleanDesc = newPostDesc.trim();
      if (!cleanTitle) {
        showToast('Please enter a discussion title', 'error');
        return;
      }

      setCreatingPost(true);
      try {
        await bubbleService.createPost({
          id: `bp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          communityId: community.id,
          communityName: community.name,
          authorId: currentUser?.id || '',
          authorName: currentUser?.name || 'You',
          authorHandle: currentUser?.handle || '@you',
          authorAvatar: currentUser?.avatarUrl || '',
          timeAgo: 'Just now',
          title: cleanTitle,
          description: cleanDesc || cleanTitle,
          category: newPostIsDebate ? 'Debate' : newPostCategory.trim() || 'Discussion',
          isDebate: newPostIsDebate,
          upvotes: 0,
          downvotes: 0,
          forVotes: 0,
          againstVotes: 0,
          comments: [],
        });
        setNewPostTitle('');
        setNewPostDesc('');
        setNewPostCategory('Discussion');
        setNewPostIsDebate(false);
        setNewPostOpen(false);
        setCommunityTab('discussions');
      } catch {
        showToast('Could not publish discussion', 'error');
      } finally {
        setCreatingPost(false);
      }
    };

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => goBack(navigate, '/bubbles')}
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-hubble-purpleBorder bg-white px-3.5 py-2 text-xs font-bold text-hubble-textPrimary shadow-2xs hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bubbles
        </button>

        <section className="hubble-card p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: community.color || '#6535EA' }}
              >
                <BubbleIcon iconName={community.iconName} className="h-6 w-6" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl font-bold text-hubble-brandDeep dark:text-white">
                    {community.name}
                  </h1>
                  {community.isPrivate && <Badge variant="purple">Private</Badge>}
                </div>
                <button
                  type="button"
                  onClick={() => setCommunityTab('members')}
                  className="focus-ring mt-0.5 inline-flex items-center gap-1 rounded text-xs font-semibold text-hubble-primary hover:underline dark:text-cosmic-accent"
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {communityMembers.length}{' '}
                  {communityMembers.length === 1 ? 'member' : 'members'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {canViewPrivate && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (guardGuestWrite()) return;
                    setNewPostOpen(true);
                  }}
                >
                  + New Post
                </Button>
              )}
              <Button
                size="sm"
                variant={isJoined ? 'secondary' : 'primary'}
                onClick={() => handleToggleJoin(community.name)}
              >
                {isJoined ? 'Joined' : '+ Join Bubble'}
              </Button>
            </div>
          </div>

          <p className="text-sm text-hubble-textBody dark:text-cosmic-muted">
            {community.description}
          </p>

          {/* Community Sub-Tabs: Discussions | Members */}
          {canViewPrivate && (
            <div
              role="tablist"
              aria-label="Bubble detail sections"
              className="flex items-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg/80 p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80"
            >
              <button
                type="button"
                role="tab"
                aria-selected={communityTab === 'discussions'}
                onClick={() => setCommunityTab('discussions')}
                className={`focus-ring flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                  communityTab === 'discussions'
                    ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                    : 'text-hubble-textPrimary hover:text-hubble-brandDeep dark:text-cosmic-accent'
                }`}
              >
                <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Discussions ({communityPosts.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={communityTab === 'members'}
                onClick={() => setCommunityTab('members')}
                className={`focus-ring flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                  communityTab === 'members'
                    ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                    : 'text-hubble-textPrimary hover:text-hubble-brandDeep dark:text-cosmic-accent'
                }`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Members ({communityMembers.length})
              </button>
            </div>
          )}
        </section>

        {!canViewPrivate ? (
          <EmptyState
            icon={<Users className="h-7 w-7" />}
            title="Private Bubble"
            description={`Join ${community.name} to view discussions and members.`}
            actionLabel="+ Join Bubble"
            onAction={() => handleToggleJoin(community.name)}
          />
        ) : communityTab === 'members' ? (
          <section className="hubble-card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-hubble-brandDeep dark:text-white">
                Members ({communityMembers.length})
              </h2>
              <span className="text-xs font-medium text-hubble-textMuted dark:text-cosmic-muted">
                All joined members
              </span>
            </div>

            {communityMembers.length === 0 ? (
              <p className="py-6 text-center text-xs text-hubble-textMuted dark:text-cosmic-muted">
                No members have joined this Bubble yet.
              </p>
            ) : (
              <ul className="divide-y divide-hubble-purpleBorder/50 dark:divide-cosmic-border">
                {communityMembers.map((member) => (
                  <li key={member.id} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          getUserProfilePath(
                            {
                              id: member.id,
                              name: member.name,
                              handle: member.handle,
                              isUserCreated: member.isCurrentUser,
                            },
                            userDirectory,
                            currentUser
                          )
                        )
                      }
                      className="focus-ring group flex w-full items-center justify-between gap-3 rounded-2xl p-2 text-left transition hover:bg-hubble-purpleBg/60 dark:hover:bg-cosmic-elevated/60"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          src={member.avatar}
                          name={member.name}
                          size="sm"
                          shape="rounded-square"
                          ring
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                              {member.name}
                            </p>
                            {member.isCreator && <Badge variant="purple">Creator</Badge>}
                            {member.isCurrentUser && <Badge variant="pink">You</Badge>}
                          </div>
                          <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                            {member.handle}
                            {member.postsCount > 0 || member.commentsCount > 0
                              ? ` · ${member.postsCount} ${member.postsCount === 1 ? 'post' : 'posts'} · ${member.commentsCount} ${member.commentsCount === 1 ? 'comment' : 'comments'}`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-hubble-textMuted transition-transform group-hover:translate-x-0.5 dark:text-cosmic-muted"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display text-base font-bold text-hubble-brandDeep dark:text-white">
                Discussions in {community.name}
              </h2>
              <span className="text-xs font-medium text-hubble-textMuted dark:text-cosmic-muted">
                {communityPosts.length}{' '}
                {communityPosts.length === 1 ? 'post' : 'posts'}
              </span>
            </div>
            {communityPosts.length === 0 ? (
              <EmptyState
                icon={<MessagesSquare className="h-7 w-7" />}
                title="No discussions yet"
                description={`Be the first to start a conversation in ${community.name}.`}
                actionLabel="+ New Post"
                onAction={() => {
                  if (guardGuestWrite()) return;
                  setNewPostOpen(true);
                }}
              />
            ) : (
              communityPosts.map((post) => (
                <BubblePostCard
                  key={post.id}
                  post={post}
                  bubble={community}
                  currentUser={currentUser}
                  userDirectory={userDirectory}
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
        )}

        {/* Create Discussion / Debate Modal */}
        <AdaptiveModal
          open={newPostOpen}
          onClose={() => setNewPostOpen(false)}
          title={`Post in ${community.name}`}
          subtitle="Visible to all members of this Bubble"
        >
          <form onSubmit={handleCreateCommunityPost} className="space-y-3.5">
            <Input
              label="Title"
              placeholder="What do you want to discuss or debate?"
              value={newPostTitle}
              onChange={(e) => setNewPostTitle(e.target.value)}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="bubble-post-desc"
                className="block text-xs font-bold text-hubble-textPrimary dark:text-white"
              >
                Details
              </label>
              <textarea
                id="bubble-post-desc"
                rows={3}
                value={newPostDesc}
                onChange={(e) => setNewPostDesc(e.target.value)}
                placeholder="Share context, ideas, or arguments..."
                className="w-full resize-none rounded-2xl border border-hubble-purpleBorder bg-hubble-inputBg px-3.5 py-2.5 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder focus:border-hubble-primary focus:outline-none focus:ring-2 focus:ring-hubble-primary/20 dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-hubble-purpleBorder/70 bg-hubble-purpleBg/50 px-3.5 py-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
              <div>
                <p className="text-xs font-bold text-hubble-textPrimary dark:text-white">
                  Make this a Debate Poll
                </p>
                <p className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                  Adds live For / Against voting buttons
                </p>
              </div>
              <input
                type="checkbox"
                checked={newPostIsDebate}
                onChange={(e) => setNewPostIsDebate(e.target.checked)}
                aria-label="Make this a Debate Poll"
                className="h-4 w-4 accent-hubble-primary"
              />
            </div>

            {!newPostIsDebate && (
              <Input
                label="Category"
                placeholder="Discussion, Local Guide, Launch..."
                value={newPostCategory}
                onChange={(e) => setNewPostCategory(e.target.value)}
              />
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setNewPostOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={creatingPost}>
                Publish Post
              </Button>
            </div>
          </form>
        </AdaptiveModal>
      </div>
    );
  }

  // Main Bubbles Page (/bubbles)
  return (
    <div className="space-y-4">
      {/* Header Card */}
      <section className="hubble-card rounded-3xl border border-hubble-purpleBorder/80 bg-white p-5 space-y-4 shadow-[0_2px_10px_rgba(124,58,237,0.05)] dark:border-cosmic-border dark:bg-cosmic-surface">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl font-bold text-hubble-brandDeep dark:text-white">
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
                className={`focus-ring inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                  isSelected
                    ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                    : 'text-hubble-textPrimary hover:text-hubble-brandDeep dark:text-cosmic-accent'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === 'group-chats' && unreadGroupCount > 0 && (
                  <span
                    className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      isSelected
                        ? 'bg-white text-hubble-primary'
                        : 'bg-hubble-accentPink text-white'
                    }`}
                  >
                    {unreadGroupCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Tab 1: Your Bubbles (Only Bubbles Created by Logged-in User) */}
      {activeTab === 'your-bubbles' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <h2 className="font-display text-base font-bold text-hubble-brandDeep dark:text-white">
                Your Bubbles ({myCreatedBubbles.length})
              </h2>
              <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                Bubbles you created with live For &amp; Against voter breakdown
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                if (guardGuestWrite()) return;
                setActionModalTab('create');
                setActionModalOpen(true);
              }}
            >
              + Create Bubble
            </Button>
          </div>

          {myCreatedBubbles.length === 0 ? (
            <EmptyState
              icon={<MessagesSquare className="h-7 w-7" />}
              title="You haven't created any Bubbles yet"
              description="Create your first Bubble to gather votes and see who voted For or Against in real time."
              actionLabel="+ Create Bubble"
              onAction={() => {
                if (guardGuestWrite()) return;
                setActionModalTab('create');
                setActionModalOpen(true);
              }}
            />
          ) : (
            <div className="space-y-3">
              {myCreatedBubbles.map((bubble) => {
                const stats = getBubbleVoteStats(bubble.id);
                const memberCount = getBubbleMembersList(bubble, {
                  bubbleMembers,
                  joinedBubbles,
                  bubblePosts,
                  currentUser,
                  userDirectory,
                }).length;

                return (
                  <article
                    key={bubble.id}
                    className="hubble-card rounded-3xl border border-hubble-purpleBorder/80 bg-white p-4 sm:p-5 space-y-3.5 shadow-[0_2px_10px_rgba(124,58,237,0.05)] dark:border-cosmic-border dark:bg-cosmic-surface"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/bubbles/${bubble.id}`)}
                        className="focus-ring flex min-w-0 items-center gap-2.5 rounded-xl text-left"
                      >
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs"
                          style={{ backgroundColor: bubble.color || '#6535EA' }}
                        >
                          <BubbleIcon iconName={bubble.iconName} className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-base font-bold text-hubble-brandDeep hover:text-hubble-primary dark:text-white dark:hover:text-cosmic-accent">
                            {bubble.name}
                          </h3>
                          <p className="text-[11px] font-medium text-hubble-textMuted dark:text-cosmic-muted">
                            {memberCount} {memberCount === 1 ? 'member' : 'members'}
                          </p>
                        </div>
                      </button>

                      <Badge variant="purple">
                        {stats.totalVotes} {stats.totalVotes === 1 ? 'total vote' : 'total votes'}
                      </Badge>
                    </div>

                    {bubble.description && (
                      <p className="text-xs leading-relaxed text-hubble-textBody dark:text-cosmic-muted sm:text-sm">
                        {bubble.description}
                      </p>
                    )}

                    {/* Live Vote Bar + Clickable For / Against Voter Counts */}
                    <div className="space-y-2.5 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/55 p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setVotersModal({ bubbleId: bubble.id, side: 'for' })}
                          className="focus-ring inline-flex items-center gap-1 rounded-lg px-2 py-1 text-emerald-700 transition hover:bg-emerald-100/80 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                        >
                          <span>
                            For · {stats.forVoters.length} ({stats.forPct}%)
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setVotersModal({ bubbleId: bubble.id, side: 'against' })}
                          className="focus-ring inline-flex items-center gap-1 rounded-lg px-2 py-1 text-rose-700 transition hover:bg-rose-100/80 dark:text-rose-400 dark:hover:bg-rose-950/50"
                        >
                          <span>
                            Against · {stats.againstVoters.length} ({stats.againstPct}%)
                          </span>
                        </button>
                      </div>

                      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-cosmic-surface">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${stats.forPct}%` }}
                        />
                        <div
                          className="h-full bg-rose-500 transition-all duration-300"
                          style={{ width: `${stats.againstPct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setVotersModal({ bubbleId: bubble.id, side: 'for' })}
                          className="focus-ring inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-800 dark:bg-cosmic-surface dark:text-emerald-300"
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          For Voters ({stats.forVoters.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setVotersModal({ bubbleId: bubble.id, side: 'against' })}
                          className="focus-ring inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 dark:border-rose-800 dark:bg-cosmic-surface dark:text-rose-300"
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          Against Voters ({stats.againstVoters.length})
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Discover (Public Bubbles Created by All Users with Live For / Against Voting) */}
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

          {publicDiscoverBubbles.length === 0 ? (
            <EmptyState
              icon={<Compass className="h-7 w-7" />}
              title="No matching public Bubbles"
              description="Try another search keyword or create a new Bubble with the (+) button."
              actionLabel={discoverQuery ? 'Clear Search' : '+ Create Bubble'}
              onAction={() => {
                if (discoverQuery) {
                  setDiscoverQuery('');
                } else if (!guardGuestWrite()) {
                  setActionModalTab('create');
                  setActionModalOpen(true);
                }
              }}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {publicDiscoverBubbles.map((bubble) => {
                const isJoined = Boolean(joinedBubbles[bubble.name]);
                const stats = getBubbleVoteStats(bubble.id);
                const memberCount = getBubbleMembersList(bubble, {
                  bubbleMembers,
                  joinedBubbles,
                  bubblePosts,
                  currentUser,
                  userDirectory,
                }).length;

                return (
                  <article
                    key={bubble.id}
                    className="hubble-card flex flex-col justify-between rounded-3xl border border-hubble-purpleBorder/80 bg-white p-4 space-y-3.5 shadow-[0_2px_10px_rgba(124,58,237,0.05)] dark:border-cosmic-border dark:bg-cosmic-surface"
                  >
                    <div className="space-y-2.5">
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
                          <div className="min-w-0">
                            <h2 className="truncate font-display text-base font-bold text-hubble-brandDeep hover:text-hubble-primary dark:text-white dark:hover:text-cosmic-accent">
                              {bubble.name}
                            </h2>
                            <p className="text-[11px] font-medium text-hubble-textMuted dark:text-cosmic-muted">
                              {memberCount} {memberCount === 1 ? 'member' : 'members'}
                            </p>
                          </div>
                        </button>
                        <Badge variant="purple">
                          {stats.totalVotes} {stats.totalVotes === 1 ? 'vote' : 'votes'}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-hubble-textMuted dark:text-cosmic-muted">
                        {bubble.description}
                      </p>

                      {/* Live For / Against Voting Section */}
                      <div className="space-y-2 rounded-2xl border border-hubble-purpleBorder/70 bg-hubble-purpleBg/55 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={() => setVotersModal({ bubbleId: bubble.id, side: 'for' })}
                            className="focus-ring rounded text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            For · {stats.forPct}% ({stats.forVoters.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setVotersModal({ bubbleId: bubble.id, side: 'against' })}
                            className="focus-ring rounded text-rose-700 hover:underline dark:text-rose-400"
                          >
                            Against · {stats.againstPct}% ({stats.againstVoters.length})
                          </button>
                        </div>

                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-cosmic-surface">
                          <div
                            className="h-full bg-emerald-500 transition-all duration-300"
                            style={{ width: `${stats.forPct}%` }}
                          />
                          <div
                            className="h-full bg-rose-500 transition-all duration-300"
                            style={{ width: `${stats.againstPct}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                          <button
                            type="button"
                            aria-pressed={stats.userVote === 'for'}
                            onClick={() => handleVoteBubble(bubble.id, 'for')}
                            className={`focus-ring rounded-xl border py-1.5 text-xs font-bold transition ${
                              stats.userVote === 'for'
                                ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm'
                                : 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-cosmic-surface dark:text-emerald-300'
                            }`}
                          >
                            {stats.userVote === 'for' ? '✓ For' : 'For'}
                          </button>
                          <button
                            type="button"
                            aria-pressed={stats.userVote === 'against'}
                            onClick={() => handleVoteBubble(bubble.id, 'against')}
                            className={`focus-ring rounded-xl border py-1.5 text-xs font-bold transition ${
                              stats.userVote === 'against'
                                ? 'border-rose-500 bg-rose-500 text-white shadow-sm'
                                : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-cosmic-surface dark:text-rose-300'
                            }`}
                          >
                            {stats.userVote === 'against' ? '✓ Against' : 'Against'}
                          </button>
                        </div>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      className="w-full"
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

      {/* Voters List Modal (For / Against) */}
      <AdaptiveModal
        open={Boolean(votersModal)}
        onClose={() => setVotersModal(null)}
        title={
          votersModal
            ? `${bubblesById[votersModal.bubbleId]?.name || 'Bubble'} — ${
                votersModal.side === 'for' ? 'For Voters' : 'Against Voters'
              }`
            : 'Voters'
        }
        subtitle={
          votersModal?.side === 'for'
            ? 'Users who voted For this Bubble'
            : 'Users who voted Against this Bubble'
        }
        maxWidthClass="md:max-w-md"
      >
        {votersModal && (() => {
          const stats = getBubbleVoteStats(votersModal.bubbleId);
          const list = votersModal.side === 'for' ? stats.forVoters : stats.againstVoters;
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 rounded-2xl border border-hubble-purpleBorder/80 bg-[#FBF9FF] p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80">
                <button
                  type="button"
                  onClick={() => setVotersModal({ ...votersModal, side: 'for' })}
                  className={`focus-ring rounded-xl py-2 text-xs font-bold transition-all ${
                    votersModal.side === 'for'
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'text-hubble-textPrimary dark:text-cosmic-accent'
                  }`}
                >
                  For ({stats.forVoters.length})
                </button>
                <button
                  type="button"
                  onClick={() => setVotersModal({ ...votersModal, side: 'against' })}
                  className={`focus-ring rounded-xl py-2 text-xs font-bold transition-all ${
                    votersModal.side === 'against'
                      ? 'bg-rose-500 text-white shadow-xs'
                      : 'text-hubble-textPrimary dark:text-cosmic-accent'
                  }`}
                >
                  Against ({stats.againstVoters.length})
                </button>
              </div>

              {list.length === 0 ? (
                <p className="py-6 text-center text-xs font-medium text-hubble-textMuted dark:text-cosmic-muted">
                  No users have voted {votersModal.side === 'for' ? 'For' : 'Against'} this Bubble yet.
                </p>
              ) : (
                <ul className="max-h-72 divide-y divide-hubble-purpleBorder/50 overflow-y-auto pr-1 dark:divide-cosmic-border">
                  {list.map((voter) => (
                    <li key={voter.userId || voter.name} className="py-2 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => {
                          setVotersModal(null);
                          navigate(
                            getUserProfilePath(
                              {
                                id: voter.userId,
                                name: voter.name,
                                handle: voter.handle,
                              },
                              userDirectory,
                              currentUser
                            )
                          );
                        }}
                        className="focus-ring group flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition hover:bg-hubble-purpleBg/60 dark:hover:bg-cosmic-elevated"
                      >
                        <Avatar
                          src={voter.avatar}
                          name={voter.name}
                          size="sm"
                          shape="rounded-square"
                          ring
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                            {voter.name}
                          </p>
                          <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                            {voter.handle}
                          </p>
                        </div>
                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-hubble-textMuted dark:text-cosmic-muted"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })()}
      </AdaptiveModal>

      {/* Tab 3: Bubbles Group Chats (Independent from DMs) */}
      {activeTab === 'group-chats' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <h2 className="font-display text-base font-bold text-hubble-brandDeep dark:text-white">
                Bubbles Group Chats
              </h2>
              <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                Community group conversations inside Bubbles
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                if (guardGuestWrite()) return;
                setCreateGroupOpen(true);
              }}
            >
              + New Group
            </Button>
          </div>

          {groupChats.length === 0 ? (
            <EmptyState
              icon={<Users className="h-7 w-7" />}
              title="No Bubbles group chats yet"
              description="Create a group chat for your Bubble community to start discussing together."
              actionLabel="+ Create Group Chat"
              onAction={() => {
                if (guardGuestWrite()) return;
                setCreateGroupOpen(true);
              }}
            />
          ) : (
            groupChats.map((chat) => {
              const latestMsg =
                Array.isArray(chat.messages) && chat.messages.length > 0
                  ? chat.messages[chat.messages.length - 1]
                  : null;
              const previewText = latestMsg
                ? latestMsg.sender === 'user'
                  ? `You: ${latestMsg.text || (latestMsg.mediaUri ? (latestMsg.isVideo ? 'Video' : 'Photo') : 'Sticker')}`
                  : `${latestMsg.senderName ? `${latestMsg.senderName}: ` : ''}${latestMsg.text || (latestMsg.mediaUri ? 'Media' : 'Sticker')}`
                : chat.lastMessage || 'No messages yet';
              const timestamp = latestMsg?.time || chat.time || '';
              const memberCount = Array.isArray(chat.members) ? chat.members.length : 0;

              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => navigate(`/bubbles/group/${encodeURIComponent(chat.id)}`)}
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
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-display text-sm font-bold text-hubble-brandDeep dark:text-white">
                        {chat.name}
                      </p>
                      {chat.communityName && <Badge variant="purple">{chat.communityName}</Badge>}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                      {previewText}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold text-hubble-textMuted/80 dark:text-cosmic-muted">
                      {memberCount} {memberCount === 1 ? 'member' : 'members'}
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

      {/* Create Bubbles Group Chat Modal */}
      <AdaptiveModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        title="New Bubbles Group Chat"
        subtitle="Create a group conversation inside Bubbles"
        maxWidthClass="md:max-w-md"
      >
        <form onSubmit={handleCreateBubbleGroupChat} className="space-y-4">
          <Input
            label="Group Name"
            placeholder="e.g., Indie Makers Lounge"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="bubble-group-community"
              className="block text-xs font-bold text-hubble-textPrimary dark:text-white"
            >
              Link to a Bubble (optional)
            </label>
            <select
              id="bubble-group-community"
              value={newGroupCommunityId}
              onChange={(e) => setNewGroupCommunityId(e.target.value)}
              className="focus-ring w-full rounded-2xl border border-hubble-purpleBorder bg-hubble-inputBg px-3.5 py-2.5 text-sm text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
            >
              <option value="">General Bubbles Group</option>
              {bubbles.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-hubble-textPrimary dark:text-white">
              Add Members
            </p>
            {directoryMembersForGroup.length === 0 ? (
              <p className="rounded-xl bg-hubble-purpleBg/50 p-3 text-center text-xs text-hubble-textMuted dark:bg-cosmic-elevated dark:text-cosmic-muted">
                No other users found yet. You can add members anytime.
              </p>
            ) : (
              <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {directoryMembersForGroup.map((user) => {
                  const key = user.id || user.name;
                  const isSelected = Boolean(selectedGroupMembers[key]);
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedGroupMembers((prev) => ({
                            ...prev,
                            [key]: !prev[key],
                          }))
                        }
                        className={`focus-ring flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                          isSelected
                            ? 'bg-hubble-purpleBg ring-1 ring-hubble-primary/40 dark:bg-cosmic-elevated'
                            : 'hover:bg-hubble-purpleBg/50 dark:hover:bg-cosmic-elevated/60'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar
                            src={user.avatar}
                            name={user.name}
                            size="xs"
                            shape="rounded-square"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
                              {user.name}
                            </p>
                            <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                              {user.handle}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? 'border-transparent bg-hubble-gradient text-white'
                              : 'border-hubble-purpleBorder dark:border-cosmic-border'
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCreateGroupOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={creatingGroup}>
              Create Group
            </Button>
          </div>
        </form>
      </AdaptiveModal>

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
