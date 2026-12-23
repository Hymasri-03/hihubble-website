import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Flame,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  MoreVertical,
  Sparkles,
  UserCheck,
  UserPlus,
  Zap,
} from 'lucide-react';
import { postService, profileService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import {
  AdaptiveModal,
  Avatar,
  Badge,
  Button,
  EmptyState,
  FeedCardSkeleton,
} from '@/components/ui';
import { MusicBadge } from '@/features/music';
import { PostOptionsMenuModal } from '@/features/posts/PostOptionsMenuModal';
import { formatCompactCount, getExactCommentCount } from '@/utils/format';
import {
  getDynamicHubCount,
  getDynamicHubberCount,
  getUserHubbedByNames,
  getUserHubbingNames,
} from '@/utils/hubCounts';
import { resolveLiveAuthor } from '@/utils/authorProfile';
import { goBack } from '@/utils/navigation';

const FALLBACK_COVERS = [
  'https://images.unsplash.com/photo-1534447677768-be9c29b29330?q=80&w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1514565131-fce0801e5785?q=80&w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?q=80&w=1200&auto=format&fit=crop',
];

function pickCoverForUser(user, userPosts) {
  if (user?.coverUrl) return user.coverUrl;
  const postWithImg = userPosts.find((p) => p?.mediaUri);
  if (postWithImg?.mediaUri) return postWithImg.mediaUri;
  const hash = (user?.id || user?.name || '')
    .split('')
    .reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return FALLBACK_COVERS[hash % FALLBACK_COVERS.length];
}

const EMPTY_OBJECT = Object.freeze({});

export default function UserProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const rawFollowedAuthors = useAppStore((s) => s.followedAuthors);
  const rawHubbedByUsers = useAppStore((s) => s.hubbedByUsers);
  const rawHiddenPostIds = useAppStore((s) => s.hiddenPostIds);
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const followedAuthors = rawFollowedAuthors || EMPTY_OBJECT;
  const hubbedByUsers = rawHubbedByUsers || [];
  const hiddenPostIds = rawHiddenPostIds || EMPTY_OBJECT;
  const rawStorePosts = useAppStore((s) => s.posts);
  const storePosts = rawStorePosts || [];
  const storePostsLength = storePosts.length;

  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState(null);
  const [activeTab, setActiveTab] = useState('posts');
  const [pendingFollow, setPendingFollow] = useState({});
  const [listModalOpen, setListModalOpen] = useState(false);
  const [listModalTab, setListModalTab] = useState('hub');
  const [menuPost, setMenuPost] = useState(null);

  // Reset & fetch fresh profile data whenever userId changes so stale user data never flashes
  useEffect(() => {
    let active = true;
    setLoading(true);
    setProfileData(null);
    setActiveTab('posts');
    setListModalOpen(false);

    profileService
      .getProfileById(userId)
      .then((result) => {
        if (!active) return;
        setProfileData(result);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setProfileData(null);
        setLoading(false);
        showToast('Could not load user profile', 'error');
      });

    return () => {
      active = false;
    };
  }, [userId, storePostsLength, showToast]);

  const handleToggleFollowUser = async (targetUser) => {
    if (!targetUser?.name || pendingFollow[targetUser.name]) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to connect with creators.');
      return;
    }

    setPendingFollow((prev) => ({ ...prev, [targetUser.name]: true }));
    try {
      await postService.toggleFollow(targetUser.name, {
        id: targetUser.id,
        handle: targetUser.handle,
        avatar: targetUser.avatar,
        isVerified: targetUser.isVerified,
        roleBadge: targetUser.roleBadge,
        joinedDate: targetUser.joinedDate,
      });
    } catch {
      showToast('Could not update connection right now', 'error');
    } finally {
      setPendingFollow((prev) => ({ ...prev, [targetUser.name]: false }));
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => goBack(navigate, '/')}
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-hubble-purpleBorder bg-white px-3.5 py-2 text-xs font-bold text-hubble-textPrimary shadow-2xs hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>
        <FeedCardSkeleton />
        <FeedCardSkeleton />
      </div>
    );
  }

  if (!profileData?.profile) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => goBack(navigate, '/')}
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-hubble-purpleBorder bg-white px-3.5 py-2 text-xs font-bold text-hubble-textPrimary shadow-2xs hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>
        <EmptyState
          icon={<Sparkles className="h-7 w-7" />}
          title="Profile not found"
          description="We couldn't find an account matching that user ID."
          actionLabel="Back to Search"
          onAction={() => navigate('/search')}
        />
      </div>
    );
  }

  const { profile: user, posts: userPosts, buzzPosts: userBuzzPosts } = profileData;

  const relState = { currentUser, followedAuthors, hubbedByUsers };
  const isConnected = Boolean(followedAuthors[user.name]);
  const coverUrl = pickCoverForUser(user, userPosts);
  const bioText =
    user.bio ||
    `${user.roleBadge || 'Hubber on Hi-Hubble'} · Sharing moments, ideas, and cosmic vibes across HiHubble.`;

  const resolveMemberCard = (memberName) => {
    if (currentUser?.name && currentUser.name.toLowerCase() === memberName.toLowerCase()) {
      return {
        id: currentUser.id,
        name: currentUser.name,
        handle: currentUser.handle,
        avatar: currentUser.avatarUrl,
        isCurrentUser: true,
      };
    }
    const rec = userDirectory[memberName];
    return (
      rec || {
        id: `usr_${memberName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        name: memberName,
        handle: `@${memberName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
        avatar: '',
      }
    );
  };

  const liveHubbingUsers = getUserHubbingNames(user.name, relState).map(resolveMemberCard);
  const liveHubbedUsers = getUserHubbedByNames(user.name, relState).map(resolveMemberCard);
  const hubbingCount = getDynamicHubCount(user.name, relState);
  const hubbedCount = getDynamicHubberCount(user.name, relState);

  const displayedPosts = (activeTab === 'buzz' ? userBuzzPosts : userPosts).filter(
    (p) => !hiddenPostIds[p.id]
  );

  const userBuzzReplies = storePosts
    .filter((p) => p?.isTrendingBuzz && !hiddenPostIds[p.id])
    .flatMap((p) =>
      (p.comments || [])
        .filter((c) => {
          const cAuthor = resolveLiveAuthor(c, currentUser, userDirectory);
          return (
            (user.id && cAuthor.id && cAuthor.id.toLowerCase() === user.id.toLowerCase()) ||
            (user.name && cAuthor.name.toLowerCase() === user.name.toLowerCase())
          );
        })
        .map((c) => ({
          ...c,
          parentPostCaption: p.caption,
          parentPostAuthor: resolveLiveAuthor(p, currentUser, userDirectory).name,
        }))
    );
  const activeModalUsers = listModalTab === 'hubs' ? liveHubbingUsers : liveHubbedUsers;

  return (
    <div className="space-y-4">
      {/* Back to Previous Search Results */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => goBack(navigate, '/')}
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-hubble-purpleBorder bg-white px-3.5 py-2 text-xs font-bold text-hubble-textPrimary shadow-2xs transition hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {user.isCurrentUser && (
          <Button size="sm" variant="secondary" onClick={() => navigate('/profile')}>
            Manage My Profile
          </Button>
        )}
      </div>

      {/* Public Profile Card */}
      <section
        className="hubble-card overflow-visible"
        style={{ position: 'relative', isolation: 'isolate' }}
      >
        {/* Profile Banner */}
        <div
          className="h-36 w-full overflow-hidden rounded-t-3xl bg-hubble-brand-gradient sm:h-44"
          style={{ position: 'relative', zIndex: 1 }}
        >
          <img
            src={coverUrl}
            alt={`${user.name}'s profile banner`}
            className="block h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        </div>

        {/* Profile Info */}
        <div
          className="flex flex-col px-5 pb-5"
          style={{ position: 'relative', zIndex: 10 }}
        >
          <div
            className="flex flex-wrap items-end justify-between gap-3"
            style={{ position: 'relative', zIndex: 20, marginTop: '-40px' }}
          >
            <div
              className="shrink-0 rounded-2xl bg-white p-1.5 shadow-hubble dark:bg-cosmic-surface"
              style={{ position: 'relative', zIndex: 30 }}
            >
              <Avatar
                src={user.avatar}
                name={user.name}
                size="xl"
                shape="rounded-square"
                ring
              />
            </div>

            {!user.isCurrentUser && (
              <div className="pt-12 sm:pb-1 sm:pt-0">
                <Button
                  size="sm"
                  variant={isConnected ? 'secondary' : 'primary'}
                  loading={Boolean(pendingFollow[user.name])}
                  leftIcon={
                    isConnected ? (
                      <UserCheck className="h-4 w-4" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )
                  }
                  onClick={() => handleToggleFollowUser(user)}
                >
                  {isConnected ? 'Hubbers' : 'Hub'}
                </Button>
              </div>
            )}
          </div>

          <div className="mt-3 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="font-display text-xl font-bold text-hubble-textPrimary dark:text-white">
                {user.name}
              </h1>
              {user.isVerified && (
                <CheckCircle2
                  className="h-4 w-4 text-hubble-brandDeep dark:text-cosmic-accent"
                  aria-label="Verified creator"
                />
              )}
              {user.roleBadge && <Badge variant="purple">{user.roleBadge}</Badge>}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-hubble-textMuted dark:text-cosmic-muted">
              <span className="font-semibold">{user.handle}</span>
              <span>·</span>
              <span className="rounded-md bg-hubble-purpleBg px-1.5 py-0.5 font-mono text-[11px] text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
                ID: {user.id}
              </span>
              {user.joinedDate && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    {user.joinedDate}
                  </span>
                </>
              )}
            </div>

            <p className="pt-1 text-sm leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
              {bioText}
            </p>
          </div>

          {/* Clickable Posts / Hubbers (Followers) / Hubs (Following) Stats */}
          <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-2xl border border-hubble-purpleBorder/70 bg-hubble-purpleBg/55 p-2 text-center dark:border-cosmic-border dark:bg-cosmic-elevated/60">
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              className="focus-ring rounded-xl py-1.5 transition hover:bg-white/70 dark:hover:bg-cosmic-surface/70"
            >
              <p className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                {formatCompactCount(userPosts.length)}
              </p>
              <p className="text-[11px] font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                Posts
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setListModalTab('hub');
                setListModalOpen(true);
              }}
              className="focus-ring rounded-xl py-1.5 transition hover:bg-white/70 dark:hover:bg-cosmic-surface/70"
            >
              <p className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                {hubbedCount}
              </p>
              <p className="text-[11px] font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                Hubbers
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setListModalTab('hubs');
                setListModalOpen(true);
              }}
              className="focus-ring rounded-xl py-1.5 transition hover:bg-white/70 dark:hover:bg-cosmic-surface/70"
            >
              <p className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                {hubbingCount}
              </p>
              <p className="text-[11px] font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                Hubs
              </p>
            </button>
          </div>

          {/* Posts & Buzz Tabs */}
          <div
            role="tablist"
            aria-label="User profile tabs"
            className="mt-4 flex items-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg/80 p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'posts'}
              onClick={() => setActiveTab('posts')}
              className={`focus-ring flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                activeTab === 'posts'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary hover:text-hubble-brandDeep dark:text-cosmic-accent'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Posts ({userPosts.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'buzz'}
              onClick={() => setActiveTab('buzz')}
              className={`focus-ring flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                activeTab === 'buzz'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary hover:text-hubble-brandDeep dark:text-cosmic-accent'
              }`}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Buzz ({userBuzzPosts.length + userBuzzReplies.length})
            </button>
          </div>
        </div>
      </section>

      {/* Posts / Buzz Feed */}
      {displayedPosts.length === 0 && (activeTab !== 'buzz' || userBuzzReplies.length === 0) ? (
        <EmptyState
          icon={
            activeTab === 'buzz' ? (
              <Flame className="h-7 w-7" />
            ) : (
              <ImageIcon className="h-7 w-7" />
            )
          }
          title={activeTab === 'buzz' ? 'No Buzz posts or replies yet' : 'No posts shared yet'}
          description={`${user.name} hasn't shared any ${activeTab === 'buzz' ? 'Buzz posts or replies' : 'posts'} yet.`}
        />
      ) : (
        <div className="space-y-3">
          {activeTab === 'buzz' && userBuzzReplies.length > 0 && (
            <section className="hubble-card space-y-2.5 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-hubble-textMuted dark:text-cosmic-muted">
                Buzz Replies ({userBuzzReplies.length})
              </p>
              {userBuzzReplies.map((reply) => (
                <div
                  key={reply.id}
                  className="rounded-2xl border border-hubble-purpleBorder/60 bg-hubble-purpleBg/45 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60"
                >
                  <p className="text-[11px] font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                    Replied to {reply.parentPostAuthor} · {reply.timeAgo}
                  </p>
                  <p className="mt-1 text-sm text-hubble-textPrimary dark:text-white">
                    {reply.text}
                  </p>
                </div>
              ))}
            </section>
          )}
          {displayedPosts.map((post) => {
            const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
            return (
            <article key={post.id} className="hubble-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar
                    src={liveAuthor.avatar || user.avatar}
                    name={liveAuthor.name}
                    size="sm"
                    shape="rounded-square"
                    ring
                  />
                  <div>
                    <p className="text-sm font-bold text-hubble-textPrimary dark:text-white">
                      {liveAuthor.name}
                    </p>
                    <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                      {liveAuthor.handle} · {post.timeAgo}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {post.isTrendingBuzz && <Badge variant="pink">Trending Buzz</Badge>}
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
              </div>

              <p className="text-sm text-hubble-textBody dark:text-cosmic-muted">{post.caption}</p>

              {post.mediaUri && (
                <div className="overflow-hidden rounded-2xl border border-hubble-purpleBorder/60 dark:border-cosmic-border">
                  {post.isVideo && post.videoUrl ? (
                    <video
                      src={post.videoUrl}
                      poster={post.mediaUri}
                      controls
                      playsInline
                      muted
                      className="max-h-80 w-full object-cover"
                    />
                  ) : (
                    <img
                      src={post.mediaUri}
                      alt={post.caption}
                      loading="lazy"
                      className="max-h-80 w-full object-cover"
                    />
                  )}
                </div>
              )}

              {post.music && (
                <MusicBadge
                  variant="post"
                  contextId={`user-profile-${post.id}`}
                  music={post.music}
                />
              )}

              <div className="flex items-center gap-4 border-t border-hubble-purpleBorder/60 pt-2.5 text-xs font-semibold text-hubble-textMuted dark:border-cosmic-border dark:text-cosmic-muted">
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5 text-hubble-accentPink" />
                  {formatCompactCount(post.likesCount || 0)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                  {formatCompactCount(post.buzzesCount || 0)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
                  {getExactCommentCount(post)}
                </span>
              </div>
            </article>
            );
          })}
        </div>
      )}

      {/* Hubbers (Followers) & Hubs (Following) User List Modal */}
      <AdaptiveModal
        open={listModalOpen}
        onClose={() => setListModalOpen(false)}
        title={
          listModalTab === 'hubs'
            ? `${user.name}'s Hubs (${hubbingCount})`
            : `${user.name}'s Hubbers (${hubbedCount})`
        }
        subtitle={
          listModalTab === 'hubs'
            ? `People ${user.name} follows`
            : `People who follow ${user.name}`
        }
        maxWidthClass="md:max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg p-1 dark:border-cosmic-border dark:bg-cosmic-elevated">
            <button
              type="button"
              onClick={() => setListModalTab('hub')}
              className={`focus-ring flex-1 rounded-full py-1.5 text-xs font-bold transition ${
                listModalTab === 'hub'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary dark:text-cosmic-accent'
              }`}
            >
              Hubbers ({hubbedCount})
            </button>
            <button
              type="button"
              onClick={() => setListModalTab('hubs')}
              className={`focus-ring flex-1 rounded-full py-1.5 text-xs font-bold transition ${
                listModalTab === 'hubs'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary dark:text-cosmic-accent'
              }`}
            >
              Hubs ({hubbingCount})
            </button>
          </div>

          {activeModalUsers.length === 0 ? (
            <p className="py-6 text-center text-xs text-hubble-textMuted dark:text-cosmic-muted">
              {listModalTab === 'hubs' ? 'Not following anyone yet.' : 'No Hubbers yet.'}
            </p>
          ) : (
            <ul className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {activeModalUsers.map((member) => {
                const memberConnected = Boolean(followedAuthors[member.name]);
                return (
                  <li key={member.id} className="flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setListModalOpen(false);
                        navigate(`/profile/${encodeURIComponent(member.id)}`);
                      }}
                      className="focus-ring flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1 text-left hover:bg-hubble-purpleBg/60 dark:hover:bg-cosmic-elevated"
                    >
                      <Avatar
                        src={member.avatar}
                        name={member.name}
                        size="sm"
                        shape="rounded-square"
                        ring
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                          {member.name}
                        </p>
                        <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                          {member.handle}
                        </p>
                      </div>
                    </button>
                    {!member.isCurrentUser && (
                      <Button
                        size="sm"
                        variant={memberConnected ? 'secondary' : 'primary'}
                        loading={Boolean(pendingFollow[member.name])}
                        onClick={() => handleToggleFollowUser(member)}
                      >
                        {memberConnected ? 'Hubbers' : 'Hub'}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </AdaptiveModal>
      {/* Three-Dots Post Options Popup Menu */}
      <PostOptionsMenuModal post={menuPost} onClose={() => setMenuPost(null)} />
    </div>
  );
}
