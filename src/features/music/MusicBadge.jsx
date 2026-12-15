import { useEffect, useState } from 'react';
import { Music, Pause, Play } from 'lucide-react';
import { subscribeAudioState, toggleAudioClip } from './audioController';
import { formatDurationSeconds } from '@/utils/format';
import { cn } from '@/utils/cn';

export function MusicBadge({
  music,
  contextId,
  variant = 'post',
  stickerStyle,
  className,
}) {
  const [activeKey, setActiveKey] = useState(null);
  const audioKey = `${variant}:${contextId}:${music.id}`;
  const isPlaying = activeKey === audioKey;

  useEffect(() => subscribeAudioState(setActiveKey), []);

  const clipStart = typeof music.clipStartSec === 'number' ? music.clipStartSec : 0;
  const clipDuration = typeof music.clipDurationSec === 'number' ? music.clipDurationSec : 15;
  const resolvedStickerStyle = stickerStyle || music.stickerStyle || 'pill';

  const handleToggle = (e) => {
    e.stopPropagation();
    toggleAudioClip({
      key: audioKey,
      previewUrl: music.previewUrl,
      clipStartSec: clipStart,
      clipDurationSec: clipDuration,
    });
  };

  if (variant === 'story-sticker') {
    if (resolvedStickerStyle === 'minimal') {
      return (
        <button
          type="button"
          onClick={handleToggle}
          aria-label={isPlaying ? `Pause ${music.title}` : `Play ${music.title}`}
          className={cn(
            'focus-ring inline-flex max-w-[260px] items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-left text-white backdrop-blur-md transition-transform active:scale-95',
            className
          )}
        >
          <Music className="h-3.5 w-3.5 shrink-0 text-[#FF3B8A]" aria-hidden="true" />
          <span className="truncate text-xs font-bold">{music.title}</span>
          <span className="truncate text-[11px] text-white/75">· {music.artist}</span>
          <span className="ml-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20">
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="ml-0.5 h-3 w-3" />}
          </span>
        </button>
      );
    }

    if (resolvedStickerStyle === 'card') {
      return (
        <button
          type="button"
          onClick={handleToggle}
          aria-label={isPlaying ? `Pause ${music.title}` : `Play ${music.title}`}
          className={cn(
            'focus-ring flex w-[236px] items-center gap-2.5 rounded-2xl border border-white/30 bg-white/90 p-2 text-left text-hubble-textPrimary shadow-hubble backdrop-blur-md transition-transform active:scale-95 dark:bg-cosmic-surface/90 dark:text-white',
            className
          )}
        >
          <img
            src={music.artwork}
            alt={music.title}
            className="h-11 w-11 shrink-0 rounded-xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold leading-tight">{music.title}</p>
            <p className="truncate text-[11px] opacity-75">{music.artist}</p>
            <p className="mt-0.5 text-[10px] font-semibold text-hubble-primary dark:text-cosmic-accent">
              {formatDurationSeconds(clipStart)} · {clipDuration}s clip
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hubble-gradient text-white">
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
          </span>
        </button>
      );
    }

    // Default Instagram-style Pill Sticker
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-label={isPlaying ? `Pause ${music.title}` : `Play ${music.title}`}
        className={cn(
          'focus-ring inline-flex max-w-[270px] items-center gap-2 rounded-2xl border border-white/25 bg-black/65 px-2.5 py-2 text-left text-white shadow-lg backdrop-blur-md transition-transform active:scale-95',
          className
        )}
      >
        <img
          src={music.artwork}
          alt={music.title}
          className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/30"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <Music className="h-3 w-3 shrink-0 text-[#C4A8FF]" aria-hidden="true" />
            <p className="truncate text-xs font-bold leading-tight">{music.title}</p>
          </div>
          <p className="truncate text-[11px] text-white/80">
            {music.artist} · {clipDuration}s
          </p>
        </div>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20">
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
        </span>
      </button>
    );
  }

  // Post Music Bar (Instagram-style audio strip on Photo & Video posts)
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-2.5 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/80 px-3 py-2 dark:border-cosmic-border dark:bg-cosmic-elevated/80',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <img
          src={music.artwork}
          alt={music.title}
          loading="lazy"
          className="h-9 w-9 shrink-0 rounded-lg object-cover shadow-sm"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Music className="h-3.5 w-3.5 shrink-0 text-hubble-primary dark:text-cosmic-accent" />
            <p className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
              {music.title}
            </p>
          </div>
          <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
            {music.artist} · {formatDurationSeconds(clipStart)} –{' '}
            {formatDurationSeconds(clipStart + clipDuration)} ({clipDuration}s)
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleToggle}
        aria-label={isPlaying ? `Pause ${music.title}` : `Play ${music.title}`}
        className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hubble-gradient text-white shadow-hubble-sm transition-transform hover:brightness-105 active:scale-95"
      >
        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
