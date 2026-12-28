import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Film,
  ImagePlus,
  Music,
  Scissors,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { postService, storyService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Button, Input } from '@/components/ui';
import { MusicBadge, MusicPickerModal, stopActiveAudio } from '@/features/music';
import { createLocalMediaUrl, formatDurationSeconds } from '@/utils/format';

const SAMPLE_MEDIA_OPTIONS = [
  {
    id: 'sample-photo-1',
    label: 'Sunset Ridge Photo',
    isVideo: false,
    uri: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'sample-photo-2',
    label: 'City Neon Photo',
    isVideo: false,
    uri: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'sample-video-1',
    label: 'Sample MP4 Video',
    isVideo: true,
    uri: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    poster:
      'https://images.unsplash.com/photo-1534447677768-be9c29b29330?w=800&auto=format&fit=crop&q=80',
  },
];

export function CreateHubModal({
  open,
  onClose,
  initialMode = 'post',
  isBuzzPost = false,
  onPublished,
}) {
  const fileInputRef = useRef(null);
  const submittingRef = useRef(false);
  const showToast = useToastStore((s) => s.showToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);

  const [mode, setMode] = useState(initialMode);
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('#HiHubble #Vibes');
  const [mediaUri, setMediaUri] = useState('');
  const [mediaIsVideo, setMediaIsVideo] = useState(false);
  const [mediaPoster, setMediaPoster] = useState('');
  const [selectedMusic, setSelectedMusic] = useState(null);
  const [musicPickerOpen, setMusicPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
    } else {
      stopActiveAudio();
    }
  }, [open, initialMode]);

  const resetForm = () => {
    setCaption('');
    setHashtags('#HiHubble #Vibes');
    setMediaUri('');
    setMediaIsVideo(false);
    setMediaPoster('');
    setSelectedMusic(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = createLocalMediaUrl(file);
    setMediaUri(objectUrl);
    setMediaIsVideo(file.type.startsWith('video/'));
    setMediaPoster('');
  };

  const handlePublish = async (e) => {
    e.preventDefault();

    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to publish hubbs or stories.');
      return;
    }

    if (mode === 'story' && !mediaUri) {
      showToast(
        'Please select a photo or video',
        'error',
        'Choose media or pick a quick sample to publish your Story.'
      );
      return;
    }

    if (mode === 'post' && !caption.trim() && !mediaUri) {
      showToast(
        'Add a caption or media first',
        'error',
        'Write something or attach a photo/video to share your Hub.'
      );
      return;
    }

    if (submittingRef.current || submitting) return;
    submittingRef.current = true;
    setSubmitting(true);
    stopActiveAudio();

    try {
      if (mode === 'story') {
        const now = Date.now();
        const newStory = {
          id: `story_${now}`,
          authorId: currentUser.id,
          authorName: currentUser.name,
          authorAvatar: currentUser.avatarUrl,
          mediaUri,
          isVideo: mediaIsVideo,
          caption: caption.trim() || 'Shared a new moment ✨',
          timeAgo: 'Just now',
          createdAt: now,
          expiresAt: now + 24 * 60 * 60 * 1000,
          music: selectedMusic || undefined,
        };
        await storyService.addStory(newStory);
        showToast(
          selectedMusic
            ? `Story published with "${selectedMusic.title}"!`
            : 'Story published!',
          'success'
        );
        onPublished?.('story');
      } else {
        const parsedTags = hashtags
          .split(/\s+/)
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => (t.startsWith('#') ? t : `#${t}`));

        const newPost = {
          id: `post_${Date.now()}`,
          authorId: currentUser.id,
          authorName: currentUser.name,
          handle: currentUser.handle,
          authorAvatar: currentUser.avatarUrl,
          timeAgo: 'Just now',
          caption: caption.trim() || (selectedMusic ? `Vibing to ${selectedMusic.title} 🎵` : 'Shared a new Hub ✨'),
          mediaUri: mediaIsVideo ? mediaPoster || undefined : mediaUri || undefined,
          isVideo: mediaIsVideo,
          videoUrl: mediaIsVideo ? mediaUri : undefined,
          allowDownload: true,
          allowComments: true,
          isTrendingBuzz: Boolean(isBuzzPost),
          likesCount: 0,
          buzzesCount: 0,
          commentsCount: 0,
          sharesCount: 0,
          bookmarksCount: 0,
          tags: parsedTags.length > 0 ? parsedTags : isBuzzPost ? ['#Buzz', '#HiHubble'] : ['#HiHubble'],
          music: selectedMusic || undefined,
          comments: [],
          isUserCreated: true,
        };
        await postService.createPost(newPost);
        showToast(
          isBuzzPost
            ? 'Buzz hubb published!'
            : selectedMusic
              ? `Hubb published with "${selectedMusic.title}"!`
              : 'Hubb published to feed!',
          'success'
        );
        onPublished?.('post');
      }

      resetForm();
      onClose();
    } catch {
      showToast('Could not publish right now', 'error');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (!open && !musicPickerOpen) {
    return null;
  }

  return (
    <>
      <AdaptiveModal
        open={open}
        onClose={() => {
          stopActiveAudio();
          onClose();
        }}
        title={
          mode === 'story'
            ? 'Create Story'
            : isBuzzPost
              ? 'Create Buzz Hubb'
              : 'Create Hubb'
        }
        subtitle={
          mode === 'story'
            ? 'Share a 24h photo or video story with an interactive music sticker'
            : isBuzzPost
              ? 'Publish text, photos, or videos directly to the Buzz feed'
              : 'Share a photo or video Hubb with optional music clip'
        }
        maxWidthClass="md:max-w-lg"
      >
        <form onSubmit={handlePublish} className="space-y-4">
          {/* Post / Story Mode Switcher */}
          <div
            role="tablist"
            aria-label="Creation type"
            className="flex items-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg p-1 dark:border-cosmic-border dark:bg-cosmic-elevated"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'post'}
              onClick={() => {
                setMode('post');
                setSelectedMusic(null);
              }}
              className={`focus-ring flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                mode === 'post'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary dark:text-cosmic-accent'
              }`}
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              Create Hubb
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'story'}
              onClick={() => {
                setMode('story');
                setSelectedMusic(null);
              }}
              className={`focus-ring flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                mode === 'story'
                  ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                  : 'text-hubble-textPrimary dark:text-cosmic-accent'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Create Story
            </button>
          </div>

          {session?.isGuest && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              You are browsing in <strong>Guest Mode (read-only)</strong>. Sign in from Menu &amp;
              Session to publish.
            </div>
          )}

          {/* Media Upload / Preview Area */}
          <div className="space-y-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload photo or video"
            />

            {mediaUri ? (
              <div
                className={`relative overflow-hidden rounded-2xl border border-hubble-purpleBorder bg-cosmic-bg dark:border-cosmic-border ${
                  mode === 'story' ? 'mx-auto aspect-[9/14] max-h-80 w-56' : 'max-h-64 w-full'
                }`}
              >
                {mediaIsVideo ? (
                  <video
                    src={mediaUri}
                    poster={mediaPoster || undefined}
                    controls
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={mediaUri}
                    alt="Selected upload preview"
                    className="h-full w-full object-cover"
                  />
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMediaUri('');
                    setMediaIsVideo(false);
                    setMediaPoster('');
                  }}
                  aria-label="Remove media"
                  className="focus-ring absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  <X className="h-4 w-4" />
                </button>

                {/* Live Music Sticker Overlay on Story Preview */}
                {mode === 'story' && selectedMusic && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
                    <MusicBadge
                      variant="story-sticker"
                      contextId="story-composer"
                      music={selectedMusic}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-hubble-purpleBorder bg-hubble-inputBg p-4 text-center dark:border-cosmic-border dark:bg-cosmic-elevated/60">
                <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-hubble-purpleSoft text-hubble-primary dark:bg-cosmic-surface dark:text-cosmic-accent">
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-xs font-semibold text-hubble-textPrimary dark:text-white">
                  Upload a Photo or Video
                </p>
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<Film className="h-3.5 w-3.5" />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose File
                  </Button>
                  {SAMPLE_MEDIA_OPTIONS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => {
                        setMediaUri(sample.uri);
                        setMediaIsVideo(sample.isVideo);
                        setMediaPoster(sample.poster || '');
                      }}
                      className="focus-ring rounded-full border border-hubble-purpleBorder bg-white px-2.5 py-1 text-[11px] font-semibold text-hubble-textPrimary hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Caption & Hashtags */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="composer-caption"
                className="mb-1.5 block text-xs font-semibold text-hubble-textPrimary dark:text-cosmic-accent"
              >
                Caption
              </label>
              <textarea
                id="composer-caption"
                rows={mode === 'story' ? 2 : 3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={
                  mode === 'story'
                    ? 'Add a caption to your story...'
                    : "What's happening in your universe?"
                }
                className="focus-ring w-full resize-none rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg px-3.5 py-2.5 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white dark:placeholder:text-cosmic-muted/70"
              />
            </div>

            {mode === 'post' && (
              <Input
                label="Hashtags"
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                placeholder="#HiHubble #Sunset"
              />
            )}
          </div>

          {/* Integrated Add Music Section (Instagram-style) */}
          <div className="rounded-2xl border border-hubble-purpleBorder bg-hubble-purpleBg/65 p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-hubble-gradient text-white">
                  <Music className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-hubble-textPrimary dark:text-white">
                    {selectedMusic ? 'Music Attached' : 'Add Music'}
                  </p>
                  <p className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                    {selectedMusic
                      ? `${formatDurationSeconds(selectedMusic.clipStartSec)} – ${formatDurationSeconds(
                          selectedMusic.clipStartSec + selectedMusic.clipDurationSec
                        )} (${selectedMusic.clipDurationSec}s clip)`
                      : mode === 'story'
                        ? 'Search songs, pick clip duration & sticker style'
                        : 'Attach a song clip to your photo or video'}
                  </p>
                </div>
              </div>

              {!selectedMusic ? (
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Music className="h-3.5 w-3.5" />}
                  onClick={() => setMusicPickerOpen(true)}
                >
                  Add Music
                </Button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Scissors className="h-3.5 w-3.5" />}
                    onClick={() => setMusicPickerOpen(true)}
                  >
                    Edit Clip
                  </Button>
                  <button
                    type="button"
                    aria-label="Remove attached music"
                    onClick={() => {
                      stopActiveAudio();
                      setSelectedMusic(null);
                    }}
                    className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-hubble-error hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {selectedMusic && mode === 'post' && (
              <div className="mt-3">
                <MusicBadge
                  variant="post"
                  contextId="post-composer"
                  music={selectedMusic}
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              variant="ghost"
              onClick={() => {
                stopActiveAudio();
                onClose();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting} disabled={submitting}>
              {mode === 'story'
                ? 'Share Story'
                : isBuzzPost
                  ? 'Publish Buzz'
                  : 'Share Hubb'}
            </Button>
          </div>
        </form>
      </AdaptiveModal>

      {/* Reusable Music Picker Modal */}
      <MusicPickerModal
        open={musicPickerOpen}
        onClose={() => setMusicPickerOpen(false)}
        mode={mode}
        initialMusic={selectedMusic}
        onConfirm={(music) => {
          setSelectedMusic(music);
          showToast(
            `Added "${music.title}" (${music.clipDurationSec}s clip)`,
            'success'
          );
        }}
      />
    </>
  );
}
