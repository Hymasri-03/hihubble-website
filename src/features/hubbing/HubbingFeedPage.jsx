import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  Film,
  Heart,
  MessageCircle,
  Music,
  Play,
  Send,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { hubclipService, postService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Avatar, Button, EmptyState, Input } from '@/components/ui';
import { ShareHubModal } from '@/features/share/ShareHubModal';
import { formatCompactCount, getExactCommentCount } from '@/utils/format';
import { getUserProfilePath } from '@/utils/profileNav';
import { resolveLiveAuthor } from '@/utils/authorProfile';

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});
const LONG_PRESS_MS = 420;
const MOVE_CANCEL_PX = 8;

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

/**
 * Stable, flicker-free action button that:
 * - Executes `onAction` cleanly on normal click/tap with zero blinking or jumping.
 * - Activates smooth dragging ONLY after a deliberate long press (420ms).
 * - Suppresses `onAction` when the user drags so releasing never misfires the action.
 * - Clamps dragged positions inside the Hubbing video card.
 */
function DraggableActionIcon({
  id,
  offset = { x: 0, y: 0 },
  onCommitOffset,
  onAction,
  ariaLabel,
  className = '',
  children,
}) {
  const buttonRef = useRef(null);
  const timerRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
    currentX: 0,
    currentY: 0,
    bounds: null,
  });
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [liveOffset, setLiveOffset] = useState(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const clearLongPressTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();

    suppressClickRef.current = false;
    clearLongPressTimer();

    const baseX = offset?.x || 0;
    const baseY = offset?.y || 0;
    const el = buttonRef.current;

    let bounds = null;
    if (el) {
      const cardEl = el.closest('[data-hubbing-card]');
      if (cardEl) {
        const cardRect = cardEl.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        bounds = {
          minX: cardRect.left + 8 - (elRect.left - baseX),
          maxX: cardRect.right - 8 - (elRect.right - baseX),
          minY: cardRect.top + 8 - (elRect.top - baseY),
          maxY: cardRect.bottom - 8 - (elRect.bottom - baseY),
        };
      }
    }

    dragStateRef.current = {
      active: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX,
      baseY,
      currentX: baseX,
      currentY: baseY,
      bounds,
    };

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const state = dragStateRef.current;
      state.active = true;
      suppressClickRef.current = true;
      setIsDragging(true);
      setLiveOffset({ x: state.baseX, y: state.baseY });

      if (el && typeof el.setPointerCapture === 'function') {
        try {
          el.setPointerCapture(state.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable
        }
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(15);
        } catch {
          // Ignore vibration errors
        }
      }
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (e) => {
    const state = dragStateRef.current;
    if (state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    // Cancel pending long-press if user moves before hold completes (e.g. scrolling)
    if (!state.active) {
      if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
        clearLongPressTimer();
      }
      return;
    }

    e.stopPropagation();
    e.preventDefault();

    let nextX = state.baseX + dx;
    let nextY = state.baseY + dy;

    if (state.bounds) {
      nextX = Math.min(Math.max(nextX, state.bounds.minX), state.bounds.maxX);
      nextY = Math.min(Math.max(nextY, state.bounds.minY), state.bounds.maxY);
    }

    state.currentX = nextX;
    state.currentY = nextY;
    setLiveOffset({ x: nextX, y: nextY });
  };

  const finishDrag = (e) => {
    clearLongPressTimer();
    const state = dragStateRef.current;
    if (state.pointerId !== e.pointerId) return;

    const el = buttonRef.current;
    if (state.active) {
      e.stopPropagation();
      if (el && typeof el.releasePointerCapture === 'function') {
        try {
          if (el.hasPointerCapture?.(e.pointerId)) {
            el.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore release errors
        }
      }
      const finalPos = { x: state.currentX, y: state.currentY };
      state.active = false;
      setIsDragging(false);
      setLiveOffset(null);
      onCommitOffset?.(id, finalPos);
    }
    state.pointerId = null;
  };

  const handleClick = (e) => {
    e.stopPropagation();
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      e.preventDefault();
      return;
    }
    onAction?.(e);
  };

  const displayX = liveOffset ? liveOffset.x : offset?.x || 0;
  const displayY = liveOffset ? liveOffset.y : offset?.y || 0;

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={ariaLabel}
      draggable={false}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={handleClick}
      onDragStart={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        transform: `translate3d(${displayX}px, ${displayY}px, 0)`,
        touchAction: isDragging ? 'none' : 'manipulation',
      }}
      className={`select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
        isDragging ? 'z-30 cursor-grabbing' : 'cursor-pointer'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export default function HubbingFeedPage() {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const rawHubClips = useAppStore((s) => s.hubclips);
  const rawLikedClips = useAppStore((s) => s.likedClips);
  const rawSavedClipIds = useAppStore((s) => s.savedClipIds);
  const rawFollowedAuthors = useAppStore((s) => s.followedAuthors);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const storeHubClips = rawHubClips || EMPTY_ARRAY;
  const likedClips = rawLikedClips || EMPTY_OBJECT;
  const savedClipIds = rawSavedClipIds || EMPTY_OBJECT;
  const followedAuthors = rawFollowedAuthors || EMPTY_OBJECT;
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;

  const containerRef = useRef(null);
  const slideRefs = useRef({});
  const videoRefs = useRef({});
  const heartTimerRef = useRef(null);
  const lastTapRef = useRef({ key: null, time: 0 });
  const batchCounterRef = useRef(1);

  const [feedEntries, setFeedEntries] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [manuallyPaused, setManuallyPaused] = useState({});
  const [pendingFollow, setPendingFollow] = useState({});
  const [heartBurst, setHeartBurst] = useState(null);
  const [commentsClipId, setCommentsClipId] = useState(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [shareClipId, setShareClipId] = useState(null);
  const [iconOffsets, setIconOffsets] = useState({});

  const handleCommitIconOffset = useCallback((iconId, pos) => {
    setIconOffsets((prev) => ({ ...prev, [iconId]: pos }));
  }, []);

  const clipsById = useMemo(() => {
    const map = {};
    storeHubClips.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [storeHubClips]);

  // Initialize continuous vertical feed immediately from existing HubClips
  useEffect(() => {
    if (storeHubClips.length === 0) return;
    setFeedEntries((prev) => {
      if (prev.length > 0) return prev;
      return storeHubClips.map((c, idx) => ({
        instanceKey: `batch0_${c.id}_${idx}`,
        clipId: c.id,
      }));
    });
  }, [storeHubClips]);

  // Automatically load additional videos as user approaches the end of the feed
  useEffect(() => {
    if (storeHubClips.length === 0 || feedEntries.length === 0) return;
    if (activeIndex >= feedEntries.length - 2) {
      const batchId = batchCounterRef.current++;
      setFeedEntries((prev) => [
        ...prev,
        ...storeHubClips.map((c, idx) => ({
          instanceKey: `batch${batchId}_${c.id}_${idx}`,
          clipId: c.id,
        })),
      ]);
    }
  }, [activeIndex, feedEntries.length, storeHubClips]);

  // Cleanup heart animation timer
  useEffect(() => {
    return () => {
      if (heartTimerRef.current) clearTimeout(heartTimerRef.current);
    };
  }, []);

  // Track which video slide is currently centered in the viewport
  useEffect(() => {
    const rootEl = containerRef.current;
    if (!rootEl || feedEntries.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.getAttribute('data-index'));
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
            }
          }
        });
      },
      { root: rootEl, threshold: [0.6, 0.85] }
    );

    feedEntries.forEach((_, idx) => {
      const node = slideRefs.current[idx];
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, [feedEntries]);

  // Auto-play the currently visible video and pause all others
  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([idxStr, videoEl]) => {
      if (!videoEl) return;
      const idx = Number(idxStr);
      const entry = feedEntries[idx];
      const isPausedByUser = entry ? Boolean(manuallyPaused[entry.instanceKey]) : false;

      if (idx === activeIndex && !isPausedByUser) {
        videoEl.muted = muted;
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else {
        videoEl.pause();
      }
    });
  }, [activeIndex, muted, manuallyPaused, feedEntries]);

  // Keyboard ArrowUp / ArrowDown support for seamless vertical scrolling
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (commentsClipId || shareClipId) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextNode = slideRefs.current[activeIndex + 1];
        nextNode?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (e.key === 'ArrowUp' && activeIndex > 0) {
        e.preventDefault();
        const prevNode = slideRefs.current[activeIndex - 1];
        prevNode?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, commentsClipId, shareClipId]);

  const guardGuestWrite = useCallback(() => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to interact with HubClips.');
      return true;
    }
    return false;
  }, [session, showToast]);

  const triggerHeartBurst = (instanceKey, source = 'button') => {
    if (heartTimerRef.current) clearTimeout(heartTimerRef.current);
    setHeartBurst({ instanceKey, source, key: Date.now() });
    heartTimerRef.current = setTimeout(() => setHeartBurst(null), 900);
  };

  const resolveAuthorProfileId = (clip) => {
    const byName = userDirectory[clip.author];
    if (byName?.id) return byName.id;
    const cleanHandle = (clip.handle || '').replace(/^@/, '').toLowerCase();
    if (cleanHandle) {
      const byHandle = Object.values(userDirectory).find(
        (u) => (u?.handle || '').replace(/^@/, '').toLowerCase() === cleanHandle
      );
      if (byHandle?.id) return byHandle.id;
    }
    return clip.author;
  };

  const handleToggleLike = useCallback(
    async (clipId) => {
      if (guardGuestWrite()) return;
      await hubclipService.toggleLike(clipId);
    },
    [guardGuestWrite]
  );

  const handleDoubleTapLike = async (clipId, instanceKey) => {
    if (guardGuestWrite()) return;
    triggerHeartBurst(instanceKey, 'doubletap');
    await hubclipService.likeOnce(clipId);
  };

  const handleVideoTap = (clipId, instanceKey, idx) => {
    const now = Date.now();
    const prev = lastTapRef.current;
    if (prev.key === instanceKey && now - prev.time < 280) {
      lastTapRef.current = { key: null, time: 0 };
      handleDoubleTapLike(clipId, instanceKey);
      return;
    }
    lastTapRef.current = { key: instanceKey, time: now };

    const videoEl = videoRefs.current[idx];
    if (!videoEl) return;
    if (videoEl.paused) {
      setManuallyPaused((p) => ({ ...p, [instanceKey]: false }));
      videoEl.play().catch(() => {});
    } else {
      setManuallyPaused((p) => ({ ...p, [instanceKey]: true }));
      videoEl.pause();
    }
  };

  const handleToggleSave = async (clipId) => {
    if (guardGuestWrite()) return;
    await hubclipService.toggleSave(clipId);
  };

  const handleToggleHub = async (clip) => {
    if (guardGuestWrite()) return;
    if (pendingFollow[clip.author]) return;
    setPendingFollow((prev) => ({ ...prev, [clip.author]: true }));
    try {
      await postService.toggleFollow(clip.author, {
        handle: clip.handle,
        avatar: clip.avatar,
        isVerified: clip.isVerified,
      });
    } finally {
      setPendingFollow((prev) => ({ ...prev, [clip.author]: false }));
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (guardGuestWrite()) return;
    if (!commentsClipId) return;
    const text = commentDraft.trim();
    if (!text) return;

    await hubclipService.addComment(commentsClipId, {
      id: `hc_${Date.now()}`,
      authorId: currentUser?.id,
      isCurrentUser: true,
      authorName: currentUser?.name || 'You',
      authorHandle: currentUser?.handle || '@you',
      authorAvatar: currentUser?.avatarUrl || '',
      text,
      timeAgo: 'Just now',
      likes: 0,
    });
    setCommentDraft('');
  };

  const handleDeleteComment = async (clipId, commentId) => {
    if (guardGuestWrite()) return;
    await hubclipService.deleteComment(clipId, commentId);
  };

  if (storeHubClips.length === 0) {
    return (
      <EmptyState
        icon={<Film className="h-7 w-7" />}
        title="No Hubclips yet."
        description="Share short video clips and let your creativity shine across Hubble!"
        actionLabel="Explore Home"
        onAction={() => navigate('/')}
      />
    );
  }

  const activeCommentsClip = commentsClipId ? clipsById[commentsClipId] || null : null;
  const activeShareClip = shareClipId ? clipsById[shareClipId] || null : null;
  const shareTarget = activeShareClip
    ? {
        id: activeShareClip.id,
        isHubClip: true,
        authorName: activeShareClip.author,
        handle: activeShareClip.handle,
        authorAvatar: activeShareClip.avatar,
        caption: activeShareClip.caption,
        mediaUri: activeShareClip.posterUri,
      }
    : null;

  return (
    <>
      {/* Vertical Scroll-Snap Container (Only Center Column Scrolls; Sidebars Stay Fixed) */}
      <div
        ref={containerRef}
        aria-label="Hubbing vertical video feed"
        className="h-[calc(100dvh-8.5rem)] w-full snap-y snap-mandatory overflow-y-scroll scroll-smooth rounded-3xl scrollbar-none md:h-[calc(100vh-2.5rem)]"
      >
        {feedEntries.map((entry, idx) => {
          const clip = clipsById[entry.clipId];
          if (!clip) return null;

          const isLiked = Boolean(likedClips[clip.id]);
          const isSaved = Boolean(savedClipIds[clip.id]);
          const isHubbed = Boolean(followedAuthors[clip.author]);
          const isPaused = Boolean(manuallyPaused[entry.instanceKey]);
          const authorProfileId = resolveAuthorProfileId(clip);

          return (
            <section
              key={entry.instanceKey}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              data-index={idx}
              className="flex h-full w-full shrink-0 snap-start snap-always items-center justify-center py-0.5"
            >
              <div
                data-hubbing-card
                className="relative h-full w-full max-w-[440px] overflow-hidden rounded-3xl border border-hubble-purpleBorder/80 bg-[#0F0921] shadow-hubble dark:border-cosmic-border dark:shadow-cosmic"
              >
                {/* Full-Height Vertical Video */}
                <video
                  ref={(el) => {
                    videoRefs.current[idx] = el;
                  }}
                  src={clip.videoUri}
                  poster={clip.posterUri}
                  playsInline
                  muted={muted}
                  loop
                  preload={Math.abs(idx - activeIndex) <= 1 ? 'auto' : 'metadata'}
                  onClick={() => handleVideoTap(clip.id, entry.instanceKey, idx)}
                  className="h-full w-full cursor-pointer object-cover"
                />

                {/* Top Gradient & Mute Toggle */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/50 to-transparent" />
                <div className="absolute right-3.5 top-3.5 z-20 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={muted ? 'Unmute video' : 'Mute video'}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMuted((m) => !m);
                    }}
                    className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition hover:bg-black/65"
                  >
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                </div>

                {/* Paused Indicator */}
                {isPaused && (
                  <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm">
                      <Play className="ml-1 h-8 w-8 fill-white" />
                    </span>
                  </div>
                )}

                {/* Double-Tap Love Hearts Burst */}
                {heartBurst?.instanceKey === entry.instanceKey &&
                  heartBurst.source === 'doubletap' && (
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

                {/* Vertical Right-Side Actions: Like, Comment, Share, Save (Long-press to drag) */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-24 right-3 z-20 flex flex-col items-center gap-4"
                >
                  <DraggableActionIcon
                    id="like"
                    offset={iconOffsets.like}
                    onCommitOffset={handleCommitIconOffset}
                    ariaLabel={isLiked ? 'Unlike HubClip' : 'Like HubClip'}
                    onAction={() => handleToggleLike(clip.id)}
                    className="relative flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
                  >
                    <Heart
                      className={
                        isLiked
                          ? 'h-7 w-7 fill-[#EF4444] text-[#EF4444]'
                          : 'h-7 w-7 text-white'
                      }
                      strokeWidth={2}
                    />
                    <span className="text-[11px] font-bold leading-none text-white">
                      {formatCompactCount(clip.likesCount || 0)}
                    </span>
                  </DraggableActionIcon>

                  <DraggableActionIcon
                    id="comment"
                    offset={iconOffsets.comment}
                    onCommitOffset={handleCommitIconOffset}
                    ariaLabel="Open comments"
                    onAction={() => setCommentsClipId(clip.id)}
                    className="flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
                  >
                    <MessageCircle className="h-6 w-6 text-white" strokeWidth={2} />
                    <span className="text-[11px] font-bold leading-none text-white">
                      {getExactCommentCount(clip)}
                    </span>
                  </DraggableActionIcon>

                  <DraggableActionIcon
                    id="share"
                    offset={iconOffsets.share}
                    onCommitOffset={handleCommitIconOffset}
                    ariaLabel="Share HubClip"
                    onAction={() => {
                      setShareClipId(clip.id);
                    }}
                    className="flex flex-col items-center gap-1 rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
                  >
                    <Send className="h-7 w-7 text-white" strokeWidth={2} />
                    <span className="text-[11px] font-bold leading-none text-white">
                      {formatCompactCount(clip.sharesCount || 0)}
                    </span>
                  </DraggableActionIcon>

                  <DraggableActionIcon
                    id="save"
                    offset={iconOffsets.save}
                    onCommitOffset={handleCommitIconOffset}
                    ariaLabel={isSaved ? 'Remove bookmark' : 'Save HubClip'}
                    onAction={() => handleToggleSave(clip.id)}
                    className="flex flex-col items-center rounded-xl p-1 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
                  >
                    <Bookmark
                      className={
                        isSaved ? 'h-7 w-7 fill-white text-white' : 'h-7 w-7 text-white'
                      }
                      strokeWidth={2}
                    />
                  </DraggableActionIcon>
                </div>

                {/* Bottom Creator Info, Caption & Audio Bar */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute inset-x-0 bottom-0 z-10 space-y-2.5 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-4 pr-16 pt-16 text-white"
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/profile/${encodeURIComponent(authorProfileId)}`)}
                      aria-label={`View ${clip.author}'s profile`}
                      className="focus-ring shrink-0 rounded-xl"
                    >
                      <Avatar
                        src={clip.avatar}
                        name={clip.author}
                        size="sm"
                        shape="rounded-square"
                        ring
                      />
                    </button>

                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/profile/${encodeURIComponent(authorProfileId)}`)}
                        className="focus-ring flex items-center gap-1 truncate rounded text-left text-sm font-bold text-white hover:underline"
                      >
                        <span className="truncate">{clip.author}</span>
                        {clip.isVerified && (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-hubble-primaryLight"
                            aria-label="Verified"
                          />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/profile/${encodeURIComponent(authorProfileId)}`)}
                        className="focus-ring block truncate rounded text-xs text-white/80 hover:underline"
                      >
                        {clip.handle}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(pendingFollow[clip.author])}
                      onClick={() => handleToggleHub(clip)}
                      className={`focus-ring ml-1 shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                        isHubbed
                          ? 'border border-white/40 bg-white/15 text-white backdrop-blur-sm hover:bg-white/25'
                          : 'bg-hubble-gradient text-white shadow-sm hover:brightness-110'
                      }`}
                    >
                      {isHubbed ? 'Hubbers' : 'Hub'}
                    </button>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-white/95 drop-shadow sm:text-sm">
                    {clip.caption}
                  </p>

                  <DraggableActionIcon
                    id="music"
                    offset={iconOffsets.music}
                    onCommitOffset={handleCommitIconOffset}
                    ariaLabel={muted ? 'Unmute audio' : 'Mute audio'}
                    onAction={() => setMuted((m) => !m)}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
                  >
                    <Music className="h-3 w-3 shrink-0 text-hubble-primaryLight" aria-hidden="true" />
                    <span className="truncate">
                      {clip.musicTitle}
                      {clip.musicAuthor ? ` · ${clip.musicAuthor}` : ''}
                    </span>
                  </DraggableActionIcon>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* HubClip Comments Modal */}
      <AdaptiveModal
        open={Boolean(activeCommentsClip)}
        onClose={() => {
          setCommentsClipId(null);
          setCommentDraft('');
        }}
        title={`Comments (${getExactCommentCount(activeCommentsClip)})`}
        subtitle={
          activeCommentsClip ? `${activeCommentsClip.author} · ${activeCommentsClip.handle}` : ''
        }
      >
        <div className="space-y-4">
          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {!activeCommentsClip?.comments?.length ? (
              <p className="py-6 text-center text-xs text-hubble-textMuted dark:text-cosmic-muted">
                No comments yet. Be the first to share your thoughts!
              </p>
            ) : (
              activeCommentsClip.comments.map((c) => {
                const liveCommenter = resolveLiveAuthor(c, currentUser, userDirectory);
                const name = liveCommenter.name;
                const avatar = liveCommenter.avatar;
                const openCommenter = () => {
                  const path = getUserProfilePath(
                    { id: liveCommenter.id, name, handle: liveCommenter.handle },
                    userDirectory,
                    currentUser
                  );
                  setCommentsClipId(null);
                  setCommentDraft('');
                  navigate(path);
                };
                return (
                  <div key={c.id} className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={openCommenter}
                      aria-label={`View ${name}'s profile`}
                      className="focus-ring shrink-0 rounded-lg"
                    >
                      <Avatar src={avatar} name={name} size="xs" shape="rounded-square" />
                    </button>
                    <div className="min-w-0 flex-1 rounded-2xl bg-hubble-purpleBg/70 px-3 py-2 dark:bg-cosmic-elevated">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={openCommenter}
                          className="focus-ring truncate rounded text-xs font-bold text-hubble-textPrimary hover:text-hubble-primary hover:underline dark:text-white dark:hover:text-cosmic-accent"
                        >
                          {name}
                        </button>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                            {c.timeAgo}
                          </span>
                          {(c.isCurrentUser ||
                            (currentUser?.id && c.authorId === currentUser.id)) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(activeCommentsClip.id, c.id)}
                              aria-label="Delete comment"
                              className="focus-ring rounded p-0.5 text-hubble-textMuted transition hover:text-rose-600 dark:text-cosmic-muted dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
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

      {/* Share HubClip Modal */}
      <ShareHubModal post={shareTarget} onClose={() => setShareClipId(null)} />
    </>
  );
}
