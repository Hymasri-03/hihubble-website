import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Folder, Music, Pause, Play, X } from 'lucide-react';
import { MOCK_SONGS } from '@/mocks/songs';
import {
  stopActiveAudio,
  subscribeAudioState,
  toggleAudioClip,
} from '@/features/music/audioController';
import { createLocalMediaUrl } from '@/utils/format';

const PREVIEW_AUDIO_A =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a';
const PREVIEW_AUDIO_B =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cc/74/22/cc7422df-1686-77ff-d3b0-2a2eb093fd76/mzaf_17159235851286493668.plus.aac.p.m4a';

const GENRE_TAGS = [
  { id: 'lo-fi', label: '#lo-fi', query: 'Lo-Fi' },
  { id: 'pop', label: '#pop', query: 'Pop' },
  { id: 'hip hop', label: '#hip hop', query: 'Hip Hop' },
  { id: 'chill', label: '#chill', query: 'Chill' },
  { id: 'synthwave', label: '#synthwave', query: 'Synthwave' },
  { id: 'acoustic', label: '#acoustic', query: 'Acoustic' },
  { id: 'trending', label: '#trending', query: 'Trending' },
];

const FEATURED_HUBB_TRACKS = [
  {
    id: 'hubb-sunflower',
    title: 'Sunflower (Spider-Man: Into the Spider-Verse)',
    artist: 'Post Malone & Swae Lee',
    genre: 'pop',
    tags: ['pop', 'trending', 'hip hop'],
    durationSec: 158,
    artwork:
      'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/4b/30/2c/4b302cb6-7a14-5464-4e97-0577e9d0be49/18UMGIM82277.rgb.jpg/600x600bb.jpg',
    previewUrl: PREVIEW_AUDIO_A,
  },
  {
    id: 'hubb-one-dance',
    title: 'One Dance (feat. Wizkid & Kyla)',
    artist: 'Drake',
    genre: 'pop',
    tags: ['pop', 'hip hop', 'trending'],
    durationSec: 174,
    artwork:
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80',
    previewUrl: PREVIEW_AUDIO_B,
  },
  {
    id: 'hubb-when-the-partys-over',
    title: "when the party's over",
    artist: 'Billie Eilish',
    genre: 'pop',
    tags: ['pop', 'chill', 'acoustic'],
    durationSec: 196,
    artwork:
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&auto=format&fit=crop&q=80',
    previewUrl: PREVIEW_AUDIO_A,
  },
  {
    id: 'hubb-everything-i-wanted',
    title: 'everything i wanted',
    artist: 'Billie Eilish',
    genre: 'pop',
    tags: ['pop', 'chill', 'trending'],
    durationSec: 245,
    artwork:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=80',
    previewUrl: PREVIEW_AUDIO_B,
  },
  {
    id: 'hubb-pop-nayeon',
    title: 'POP!',
    artist: 'NAYEON',
    genre: 'pop',
    tags: ['pop', 'trending'],
    durationSec: 168,
    artwork:
      'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/3f/49/ec/3f49ecb2-cb91-dd28-45b9-a31326d7e63b/738676859614_Cover.jpg/600x600bb.jpg',
    previewUrl: PREVIEW_AUDIO_B,
  },
  {
    id: 'hubb-acoustic-sunrise',
    title: 'Golden Hour Acoustic',
    artist: 'Maya & The Strings',
    genre: 'acoustic',
    tags: ['acoustic', 'chill'],
    durationSec: 188,
    artwork:
      'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=300&auto=format&fit=crop&q=80',
    previewUrl: PREVIEW_AUDIO_A,
  },
];

function buildCatalog() {
  const seen = new Set(FEATURED_HUBB_TRACKS.map((t) => t.title.toLowerCase()));
  const fromMocks = (MOCK_SONGS || [])
    .filter((s) => !seen.has((s.title || '').toLowerCase()) && s.title !== 'Sunflower')
    .map((s) => ({
      id: s.id,
      title: s.title,
      artist: s.artist,
      genre: (s.genre || 'chill').toLowerCase(),
      tags: [(s.genre || 'chill').toLowerCase(), 'trending'],
      durationSec: s.durationSec || 160,
      artwork: s.artwork,
      previewUrl: s.previewUrl || PREVIEW_AUDIO_A,
    }));
  return [...FEATURED_HUBB_TRACKS, ...fromMocks];
}

export function AddMusicSheet({ open, onClose, selectedMusic, onSelectMusic }) {
  const fileInputRef = useRef(null);
  const [activeTag, setActiveTag] = useState('pop');
  const [searchInput, setSearchInput] = useState('Pop');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [deviceTracks, setDeviceTracks] = useState([]);
  const [playingKey, setPlayingKey] = useState(null);

  const catalog = useMemo(() => [...deviceTracks, ...buildCatalog()], [deviceTracks]);

  useEffect(() => {
    const unsub = subscribeAudioState(setPlayingKey);
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!open) {
      stopActiveAudio();
      return;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        stopActiveAudio();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const filteredTracks = useMemo(() => {
    const q = appliedQuery.trim().toLowerCase();
    return catalog.filter((track) => {
      if (q) {
        const matchesText =
          track.title.toLowerCase().includes(q) ||
          track.artist.toLowerCase().includes(q) ||
          (track.genre || '').toLowerCase().includes(q) ||
          (track.tags || []).some((t) => t.toLowerCase().includes(q));
        return matchesText;
      }
      if (activeTag) {
        return (
          track.isLocalDevice ||
          track.genre === activeTag ||
          (track.tags || []).includes(activeTag)
        );
      }
      return true;
    });
  }, [catalog, appliedQuery, activeTag]);

  if (!open) return null;

  const handleTagClick = (tag) => {
    setActiveTag(tag.id);
    setSearchInput(tag.query);
    setAppliedQuery('');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const cleaned = searchInput.trim();
    const matchedTag = GENRE_TAGS.find(
      (t) =>
        t.id.toLowerCase() === cleaned.toLowerCase() ||
        t.query.toLowerCase() === cleaned.toLowerCase()
    );
    if (matchedTag) {
      setActiveTag(matchedTag.id);
      setAppliedQuery('');
    } else {
      setActiveTag('');
      setAppliedQuery(cleaned);
    }
  };

  const handleDeviceFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = createLocalMediaUrl(file);
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
    const localTrack = {
      id: `local_audio_${Date.now()}`,
      title: cleanTitle,
      artist: 'Imported from Device',
      genre: 'local',
      tags: ['pop', 'trending', 'lo-fi', 'chill'],
      durationSec: 180,
      artwork: '',
      previewUrl: url,
      isLocalDevice: true,
    };
    setDeviceTracks((prev) => [localTrack, ...prev]);
    handleChooseTrack(localTrack);
    e.target.value = '';
  };

  const handleTogglePreview = (track) => {
    toggleAudioClip({
      key: `hubb_music_${track.id}`,
      previewUrl: track.previewUrl,
      clipStartSec: 0,
      clipDurationSec: 20,
    });
  };

  const handleChooseTrack = (track) => {
    if (selectedMusic?.songId === track.id || selectedMusic?.id === track.id) {
      onSelectMusic(null);
      return;
    }
    onSelectMusic({
      id: track.id,
      songId: track.id,
      title: track.title,
      artist: track.artist,
      artwork: track.artwork,
      previewUrl: track.previewUrl,
      clipStartSec: 0,
      clipDurationSec: 15,
      stickerStyle: 'card',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add Music to HUBB"
      onClick={() => {
        stopActiveAudio();
        onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[1px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-slide-up flex max-h-[84vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-cosmic-surface"
      >
        {/* Hidden Audio File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/mpeg,audio/wav,audio/mp4,audio/aac,audio/ogg,audio/webm,audio/*"
          onChange={handleDeviceFileChange}
          className="hidden"
          aria-label="Import audio from device"
        />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3EEFF] text-[#7C3AED] dark:bg-cosmic-elevated dark:text-cosmic-accent">
              <Music className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
              Add Music to HUBB
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              stopActiveAudio();
              onClose();
            }}
            aria-label="Close music picker"
            className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-gray-600 transition hover:bg-gray-200 dark:bg-cosmic-elevated dark:text-cosmic-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + Tags + Import */}
        <div className="shrink-0 space-y-3 px-5 pb-3 sm:px-6">
          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2.5">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (!e.target.value.trim()) {
                  setAppliedQuery('');
                }
              }}
              placeholder="Search songs, artists, or genres..."
              aria-label="Search music"
              className="focus-ring flex-1 rounded-xl bg-[#F3F4F6] px-4 py-2.5 text-sm text-[#1E1B4B] placeholder:text-gray-400 dark:bg-cosmic-elevated dark:text-white dark:placeholder:text-cosmic-muted/70"
            />
            <button
              type="submit"
              className="focus-ring rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6333EA] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
            >
              Search
            </button>
          </form>

          {/* Genre Tag Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
            {GENRE_TAGS.map((tag) => {
              const isSelected = activeTag === tag.id;
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => handleTagClick(tag)}
                  className={`focus-ring shrink-0 rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                    isSelected
                      ? 'border-[#7C3AED] bg-[#F3EEFF] text-[#7C3AED] dark:border-cosmic-accent dark:bg-cosmic-elevated dark:text-cosmic-accent'
                      : 'border-transparent bg-transparent text-[#4B5563] hover:bg-purple-50 dark:text-cosmic-muted dark:hover:bg-cosmic-elevated/60'
                  }`}
                >
                  {tag.label}
                </button>
              );
            })}
          </div>

          {/* Import from Device Row */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-[#FAFAFE] px-4 py-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-950/50">
                <Folder className="h-5 w-5 fill-amber-400 text-amber-500" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#1E1B4B] dark:text-white">
                  Import from Device
                </p>
                <p className="truncate text-[11px] text-[#6B7280] dark:text-cosmic-muted">
                  MP3, WAV, M4A, AAC, OGG, WebM (Max 100MB)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="focus-ring shrink-0 rounded-xl bg-[#F3EEFF] px-4 py-2 text-xs font-bold text-[#7C3AED] transition hover:bg-[#EDE9FE] dark:bg-cosmic-surface dark:text-cosmic-accent"
            >
              Choose File
            </button>
          </div>
        </div>

        {/* Scrollable Track List */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 sm:px-6">
          {filteredTracks.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6B7280] dark:text-cosmic-muted">
              No tracks matched your search. Try another keyword or pick a genre tag above.
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-cosmic-border/60">
              {filteredTracks.map((track) => {
                const isSelected =
                  selectedMusic?.songId === track.id || selectedMusic?.id === track.id;
                const isPlaying = playingKey === `hubb_music_${track.id}`;

                return (
                  <div
                    key={track.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleTogglePreview(track)}
                        aria-label={isPlaying ? `Pause ${track.title}` : `Preview ${track.title}`}
                        className="focus-ring group relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#1E1B4B]"
                      >
                        {track.artwork ? (
                          <img
                            src={track.artwork}
                            alt={track.title}
                            className="h-full w-full object-cover opacity-85 transition group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-hubble-gradient text-white">
                            <Music className="h-5 w-5" />
                          </div>
                        )}
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                          {isPlaying ? (
                            <Pause className="h-4 w-4 fill-white" />
                          ) : (
                            <Play className="h-4 w-4 fill-white" />
                          )}
                        </span>
                      </button>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1E1B4B] dark:text-white">
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-[#6B7280] dark:text-cosmic-muted">
                          {track.artist}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleChooseTrack(track)}
                      className={`focus-ring shrink-0 rounded-full px-4 py-1.5 text-xs font-bold text-white transition active:scale-95 ${
                        isSelected
                          ? 'inline-flex items-center gap-1 bg-[#16A34A] hover:bg-[#15803D]'
                          : 'bg-[#7C3AED] hover:bg-[#6D28D9]'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Selected
                        </>
                      ) : (
                        'Select'
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
