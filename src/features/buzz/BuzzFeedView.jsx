import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  MoreVertical,
  Repeat2,
  Send,
} from 'lucide-react';
import mascotImg from '@/assets/mascot.png';
import { MOCK_SUGGESTED_USERS } from '@/mocks';
import { postService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { Avatar } from '@/components/ui';
import { formatCompactCount, getExactCommentCount } from '@/utils/format';
import { getUserProfilePath } from '@/utils/profileNav';
import { getDynamicHubberCount } from '@/utils/hubCounts';
import { resolveLiveAuthor } from '@/utils/authorProfile';

function renderCaptionWithHashtags(caption = '', tags = []) {
  const existingText = caption.trim();
  const missingTags = (tags || []).filter(
    (t) => !existingText.toLowerCase().includes(t.toLowerCase())
  );
  const fullText = missingTags.length > 0 ? `${existingText} ${missingTags.join(' ')}` : existingText;

  return fullText.split(/(#[A-Za-z0-9_]+)/g).map((part, idx) =>
    part.startsWith('#') ? (
      <span
        key={idx}
        className="font-semibold text-hubble-primary dark:text-cosmic-accent"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

const EMPTY_OBJECT = Object.freeze({});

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
  const followedAuthors = rawFollowedAuthors || EMPTY_OBJECT;
  const hubbedByUsers = rawHubbedByUsers || [];
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const relState = { currentUser, followedAuthors, hubbedByUsers };

  const [pendingHub, setPendingHub] = useState({});
  const suggestedScrollRef = useRef(null);

  useEffect(() => {
    const el = suggestedScrollRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) {
        e.preventDefault();
        el.scrollBy({ left: e.deltaY, behavior: 'auto' });
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handleScrollSuggested = (direction) => {
    const el = suggestedScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 220, behavior: 'smooth' });
  };

  const resolveAuthorProfileId = (post) => {
    if (post?.authorId) return post.authorId;
    if (post?.isUserCreated && currentUser?.id) return currentUser.id;
    const byName = userDirectory[post?.authorName];
    if (byName?.id) return byName.id;
    const cleanHandle = (post?.handle || '').replace(/^@/, '').toLowerCase();
    if (cleanHandle) {
      const byHandle = Object.values(userDirectory).find(
        (u) => (u?.handle || '').replace(/^@/, '').toLowerCase() === cleanHandle
      );
      if (byHandle?.id) return byHandle.id;
    }
    return post?.authorName;
  };

  const handleToggleHub = async (user) => {
    if (!user?.name || pendingHub[user.name]) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to Hub creators.');
      return;
    }
    setPendingHub((prev) => ({ ...prev, [user.name]: true }));
    try {
      await postService.toggleFollow(user.name, {
        id: user.id,
        handle: user.handle,
        avatar: user.avatar,
        isVerified: user.isVerified,
        roleBadge: user.roleBadge,
        joinedDate: user.joinedDate,
      });
    } catch {
      showToast('Could not update Hub status', 'error');
    } finally {
      setPendingHub((prev) => ({ ...prev, [user.name]: false }));
    }
  };

  const renderBuzzPost = (post) => {
    const isLiked = Boolean(likedPosts[post.id]);
    const isBuzzed = Boolean(buzzedPosts[post.id]);
    const isSaved = Boolean(savedPostIds[post.id]);
    const viewsCount = (post.likesCount || 0) * 3 + (post.buzzesCount || 0) * 2 + 1200;
    const authorProfileId = resolveAuthorProfileId(post);
    const handleOpenAuthorProfile = (e) => {
      e.stopPropagation();
      navigate(`/profile/${encodeURIComponent(authorProfileId)}`);
    };

    const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);

    return (
      <article
        key={post.id}
        className="border-b border-hubble-purpleBorder/60 bg-white px-4 py-3.5 transition-colors hover:bg-hubble-purpleBg/25 dark:border-cosmic-border dark:bg-cosmic-surface/95 dark:hover:bg-cosmic-elevated/40"
      >
        <div className="flex items-start gap-3">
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
            {/* Author Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-baseline gap-1.5">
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
              </div>
              <button
                type="button"
                aria-label="Post options"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onOpenMenu) {
                    onOpenMenu(post.id);
                  } else {
                    onOpenShare(post.id);
                  }
                }}
                className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
              >
                <MoreVertical className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Buzz Text with Highlighted Hashtags */}
            <p className="mt-1 text-sm leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
              {renderCaptionWithHashtags(post.caption, post.tags)}
            </p>

            {/* Bottom Engagement Row */}
            <div className="mt-3 flex items-center justify-between gap-2 text-xs font-semibold text-hubble-textMuted dark:text-cosmic-muted">
              <button
                type="button"
                onClick={() => onOpenComments(post.id)}
                className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{getExactCommentCount(post)}</span>
              </button>

              <button
                type="button"
                onClick={() => onBuzzPost(post.id)}
                className={`focus-ring inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-hubble-purpleBg dark:hover:bg-cosmic-elevated ${
                  isBuzzed
                    ? 'text-hubble-primary dark:text-cosmic-accent'
                    : 'hover:text-hubble-primary dark:hover:text-cosmic-accent'
                }`}
              >
                <Repeat2 className="h-4 w-4" />
                <span>{formatCompactCount(post.buzzesCount || 0)}</span>
              </button>

              <button
                type="button"
                onClick={() => onLikePost(post.id)}
                className={`focus-ring inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-hubble-purpleBg dark:hover:bg-cosmic-elevated ${
                  isLiked ? 'text-[#FF3B8A]' : 'hover:text-[#FF3B8A]'
                }`}
              >
                <Heart
                  className={isLiked ? 'h-4 w-4 fill-[#FF3B8A] text-[#FF3B8A]' : 'h-4 w-4'}
                />
                <span>{formatCompactCount(post.likesCount || 0)}</span>
              </button>

              <span className="inline-flex items-center gap-1.5 px-1.5 py-1">
                <BarChart2 className="h-4 w-4" />
                <span>{formatCompactCount(viewsCount)}</span>
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={isSaved ? 'Remove bookmark' : 'Bookmark Buzz'}
                  onClick={() => onSavePost(post.id)}
                  className={`focus-ring flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-hubble-purpleBg dark:hover:bg-cosmic-elevated ${
                    isSaved ? 'text-hubble-primary dark:text-cosmic-accent' : ''
                  }`}
                >
                  <Bookmark className={isSaved ? 'h-4 w-4 fill-current' : 'h-4 w-4'} />
                </button>
                <button
                  type="button"
                  aria-label="Share Buzz"
                  onClick={() => onOpenShare(post.id)}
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

  const firstPost = posts[0] || null;
  const remainingPosts = posts.slice(1);

  return (
    <div className="hubble-card overflow-hidden">
      {/* First Buzz Post */}
      {firstPost && renderBuzzPost(firstPost)}

      {/* Inline Suggested for You Horizontal Carousel */}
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
                  <Avatar
                    src={user.avatar}
                    name={user.name}
                    size="md"
                    shape="rounded-square"
                    ring
                  />
                  <p className="mt-2 w-full truncate text-xs font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                    {user.name}
                  </p>
                </button>
                <p className="mt-0.5 w-full truncate text-[10px] font-medium text-hubble-textMuted dark:text-cosmic-muted">
                  {hubbersLabel}
                </p>
                <button
                  type="button"
                  disabled={Boolean(pendingHub[user.name])}
                  onClick={() => handleToggleHub(user)}
                  className={`focus-ring mt-2.5 w-full rounded-full py-1 text-xs font-bold transition-all active:scale-95 ${
                    isHubbed
                      ? 'border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                      : 'bg-hubble-gradient text-white shadow-hubble-sm hover:brightness-105'
                  }`}
                >
                  {isHubbed ? 'Hubbed' : 'Hub'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Remaining Buzz Posts */}
      {remainingPosts.map((post) => renderBuzzPost(post))}

      {/* "You're all caught up" Footer */}
      <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
        <img
          src={mascotImg}
          alt="HiHubble mascot"
          className="h-14 w-14 object-contain"
          loading="lazy"
        />
        <p className="mt-2 font-display text-sm font-bold text-hubble-textPrimary dark:text-white">
          You&apos;re all caught up
        </p>
        <p className="mt-0.5 text-xs text-hubble-textMuted dark:text-cosmic-muted">
          You&apos;ve seen all the latest Buzz posts
        </p>
      </div>
    </div>
  );
}
