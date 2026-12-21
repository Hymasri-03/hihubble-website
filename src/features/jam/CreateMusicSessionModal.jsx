import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Music2 } from 'lucide-react';
import { musicSessionService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Button, Input } from '@/components/ui';
import { createLocalMediaUrl } from '@/utils/format';

const EMPTY_ARRAY = Object.freeze([]);

export function CreateMusicSessionModal({ open, onClose, onCreated }) {
  const showToast = useToastStore((s) => s.showToast);
  const session = useAppStore((s) => s.session);
  const rawSongs = useAppStore((s) => s.songs);
  const songs = rawSongs || EMPTY_ARRAY;

  const coverInputRef = useRef(null);

  const [genres, setGenres] = useState(['Lo-Fi', 'Pop', 'Chill', 'Synthwave', 'Acoustic']);
  const [coverPresets, setCoverPresets] = useState([]);

  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('Lo-Fi');
  const [trackId, setTrackId] = useState(songs[0]?.id || '');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    musicSessionService.getMeta().then(({ genres: gList, coverPresets: presets }) => {
      const selectable = gList.filter((g) => g !== 'All');
      if (selectable.length > 0) setGenres(selectable);
      if (presets.length > 0) {
        setCoverPresets(presets);
        setCoverUrl((prev) => prev || presets[0]);
      }
    });
  }, []);

  useEffect(() => {
    if (open) {
      setTitle('');
      setGenre('Lo-Fi');
      setTrackId(songs[0]?.id || '');
      setDescription('');
      setCoverUrl(coverPresets[0] || songs[0]?.artwork || '');
    }
  }, [open, coverPresets, songs]);

  const handleCoverUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file for the session cover', 'error');
      return;
    }
    setCoverUrl(createLocalMediaUrl(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (creating) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to create a music session.');
      return;
    }
    if (!title.trim()) {
      showToast('Please enter a session title', 'error');
      return;
    }

    setCreating(true);
    try {
      const created = await musicSessionService.createSession({
        title,
        genre,
        description,
        coverUrl,
        trackId,
      });
      showToast(`Created "${created.title}"!`, 'success');
      onClose();
      onCreated?.(created);
    } catch (err) {
      showToast(err?.message || 'Could not create music session', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      staticMode
      title="Create Virtual Music Session"
      subtitle="Host a live shared listening room and invite Hubbers"
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Session Cover Upload & Presets */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-hubble-purpleBorder bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated">
            {coverUrl ? (
              <img src={coverUrl} alt="Session cover preview" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-hubble-primary dark:text-cosmic-accent">
                <Music2 className="h-7 w-7" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              className="hidden"
              aria-label="Upload music session cover"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
              onClick={() => coverInputRef.current?.click()}
            >
              Upload Cover
            </Button>

            {coverPresets.length > 0 && (
              <div className="flex items-center gap-2">
                {coverPresets.map((preset, idx) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCoverUrl(preset)}
                    aria-label={`Use preset cover ${idx + 1}`}
                    className={`focus-ring h-9 w-9 overflow-hidden rounded-lg border-2 ${
                      coverUrl === preset
                        ? 'border-hubble-primary dark:border-cosmic-accent'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={preset} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <Input
          label="Session Name"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Midnight Study Lo-Fi with Hubbers"
          required
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="music-session-genre"
              className="block text-xs font-bold text-hubble-textPrimary dark:text-white"
            >
              Genre / Mood
            </label>
            <select
              id="music-session-genre"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="focus-ring h-10 w-full rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg px-3 text-sm font-medium text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
            >
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="music-session-track"
              className="block text-xs font-bold text-hubble-textPrimary dark:text-white"
            >
              Starting Track
            </label>
            <select
              id="music-session-track"
              value={trackId}
              onChange={(e) => setTrackId(e.target.value)}
              className="focus-ring h-10 w-full rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg px-3 text-sm font-medium text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
            >
              {songs.map((song) => (
                <option key={song.id} value={song.id}>
                  {song.title} — {song.artist}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="music-session-desc"
            className="block text-xs font-bold text-hubble-textPrimary dark:text-white"
          >
            Description
          </label>
          <textarea
            id="music-session-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share the vibe for your group listening session..."
            className="focus-ring w-full resize-none rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg p-3 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white dark:placeholder:text-cosmic-muted"
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-hubble-purpleBorder/60 pt-3 dark:border-cosmic-border">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={creating} leftIcon={<Music2 className="h-4 w-4" />}>
            Create &amp; Join
          </Button>
        </div>
      </form>
    </AdaptiveModal>
  );
}
