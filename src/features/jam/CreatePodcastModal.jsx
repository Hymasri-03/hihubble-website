import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Mic, Upload } from 'lucide-react';
import { podcastService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Button, Input } from '@/components/ui';
import { createLocalMediaUrl, formatDurationSeconds } from '@/utils/format';

export function CreatePodcastModal({ open, onClose, onCreated }) {
  const showToast = useToastStore((s) => s.showToast);
  const session = useAppStore((s) => s.session);

  const coverInputRef = useRef(null);
  const audioInputRef = useRef(null);

  const [categories, setCategories] = useState([
    'Music Stories',
    'Tech & Cosmic',
    'Mindfulness',
    'Creator Talks',
    'Culture',
  ]);
  const [coverPresets, setCoverPresets] = useState([]);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Creator Talks');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [audioFileName, setAudioFileName] = useState('');
  const [duration, setDuration] = useState('12:00');
  const [durationSec, setDurationSec] = useState(720);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    podcastService.getCategories().then(({ categories: cats, coverPresets: presets }) => {
      const selectable = cats.filter((c) => c !== 'All');
      if (selectable.length > 0) setCategories(selectable);
      if (presets.length > 0) {
        setCoverPresets(presets);
        setCoverUrl((prev) => prev || presets[0]);
      }
    });
  }, []);

  useEffect(() => {
    if (open) {
      setTitle('');
      setCategory('Creator Talks');
      setDescription('');
      setAudioUrl('');
      setAudioFileName('');
      setDuration('12:00');
      setDurationSec(720);
      setCoverUrl(coverPresets[0] || '');
    }
  }, [open, coverPresets]);

  const handleCoverUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file for the cover', 'error');
      return;
    }
    setCoverUrl(createLocalMediaUrl(file));
  };

  const handleAudioUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      showToast('Please select an audio file (MP3, WAV, M4A)', 'error');
      return;
    }
    const url = createLocalMediaUrl(file);
    setAudioUrl(url);
    setAudioFileName(file.name);

    const probe = new Audio(url);
    probe.addEventListener(
      'loadedmetadata',
      () => {
        if (Number.isFinite(probe.duration) && probe.duration > 0) {
          const secs = Math.round(probe.duration);
          setDurationSec(secs);
          setDuration(formatDurationSeconds(secs));
        }
      },
      { once: true }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to publish a podcast.');
      return;
    }
    if (!title.trim()) {
      showToast('Please enter a podcast title', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await podcastService.createPodcast({
        title,
        category,
        description,
        coverUrl,
        audioUrl,
        duration,
        durationSec,
      });
      showToast('Podcast published to HiHubble Jam!', 'success');
      onCreated?.(created);
      onClose();
    } catch (err) {
      showToast(err?.message || 'Could not publish podcast', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      title="Create & Upload Podcast"
      subtitle="Share an audio episode directly in HiHubble Jam"
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Cover Image Upload & Presets */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-hubble-purpleBorder bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated">
            {coverUrl ? (
              <img src={coverUrl} alt="Podcast cover preview" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-hubble-primary dark:text-cosmic-accent">
                <Mic className="h-7 w-7" />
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
              aria-label="Upload podcast cover"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
              onClick={() => coverInputRef.current?.click()}
            >
              Upload Cover Image
            </Button>

            {coverPresets.length > 0 && (
              <div className="flex items-center gap-2">
                {coverPresets.map((preset, idx) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCoverUrl(preset)}
                    aria-label={`Use preset cover ${idx + 1}`}
                    className={`focus-ring h-9 w-9 overflow-hidden rounded-lg border-2 transition-all ${
                      coverUrl === preset
                        ? 'border-hubble-primary scale-105 dark:border-cosmic-accent'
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

        {/* Title */}
        <Input
          label="Episode Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Late Night Beats & Creative Flow"
          required
        />

        {/* Category */}
        <div className="space-y-1.5">
          <label
            htmlFor="podcast-category-select"
            className="block text-xs font-bold text-hubble-textPrimary dark:text-white"
          >
            Category
          </label>
          <select
            id="podcast-category-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="focus-ring h-10 w-full rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg px-3 text-sm font-medium text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Audio File Upload */}
        <div className="space-y-2 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-inputBg p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-hubble-textPrimary dark:text-white">
                Audio Episode File
              </p>
              <p className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                {audioFileName
                  ? `${audioFileName} · ${duration}`
                  : 'Upload MP3, WAV, or M4A (or publish with studio sample audio)'}
              </p>
            </div>
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={handleAudioUpload}
              className="hidden"
              aria-label="Upload podcast audio"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              leftIcon={<Upload className="h-3.5 w-3.5" />}
              onClick={() => audioInputRef.current?.click()}
            >
              {audioFileName ? 'Replace Audio' : 'Upload Audio'}
            </Button>
          </div>
          {audioUrl && (
            <audio controls src={audioUrl} className="h-9 w-full" />
          )}
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label
            htmlFor="podcast-description"
            className="block text-xs font-bold text-hubble-textPrimary dark:text-white"
          >
            Description
          </label>
          <textarea
            id="podcast-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell listeners what this episode is about..."
            className="focus-ring w-full resize-none rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg p-3 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white dark:placeholder:text-cosmic-muted"
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-hubble-purpleBorder/60 pt-3 dark:border-cosmic-border">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} leftIcon={<Mic className="h-4 w-4" />}>
            Publish Podcast
          </Button>
        </div>
      </form>
    </AdaptiveModal>
  );
}
