import { useEffect, useMemo, useState } from 'react';
import { Check, Music, Pause, Play, Scissors, Search, Sparkles } from 'lucide-react';
import { musicService } from '@/services';
import { AdaptiveModal, Badge, Button, EmptyState, Input, Skeleton } from '@/components/ui';
import { formatDurationSeconds } from '@/utils/format';
import { stopActiveAudio, subscribeAudioState, toggleAudioClip } from './audioController';
import { MusicBadge } from './MusicBadge';

const GENRES = ['All', 'Lo-Fi', 'Pop', 'Chill', 'Synthwave'];
const STORY_DURATIONS = [5, 10, 15, 30];
const POST_DURATIONS = [15, 30, 45, 60];
const STICKER_STYLES = [
  { id: 'pill', label: 'Music Pill' },
  { id: 'card', label: 'Glass Card' },
  { id: 'minimal', label: 'Minimal' },
];

const WAVEFORM_BARS = [
  28, 48, 72, 42, 85, 64, 92, 54, 78, 38, 88, 60, 96, 52, 74, 44, 82, 68, 90, 46,
  62, 86, 50, 76, 40, 94, 58, 70, 36, 80, 62, 45,
];

export function MusicPickerModal({
  open,
  onClose,
  mode = 'post',
  initialMusic = null,
  onConfirm,
}) {
  const durations = mode === 'story' ? STORY_DURATIONS : POST_DURATIONS;
  const defaultDuration = mode === 'story' ? 15 : 30;

  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedSong, setSelectedSong] = useState(initialMusic);
  const [clipStartSec, setClipStartSec] = useState(initialMusic?.clipStartSec ?? 0);
  const [clipDurationSec, setClipDurationSec] = useState(
    initialMusic?.clipDurationSec ?? defaultDuration
  );
  const [stickerStyle, setStickerStyle] = useState(initialMusic?.stickerStyle ?? 'pill');
  const [activeAudioKey, setActiveAudioKey] = useState(null);

  useEffect(() => subscribeAudioState(setActiveAudioKey), []);

  useEffect(() => {
    if (!open) {
      stopActiveAudio();
      return;
    }
    setSelectedSong(initialMusic);
    setClipStartSec(initialMusic?.clipStartSec ?? 0);
    setClipDurationSec(initialMusic?.clipDurationSec ?? defaultDuration);
    setStickerStyle(initialMusic?.stickerStyle ?? 'pill');
  }, [open, initialMusic, defaultDuration]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    musicService
      .searchSongs(query, genre)
      .then((list) => {
        if (!active) return;
        setSongs(list);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, query, genre]);

  const maxStartSec = useMemo(() => {
    if (!selectedSong) return 0;
    return Math.max(0, (selectedSong.durationSec || 150) - clipDurationSec);
  }, [selectedSong, clipDurationSec]);

  useEffect(() => {
    if (clipStartSec > maxStartSec) {
      setClipStartSec(maxStartSec);
    }
  }, [clipStartSec, maxStartSec]);

  const handleSelectSong = (song) => {
    stopActiveAudio();
    setSelectedSong(song);
    setClipStartSec(0);
    setClipDurationSec(Math.min(defaultDuration, song.durationSec || defaultDuration));
  };

  const handleConfirm = () => {
    if (!selectedSong) return;
    stopActiveAudio();
    onConfirm({
      id: selectedSong.id,
      title: selectedSong.title,
      artist: selectedSong.artist,
      artwork: selectedSong.artwork,
      previewUrl: selectedSong.previewUrl,
      durationSec: selectedSong.durationSec,
      clipStartSec,
      clipDurationSec,
      ...(mode === 'story' ? { stickerStyle } : {}),
    });
    onClose();
  };

  const totalSec = selectedSong?.durationSec || 150;
  const startRatio = totalSec > 0 ? clipStartSec / totalSec : 0;
  const endRatio = totalSec > 0 ? (clipStartSec + clipDurationSec) / totalSec : 0.25;

  return (
    <AdaptiveModal
      open={open}
      onClose={() => {
        stopActiveAudio();
        onClose();
      }}
      title={mode === 'story' ? 'Add Music to Story' : 'Add Music to Post'}
      subtitle="Search the library, preview audio, and choose your preferred clip portion"
      maxWidthClass="md:max-w-xl"
    >
      <div className="space-y-4">
        {/* Search & Genre Chips */}
        <div className="space-y-2.5">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search songs, artists, or albums..."
            leftIcon={<Search className="h-4 w-4" />}
            aria-label="Search music library"
          />

          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {GENRES.map((g) => {
              const active = genre === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenre(g)}
                  className={`focus-ring shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                      : 'border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        {/* Portion & Duration Trimmer when a song is selected */}
        {selectedSong && (
          <div className="rounded-2xl border border-hubble-purpleBorder bg-hubble-purpleBg/75 p-4 space-y-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/80">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={selectedSong.artwork}
                  alt={selectedSong.title}
                  className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                    {selectedSong.title}
                  </p>
                  <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                    {selectedSong.artist} · Full track {selectedSong.duration}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={
                  activeAudioKey === `trim:${selectedSong.id}` ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )
                }
                onClick={() =>
                  toggleAudioClip({
                    key: `trim:${selectedSong.id}`,
                    previewUrl: selectedSong.previewUrl,
                    clipStartSec,
                    clipDurationSec,
                  })
                }
              >
                {activeAudioKey === `trim:${selectedSong.id}` ? 'Stop' : 'Preview Clip'}
              </Button>
            </div>

            {/* Waveform Portion Visualizer */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-hubble-textPrimary dark:text-cosmic-accent">
                <span className="inline-flex items-center gap-1">
                  <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                  Selected Section
                </span>
                <span>
                  {formatDurationSeconds(clipStartSec)} –{' '}
                  {formatDurationSeconds(Math.min(totalSec, clipStartSec + clipDurationSec))} (
                  {clipDurationSec}s)
                </span>
              </div>

              <div
                aria-hidden="true"
                className="flex h-12 items-end justify-between gap-[3px] rounded-xl bg-white/80 px-2.5 py-2 dark:bg-cosmic-surface"
              >
                {WAVEFORM_BARS.map((heightPct, idx) => {
                  const pos = idx / WAVEFORM_BARS.length;
                  const inSlice = pos >= startRatio && pos <= endRatio;
                  return (
                    <span
                      key={idx}
                      className={`w-full rounded-full transition-colors ${
                        inSlice
                          ? 'bg-hubble-primary dark:bg-cosmic-accent'
                          : 'bg-hubble-purpleBorder/80 dark:bg-cosmic-border'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  );
                })}
              </div>

              <input
                type="range"
                min={0}
                max={maxStartSec}
                value={clipStartSec}
                onChange={(e) => setClipStartSec(Number(e.target.value))}
                aria-label="Choose song start time"
                className="mt-2 w-full accent-hubble-primary"
              />
            </div>

            {/* Clip Duration Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-hubble-textPrimary dark:text-white">
                Clip Duration
              </span>
              <div className="flex items-center gap-1.5">
                {durations.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setClipDurationSec(sec)}
                    className={`focus-ring rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                      clipDurationSec === sec
                        ? 'bg-hubble-gradient text-white'
                        : 'border border-hubble-purpleBorder bg-white text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {/* Story Music Sticker Style Selector & Preview */}
            {mode === 'story' && (
              <div className="space-y-2.5 border-t border-hubble-purpleBorder/70 pt-3 dark:border-cosmic-border">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-hubble-textPrimary dark:text-white">
                    <Sparkles className="h-3.5 w-3.5 text-hubble-accentPink" aria-hidden="true" />
                    Music Sticker Style
                  </span>
                  <div className="flex items-center gap-1.5">
                    {STICKER_STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setStickerStyle(style.id)}
                        className={`focus-ring rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          stickerStyle === style.id
                            ? 'bg-hubble-gradient text-white'
                            : 'border border-hubble-purpleBorder bg-white text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent'
                        }`}
                      >
                        {style.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-center rounded-xl bg-gradient-to-br from-hubble-brandDeep/90 to-cosmic-bg p-3">
                  <MusicBadge
                    variant="story-sticker"
                    stickerStyle={stickerStyle}
                    contextId="preview"
                    music={{
                      ...selectedSong,
                      clipStartSec,
                      clipDurationSec,
                      stickerStyle,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="ghost" size="sm" onClick={() => setSelectedSong(null)}>
                Change Song
              </Button>
              <Button size="sm" leftIcon={<Check className="h-4 w-4" />} onClick={handleConfirm}>
                {mode === 'story' ? 'Add Music Sticker' : 'Attach Music Clip'}
              </Button>
            </div>
          </div>
        )}

        {/* Music Library List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-hubble-textMuted dark:text-cosmic-muted">
              Music Library
            </p>
            <Badge variant="purple">{songs.length} Tracks</Badge>
          </div>

          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : songs.length === 0 ? (
            <EmptyState
              icon={<Music className="h-6 w-6" />}
              title="No songs found."
              description="Try a different song title, artist name, or genre."
              actionLabel="Reset Search"
              onAction={() => {
                setQuery('');
                setGenre('All');
              }}
            />
          ) : (
            <ul className="max-h-60 divide-y divide-hubble-purpleBorder/60 overflow-y-auto rounded-2xl border border-hubble-purpleBorder/80 bg-white dark:divide-cosmic-border dark:border-cosmic-border dark:bg-cosmic-surfaceAlt">
              {songs.map((song) => {
                const isSelected = selectedSong?.id === song.id;
                const previewKey = `picker:${song.id}`;
                const isPreviewing = activeAudioKey === previewKey;
                return (
                  <li
                    key={song.id}
                    className={`flex items-center gap-3 px-3 py-2.5 transition-colors ${
                      isSelected ? 'bg-hubble-purpleBg/80 dark:bg-cosmic-elevated/80' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        toggleAudioClip({
                          key: previewKey,
                          previewUrl: song.previewUrl,
                          clipStartSec: 0,
                          clipDurationSec: 15,
                        })
                      }
                      aria-label={isPreviewing ? `Pause ${song.title}` : `Preview ${song.title}`}
                      className="focus-ring relative h-11 w-11 shrink-0 overflow-hidden rounded-xl"
                    >
                      <img
                        src={song.artwork}
                        alt={song.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                        {isPreviewing ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="ml-0.5 h-4 w-4" />
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSong(song)}
                      className="focus-ring min-w-0 flex-1 rounded-lg text-left"
                    >
                      <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                        {song.title}
                      </p>
                      <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {song.artist} · {song.genre} · {song.duration}
                      </p>
                    </button>

                    <Button
                      size="sm"
                      variant={isSelected ? 'secondary' : 'outline'}
                      onClick={() => handleSelectSong(song)}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </AdaptiveModal>
  );
}
