import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { MusicBadge, stopActiveAudio } from '@/features/music';
import { storyService } from '@/services';

export function StoryViewerModal({ group, onClose }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
    return () => {
      stopActiveAudio();
    };
  }, [group]);

  const currentStory = group?.stories?.[index] ?? null;

  useEffect(() => {
    if (!currentStory) return;
    storyService.markViewed(currentStory.id);
    return () => {
      stopActiveAudio();
    };
  }, [currentStory]);

  useEffect(() => {
    if (!group) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        stopActiveAudio();
        onClose();
      } else if (e.key === 'ArrowRight') {
        setIndex((i) => Math.min(group.stories.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [group, onClose]);

  if (!group || !currentStory) return null;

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
          {group.stories.map((s, idx) => (
            <div
              key={s.id}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
            >
              <div
                className={`h-full rounded-full bg-white transition-all ${
                  idx <= index ? 'w-full' : 'w-0'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Author Header */}
        <div className="absolute left-3 right-3 top-7 z-20 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar src={currentStory.authorAvatar} name={currentStory.authorName} size="sm" ring />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white drop-shadow">
                {currentStory.authorName}
              </p>
              <p className="text-[11px] text-white/80 drop-shadow">{currentStory.timeAgo}</p>
            </div>
          </div>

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

        {/* Story Media */}
        {currentStory.isVideo ? (
          <video
            key={currentStory.id}
            src={currentStory.mediaUri}
            controls
            autoPlay
            playsInline
            muted
            loop
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            src={currentStory.mediaUri}
            alt={currentStory.caption}
            className="h-full w-full object-cover"
          />
        )}

        {/* Navigation Arrows */}
        {index > 0 && (
          <button
            type="button"
            aria-label="Previous story"
            onClick={() => setIndex((i) => i - 1)}
            className="focus-ring absolute left-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {index < group.stories.length - 1 && (
          <button
            type="button"
            aria-label="Next story"
            onClick={() => setIndex((i) => i + 1)}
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

          {currentStory.location && (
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
