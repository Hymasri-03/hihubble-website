import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { MusicBadge, stopActiveAudio } from '@/features/music';
import { storyService } from '@/services';
import { useAppStore } from '@/store';
import { getUserProfilePath } from '@/utils/profileNav';

const IMAGE_STORY_DURATION_MS = 5000;

export function StoryViewerModal({ group, groups = [], onSelectGroup, onClose }) {
  const navigate = useNavigate();
  const userDirectory = useAppStore((s) => s.userDirectory || {});
  const currentUser = useAppStore((s) => s.currentUser);
  // Store groupId + index atomically so changing user never renders a stale index frame
  const [cursor, setCursor] = useState({ groupId: null, index: 0 });
  const [progress, setProgress] = useState(0);
  const videoRef = useRef(null);
  const preloadedUrlsRef = useRef(new Set());
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onSelectGroupRef = useRef(onSelectGroup);
  onSelectGroupRef.current = onSelectGroup;

  // Maintain exact StoriesBar order (Your Story first if it has stories, then others with stories)
  const playableGroups = useMemo(() => {
    const safe = Array.isArray(groups) ? groups : [];
    const withStories = safe.filter((g) => g && Array.isArray(g.stories) && g.stories.length > 0);
    const userGroup = withStories.find((g) => g.isCurrentUser);
    const others = withStories.filter((g) => !g.isCurrentUser);
    return userGroup ? [userGroup, ...others] : others;
  }, [groups]);

  const currentGroupIndex = useMemo(() => {
    if (!group) return -1;
    return playableGroups.findIndex((g) => g.id === group.id);
  }, [playableGroups, group]);

  // Synchronous safe index — NEVER out of bounds even on the very first render of a new group
  const index = useMemo(() => {
    if (!group || !group.stories?.length) return 0;
    if (cursor.groupId !== group.id) return 0;
    return Math.min(Math.max(0, cursor.index), group.stories.length - 1);
  }, [group, cursor.groupId, cursor.index]);

  // Keep cursor synced if group was changed externally (e.g. clicked from StoriesBar)
  useEffect(() => {
    if (!group) return;
    setCursor((prev) => (prev.groupId === group.id ? prev : { groupId: group.id, index: 0 }));
    setProgress(0);
  }, [group?.id]);

  // Cleanup audio only when modal closes / unmounts
  useEffect(() => {
    if (!group) {
      stopActiveAudio();
    }
    return () => {
      stopActiveAudio();
    };
  }, [Boolean(group)]);

  const currentStory = group?.stories?.[index] ?? null;

  // Preload upcoming story + next user's first story & avatar so transitions are instantaneous
  useEffect(() => {
    if (!group || !currentStory) return;

    const urlsToPreload = [];
    const nextInSameGroup = group.stories?.[index + 1];
    if (nextInSameGroup && !nextInSameGroup.isVideo && nextInSameGroup.mediaUri) {
      urlsToPreload.push(nextInSameGroup.mediaUri);
    }

    if (currentGroupIndex >= 0 && currentGroupIndex < playableGroups.length - 1) {
      const nextGroup = playableGroups[currentGroupIndex + 1];
      const nextFirstStory = nextGroup?.stories?.[0];
      if (nextFirstStory && !nextFirstStory.isVideo && nextFirstStory.mediaUri) {
        urlsToPreload.push(nextFirstStory.mediaUri);
      }
      if (nextFirstStory?.authorAvatar || nextGroup?.avatar) {
        urlsToPreload.push(nextFirstStory?.authorAvatar || nextGroup.avatar);
      }
    }

    urlsToPreload.forEach((url) => {
      if (!url || preloadedUrlsRef.current.has(url)) return;
      preloadedUrlsRef.current.add(url);
      const img = new Image();
      img.src = url;
    });
  }, [group, currentStory, index, currentGroupIndex, playableGroups]);

  const goNext = useCallback(() => {
    if (!group) return;
    stopActiveAudio();

    if (index < group.stories.length - 1) {
      setCursor({ groupId: group.id, index: index + 1 });
      setProgress(0);
      return;
    }

    // Current user's last story finished -> atomically transition to next user's first story
    if (currentGroupIndex >= 0 && currentGroupIndex < playableGroups.length - 1) {
      const nextGroup = playableGroups[currentGroupIndex + 1];
      if (nextGroup && onSelectGroupRef.current) {
        setCursor({ groupId: nextGroup.id, index: 0 });
        setProgress(0);
        onSelectGroupRef.current(nextGroup);
        return;
      }
    }

    // All users' stories completed -> close viewer cleanly
    onCloseRef.current?.();
  }, [group, index, currentGroupIndex, playableGroups]);

  const goPrev = useCallback(() => {
    if (!group) return;
    stopActiveAudio();

    if (index > 0) {
      setCursor({ groupId: group.id, index: index - 1 });
      setProgress(0);
      return;
    }

    // At first story of current user -> atomically transition to previous user's last story
    if (currentGroupIndex > 0) {
      const prevGroup = playableGroups[currentGroupIndex - 1];
      if (prevGroup && onSelectGroupRef.current) {
        const lastIdx = Math.max(0, prevGroup.stories.length - 1);
        setCursor({ groupId: prevGroup.id, index: lastIdx });
        setProgress(0);
        onSelectGroupRef.current(prevGroup);
      }
    }
  }, [group, index, currentGroupIndex, playableGroups]);

  // Mark story viewed when it becomes active
  useEffect(() => {
    if (!currentStory) return;
    storyService.markViewed(currentStory.id);
    setProgress(0);
  }, [currentStory?.id]);

  // Auto-advance timer & smooth progress bar for image stories
  useEffect(() => {
    if (!group || !currentStory || currentStory.isVideo) return;

    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const pct = Math.min(100, (elapsed / IMAGE_STORY_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsed >= IMAGE_STORY_DURATION_MS) {
        goNext();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [group?.id, currentStory?.id, currentStory?.isVideo, goNext]);

  // Keyboard navigation
  useEffect(() => {
    if (!group) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        stopActiveAudio();
        onCloseRef.current?.();
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [group, goNext, goPrev]);

  if (!group || !currentStory) return null;

  const canGoPrev = index > 0 || currentGroupIndex > 0;
  const canGoNext =
    index < group.stories.length - 1 ||
    (currentGroupIndex >= 0 && currentGroupIndex < playableGroups.length - 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${group.name}'s story`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-cosmic-bg/85 p-3 backdrop-blur-md"
    >
      <div className="relative flex h-[min(86vh,680px)] w-full max-w-[390px] flex-col overflow-hidden rounded-3xl border border-white/15 bg-black shadow-2xl">
        {/* Progress Bars */}
        <div className="absolute left-3 right-3 top-3 z-20 flex gap-1.5">
          {group.stories.map((s, idx) => {
            const fillPct = idx < index ? 100 : idx === index ? progress : 0;
            return (
              <div
                key={s.id}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
              >
                <div
                  className="h-full rounded-full bg-white"
                  style={{ width: `${fillPct}%` }}
                />
              </div>
            );
          })}
        </div>

        {/* Author Header */}
        <div className="absolute left-3 right-3 top-7 z-20 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              const authorName = currentStory.authorName || group.name;
              const targetPath = group.isCurrentUser
                ? '/profile'
                : getUserProfilePath({ name: authorName }, userDirectory, currentUser);
              stopActiveAudio();
              onClose();
              navigate(targetPath);
            }}
            className="focus-ring flex min-w-0 items-center gap-2.5 rounded-xl text-left"
          >
            <Avatar
              src={group.isCurrentUser ? currentUser?.avatarUrl || group.avatar : currentStory.authorAvatar || group.avatar}
              name={group.isCurrentUser ? currentUser?.name || group.name : currentStory.authorName || group.name}
              size="sm"
              shape="rounded-square"
              ring
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white drop-shadow hover:underline">
                {group.isCurrentUser ? currentUser?.name || group.name : currentStory.authorName || group.name}
              </p>
              <p className="text-[11px] text-white/80 drop-shadow">{currentStory.timeAgo}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              stopActiveAudio();
              onClose();
            }}
            aria-label="Close story"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Story Media (keep <img> mounted in place to avoid blank flash between stories) */}
        {currentStory.isVideo ? (
          <video
            ref={videoRef}
            src={currentStory.mediaUri}
            controls
            autoPlay
            playsInline
            muted
            onTimeUpdate={(e) => {
              const vid = e.currentTarget;
              if (vid.duration && Number.isFinite(vid.duration)) {
                setProgress(Math.min(100, (vid.currentTime / vid.duration) * 100));
              }
            }}
            onEnded={goNext}
            className="h-full w-full object-cover"
            style={{
              filter: currentStory.filterCss || undefined,
              transform: currentStory.transformCss || undefined,
            }}
          />
        ) : (
          <img
            src={currentStory.mediaUri}
            alt={currentStory.caption}
            decoding="sync"
            className="h-full w-full object-cover"
            style={{
              filter: currentStory.filterCss || undefined,
              transform: currentStory.transformCss || undefined,
            }}
          />
        )}

        {/* Optional Text Overlay & Stickers from Share HUBBs */}
        {currentStory.textOverlay?.text && (
          <div className="pointer-events-none absolute inset-x-5 top-1/2 z-20 -translate-y-1/2 text-center">
            <span
              className="inline-block rounded-xl bg-black/35 px-3.5 py-1.5 font-display text-lg font-bold drop-shadow-md backdrop-blur-[2px]"
              style={{ color: currentStory.textOverlay.color || '#FFFFFF' }}
            >
              {currentStory.textOverlay.text}
            </span>
          </div>
        )}
        {Array.isArray(currentStory.stickers) && currentStory.stickers.length > 0 && (
          <div className="pointer-events-none absolute right-3 top-20 z-20 flex flex-wrap justify-end gap-1.5">
            {currentStory.stickers.map((emoji, idx) => (
              <span
                key={`${currentStory.id}_stk_${idx}`}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-xl shadow-md backdrop-blur-sm"
              >
                {emoji}
              </span>
            ))}
          </div>
        )}

        {/* Positioned & Scaled Location Sticker (when adjusted on post) */}
        {currentStory.location && typeof currentStory.location.x === 'number' && (
          <div
            style={{
              left: `${currentStory.location.x}%`,
              top: `${currentStory.location.y ?? 80}%`,
              transform: `translate(-50%, -50%) scale(${currentStory.location.scale ?? 1})`,
            }}
            className="pointer-events-none absolute z-20"
          >
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-black/60 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg ring-1 ring-white/25 backdrop-blur-md">
              <MapPin className="h-3.5 w-3.5 fill-[#FF3B8A] text-[#FF3B8A]" aria-hidden="true" />
              {currentStory.location.name}
            </span>
          </div>
        )}

        {/* Navigation Arrows */}
        {canGoPrev && (
          <button
            type="button"
            aria-label="Previous story"
            onClick={goPrev}
            className="focus-ring absolute left-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {canGoNext && (
          <button
            type="button"
            aria-label="Next story"
            onClick={goNext}
            className="focus-ring absolute right-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* Bottom Caption, Location & Music Sticker */}
        <div className="absolute inset-x-0 bottom-0 z-20 space-y-2.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 pt-12">
          {currentStory.music && (
            <div className="flex justify-start">
              <MusicBadge
                variant="story-sticker"
                contextId={currentStory.id}
                music={currentStory.music}
              />
            </div>
          )}

          {currentStory.location && typeof currentStory.location.x !== 'number' && (
            <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              <MapPin className="h-3 w-3 text-[#FF3B8A]" aria-hidden="true" />
              {currentStory.location.name}
            </div>
          )}

          {currentStory.caption && (
            <p className="text-sm font-medium leading-snug text-white drop-shadow">
              {currentStory.caption}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
