import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Aperture,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Clock,
  Crop,
  FileText,
  ImagePlus,
  Inbox,
  LayoutGrid,
  MapPin,
  Minus,
  Music,
  Plus,
  RotateCw,
  Scissors,
  SlidersHorizontal,
  Star,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { AdaptiveModal, Button, Switch } from '@/components/ui';
import { CameraCaptureModal } from '@/features/chats/CameraCaptureModal';
import { MusicBadge, stopActiveAudio } from '@/features/music';
import { goBack } from '@/utils/navigation';
import { FILTER_PRESETS, FiltersEditorOverlay } from './FiltersEditorOverlay';
import { CROP_RATIOS, CropEditorOverlay } from './CropEditorOverlay';
import { RotateEditorOverlay } from './RotateEditorOverlay';
import {
  AdjustEditorOverlay,
  DEFAULT_ADJUSTMENTS,
  buildAdjustmentFilterCss,
  isAdjustmentsModified,
} from './AdjustEditorOverlay';
import { StickersEditorOverlay } from './StickersEditorOverlay';
import { TextEditorOverlay, getTextFontClass } from './TextEditorOverlay';
import { AddMusicSheet } from './AddMusicSheet';
import { AddLocationSheet } from './AddLocationSheet';
import { storyService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { createLocalMediaUrl, formatDurationSeconds } from '@/utils/format';

const DRAFTS_STORAGE_KEY = 'hihubble_share_hubbs_drafts_v1';

const MEDIA_LAYOUTS = [
  { id: 'carousel', label: 'Single / Carousel' },
  { id: 'split-v', label: 'Split Vertical' },
  { id: 'split-h', label: 'Split Horizontal' },
  { id: 'grid', label: 'Collage Grid' },
];

function loadSavedDrafts() {
  try {
    const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveDraftsToStorage(drafts) {
  try {
    localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore storage quota errors
  }
}

export default function ShareHubbsPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const topAnchorRef = useRef(null);
  const canvasRef = useRef(null);

  const showToast = useToastStore((s) => s.showToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);

  // Media items: [{ id, uri, isVideo, name }]
  const [mediaItems, setMediaItems] = useState([]);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [cameraOpen, setCameraOpen] = useState(false);

  // Image Tools state
  const [activeTool, setActiveTool] = useState(null);
  const [filtersEditorOpen, setFiltersEditorOpen] = useState(false);
  const [cropEditorOpen, setCropEditorOpen] = useState(false);
  const [rotateEditorOpen, setRotateEditorOpen] = useState(false);
  const [adjustEditorOpen, setAdjustEditorOpen] = useState(false);
  const [stickersEditorOpen, setStickersEditorOpen] = useState(false);
  const [textEditorOpen, setTextEditorOpen] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [filterId, setFilterId] = useState('original');
  const [cropRatio, setCropRatio] = useState('free');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [adjustments, setAdjustments] = useState(() => ({ ...DEFAULT_ADJUSTMENTS }));
  const [stickers, setStickers] = useState([]);
  const [textOverlay, setTextOverlay] = useState('');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [textFont, setTextFont] = useState('default');
  const [selectedMusic, setSelectedMusic] = useState(null);
  const [musicPickerOpen, setMusicPickerOpen] = useState(false);
  const [locationSticker, setLocationSticker] = useState(null);
  const [draggingLocation, setDraggingLocation] = useState(false);
  const [locationControlsActive, setLocationControlsActive] = useState(true);

  // HUBBs Details & Scheduling
  const [caption, setCaption] = useState('');
  const [schedulingEnabled, setSchedulingEnabled] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [mediaLayout, setMediaLayout] = useState('carousel');

  // Drafts & Publish Preview
  const [drafts, setDrafts] = useState(() => loadSavedDrafts());
  const [lastSavedText, setLastSavedText] = useState('Not yet');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    return () => {
      stopActiveAudio();
    };
  }, []);

  const activeMedia = mediaItems[activeMediaIndex] || mediaItems[0] || null;

  const activePresetFilterCss = useMemo(() => {
    return FILTER_PRESETS.find((f) => f.id === filterId)?.css || '';
  }, [filterId]);

  const adjustmentFilterCss = useMemo(() => {
    return buildAdjustmentFilterCss(adjustments);
  }, [adjustments]);

  const computedFilterCss = useMemo(() => {
    return [activePresetFilterCss, adjustmentFilterCss].filter(Boolean).join(' ');
  }, [activePresetFilterCss, adjustmentFilterCss]);

  const mediaOpacity = useMemo(() => {
    return Math.max(0, Math.min(1, (adjustments.opacity ?? 100) / 100));
  }, [adjustments.opacity]);

  const computedTransformCss = useMemo(() => {
    const parts = [];
    if (rotation) parts.push(`rotate(${rotation}deg)`);
    if (flipH) parts.push('scaleX(-1)');
    if (zoom !== 1) parts.push(`scale(${zoom})`);
    return parts.join(' ') || 'none';
  }, [rotation, flipH, zoom]);

  const activeCropClass = useMemo(() => {
    return CROP_RATIOS.find((c) => c.id === cropRatio)?.className || 'aspect-[4/3]';
  }, [cropRatio]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const added = files.map((file, idx) => ({
      id: `media_${Date.now()}_${idx}`,
      uri: createLocalMediaUrl(file),
      isVideo: file.type.startsWith('video/'),
      name: file.name,
    }));

    setMediaItems((prev) => {
      const next = [...prev, ...added];
      setActiveMediaIndex(prev.length);
      return next;
    });
    e.target.value = '';
  };

  const handleCameraCapture = (dataUrl) => {
    if (!dataUrl) return;
    const captured = {
      id: `cam_${Date.now()}`,
      uri: dataUrl,
      isVideo: false,
      name: 'Camera Capture',
    };
    setMediaItems((prev) => {
      const next = [...prev, captured];
      setActiveMediaIndex(prev.length);
      return next;
    });
    setCameraOpen(false);
    showToast('Photo captured!', 'success');
  };

  const handleRemoveMedia = (id) => {
    setMediaItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      setActiveMediaIndex((cur) => Math.max(0, Math.min(cur, next.length - 1)));
      return next;
    });
  };

  const handleToolClick = (toolId) => {
    if (toolId === 'filters') {
      setFiltersEditorOpen(true);
      setActiveTool(null);
      return;
    }
    if (toolId === 'crop') {
      setCropEditorOpen(true);
      setActiveTool(null);
      return;
    }
    if (toolId === 'rotate') {
      setRotateEditorOpen(true);
      setActiveTool(null);
      return;
    }
    if (toolId === 'adjust') {
      setAdjustEditorOpen(true);
      setActiveTool(null);
      return;
    }
    if (toolId === 'stickers') {
      setStickersEditorOpen(true);
      setActiveTool(null);
      return;
    }
    if (toolId === 'text') {
      setTextEditorOpen(true);
      setActiveTool(null);
      return;
    }
    if (toolId === 'music') {
      setMusicPickerOpen(true);
      setActiveTool('music');
      return;
    }
    if (toolId === 'location') {
      setLocationSheetOpen(true);
      setActiveTool(null);
      return;
    }
    setActiveTool((prev) => (prev === toolId ? null : toolId));
  };

  const handleAdjustLocationScale = (delta) => {
    setLocationSticker((prev) => {
      if (!prev) return prev;
      const nextScale = Math.max(0.6, Math.min(2.2, Number(((prev.scale ?? 1) + delta).toFixed(2))));
      return { ...prev, scale: nextScale };
    });
  };

  const handleCanvasPointerMove = (e) => {
    if (!draggingLocation || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
    setLocationSticker((prev) => (prev ? { ...prev, x: xPct, y: yPct } : prev));
  };

  const handleCanvasPointerUp = () => {
    if (draggingLocation) setDraggingLocation(false);
  };

  const handleRemoveSticker = (id) => {
    setStickers((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSaveDraft = () => {
    if (mediaItems.length === 0 && !caption.trim() && !selectedMusic && !locationSticker) {
      showToast('Nothing to save yet', 'error', 'Add media or a caption before saving a draft.');
      return;
    }

    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newDraft = {
      id: `draft_${Date.now()}`,
      savedAt: now.toLocaleString(),
      savedTimeShort: timeLabel,
      caption,
      mediaItems,
      filterId,
      cropRatio,
      zoom,
      rotation,
      flipH,
      adjustments,
      stickers,
      textOverlay,
      textColor,
      textFont,
      selectedMusic,
      locationSticker,
      schedulingEnabled,
      scheduleDate,
      scheduleTime,
      mediaLayout,
    };

    const updated = [newDraft, ...drafts].slice(0, 12);
    setDrafts(updated);
    saveDraftsToStorage(updated);
    setLastSavedText(timeLabel);
    showToast('Saved to Drafts!', 'success');
  };

  const handleLoadDraft = (draft) => {
    setCaption(draft.caption || '');
    setMediaItems(Array.isArray(draft.mediaItems) ? draft.mediaItems : []);
    setActiveMediaIndex(0);
    setFilterId(draft.filterId === 'normal' ? 'original' : draft.filterId || 'original');
    setCropRatio(draft.cropRatio === 'original' ? 'free' : draft.cropRatio || 'free');
    setZoom(draft.zoom ?? 1);
    setRotation(draft.rotation ?? 0);
    setFlipH(Boolean(draft.flipH));
    setAdjustments({ ...DEFAULT_ADJUSTMENTS, ...(draft.adjustments || {}) });
    setStickers(Array.isArray(draft.stickers) ? draft.stickers : []);
    setTextOverlay(draft.textOverlay || '');
    setTextColor(draft.textColor || '#FFFFFF');
    setTextFont(draft.textFont || 'default');
    setSelectedMusic(draft.selectedMusic || null);
    setLocationSticker(
      draft.locationSticker ||
        (draft.locationName
          ? { name: draft.locationName, address: '', x: 50, y: 82, scale: 1 }
          : null)
    );
    setSchedulingEnabled(Boolean(draft.schedulingEnabled));
    setScheduleDate(draft.scheduleDate || '');
    setScheduleTime(draft.scheduleTime || '');
    setMediaLayout(draft.mediaLayout || 'carousel');
    setLastSavedText(draft.savedTimeShort || 'Loaded');
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
    showToast('Draft loaded', 'success');
  };

  const handleDeleteDraft = (id) => {
    const updated = drafts.filter((d) => d.id !== id);
    setDrafts(updated);
    saveDraftsToStorage(updated);
    showToast('Draft removed', 'success');
  };

  const handleStartNewHubb = () => {
    setMediaItems([]);
    setActiveMediaIndex(0);
    setCaption('');
    setFilterId('original');
    setCropRatio('free');
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setAdjustments({ ...DEFAULT_ADJUSTMENTS });
    setStickers([]);
    setTextOverlay('');
    setTextColor('#FFFFFF');
    setTextFont('default');
    setSelectedMusic(null);
    setLocationSticker(null);
    setSchedulingEnabled(false);
    setScheduleDate('');
    setScheduleTime('');
    setMediaLayout('carousel');
    setActiveTool(null);
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenPreview = () => {
    if (mediaItems.length === 0) {
      showToast(
        'Please add a photo or video first',
        'error',
        'Use Camera or Add Photos/Videos before continuing.'
      );
      topAnchorRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setPreviewOpen(true);
  };

  const handlePublishStory = async () => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to publish stories.');
      return;
    }
    if (mediaItems.length === 0) {
      showToast('Please add media first', 'error');
      return;
    }

    setPublishing(true);
    stopActiveAudio();

    try {
      const now = Date.now();
      const primary = activeMedia || mediaItems[0];
      const newStory = {
        id: `story_${now}`,
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorAvatar: currentUser.avatarUrl,
        mediaUri: primary.uri,
        isVideo: primary.isVideo,
        caption: caption.trim() || 'Shared a new HUBB ✨',
        timeAgo: schedulingEnabled && scheduleDate ? `Scheduled · ${scheduleDate}` : 'Just now',
        createdAt: now,
        expiresAt: now + 24 * 60 * 60 * 1000,
        music: selectedMusic || undefined,
        location: locationSticker ? { ...locationSticker } : undefined,
        filterCss: computedFilterCss || undefined,
        transformCss: computedTransformCss !== 'none' ? computedTransformCss : undefined,
        textOverlay: textOverlay.trim()
          ? { text: textOverlay.trim(), color: textColor }
          : undefined,
        stickers: stickers.length > 0 ? stickers.map((s) => s.emoji) : undefined,
      };

      await storyService.addStory(newStory);
      showToast(
        selectedMusic
          ? `Story published with "${selectedMusic.title}"!`
          : 'Story published to your HUBBs!',
        'success'
      );
      setPreviewOpen(false);
      navigate('/');
    } catch {
      showToast('Could not publish right now', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const imageTools = [
    { id: 'filters', label: 'Filters', icon: Aperture, active: filterId !== 'original' },
    { id: 'crop', label: 'Crop', icon: Crop, active: cropRatio !== 'free' || zoom !== 1 },
    { id: 'rotate', label: 'Rotate', icon: RotateCw, active: rotation !== 0 || flipH },
    {
      id: 'adjust',
      label: 'Adjust',
      icon: SlidersHorizontal,
      active: isAdjustmentsModified(adjustments),
    },
    { id: 'stickers', label: 'Stickers', icon: Star, active: stickers.length > 0 },
    { id: 'text', label: 'Text', icon: Type, active: Boolean(textOverlay.trim()) },
    { id: 'music', label: 'Music', icon: Music, active: Boolean(selectedMusic) },
    { id: 'location', label: 'Location', icon: MapPin, active: Boolean(locationSticker) },
  ];

  const renderMediaCanvas = (compact = false) => {
    if (mediaItems.length === 0) return null;

    const showMultiLayout = mediaItems.length >= 2 && mediaLayout !== 'carousel';

    return (
      <div
        ref={compact ? undefined : canvasRef}
        onPointerMove={compact ? undefined : handleCanvasPointerMove}
        onPointerUp={compact ? undefined : handleCanvasPointerUp}
        onPointerLeave={compact ? undefined : handleCanvasPointerUp}
        className={`relative overflow-hidden rounded-2xl bg-[#140C2C] ${
          compact ? 'mx-auto aspect-[9/14] max-h-[420px] w-full max-w-[270px]' : activeCropClass
        }`}
      >
        {showMultiLayout ? (
          <div
            className={`grid h-full w-full gap-1 ${
              mediaLayout === 'split-v'
                ? 'grid-cols-2'
                : mediaLayout === 'split-h'
                  ? 'grid-rows-2'
                  : 'grid-cols-2 grid-rows-2'
            }`}
          >
            {mediaItems.slice(0, mediaLayout === 'grid' ? 4 : 2).map((item) =>
              item.isVideo ? (
                <video
                  key={item.id}
                  src={item.uri}
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                  style={{
                    filter: computedFilterCss || undefined,
                    transform: computedTransformCss,
                    opacity: mediaOpacity,
                  }}
                />
              ) : (
                <img
                  key={item.id}
                  src={item.uri}
                  alt={item.name || 'Selected media'}
                  className="h-full w-full object-cover"
                  style={{
                    filter: computedFilterCss || undefined,
                    transform: computedTransformCss,
                    opacity: mediaOpacity,
                  }}
                />
              )
            )}
          </div>
        ) : activeMedia?.isVideo ? (
          <video
            src={activeMedia.uri}
            controls
            playsInline
            muted
            className="h-full w-full object-cover transition-all duration-200"
            style={{
              filter: computedFilterCss || undefined,
              transform: computedTransformCss,
              opacity: mediaOpacity,
            }}
          />
        ) : (
          <img
            src={activeMedia?.uri}
            alt={activeMedia?.name || 'Selected media'}
            className="h-full w-full object-cover transition-all duration-200"
            style={{
              filter: computedFilterCss || undefined,
              transform: computedTransformCss,
              opacity: mediaOpacity,
            }}
          />
        )}

        {/* Text Overlay */}
        {textOverlay.trim() && (
          <div className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 text-center">
            <span
              className={`inline-block rounded-xl bg-black/35 px-3.5 py-1.5 text-lg drop-shadow-md backdrop-blur-[2px] ${getTextFontClass(
                textFont
              )}`}
              style={{ color: textColor }}
            >
              {textOverlay}
            </span>
          </div>
        )}

        {/* Sticker Overlays */}
        {stickers.length > 0 && (
          <div className="absolute right-3 top-3 flex flex-wrap justify-end gap-1.5">
            {stickers.map((stk) => (
              <button
                key={stk.id}
                type="button"
                onClick={() => !compact && handleRemoveSticker(stk.id)}
                title={compact ? undefined : 'Click to remove sticker'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-xl shadow-md backdrop-blur-sm transition hover:scale-110"
              >
                {stk.emoji}
              </button>
            ))}
          </div>
        )}

        {/* Adjustable & Zoomable Location Sticker Overlay */}
        {locationSticker && (
          <div
            onPointerDown={(e) => {
              if (compact) return;
              e.stopPropagation();
              setLocationControlsActive(true);
              setDraggingLocation(true);
            }}
            onWheel={(e) => {
              if (compact) return;
              e.preventDefault();
              e.stopPropagation();
              handleAdjustLocationScale(e.deltaY < 0 ? 0.1 : -0.1);
            }}
            style={{
              left: `${locationSticker.x ?? 50}%`,
              top: `${locationSticker.y ?? 82}%`,
              transform: `translate(-50%, -50%) scale(${locationSticker.scale ?? 1})`,
            }}
            className={`group absolute z-20 select-none ${
              compact ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'
            }`}
          >
            {!compact && locationControlsActive && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="mb-1.5 flex items-center justify-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white shadow-md backdrop-blur-sm"
              >
                <button
                  type="button"
                  onClick={() => handleAdjustLocationScale(-0.15)}
                  aria-label="Zoom out location sticker"
                  className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-white/20"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="min-w-[32px] text-center">
                  {Math.round((locationSticker.scale ?? 1) * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => handleAdjustLocationScale(0.15)}
                  aria-label="Zoom in location sticker"
                  className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-white/20"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setLocationSticker(null)}
                  aria-label="Remove location sticker"
                  className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-red-300 hover:bg-red-500/40 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-black/60 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg ring-1 ring-white/25 backdrop-blur-md">
              <MapPin className="h-3.5 w-3.5 fill-[#FF3B8A] text-[#FF3B8A]" />
              {locationSticker.name}
            </span>
          </div>
        )}

        {/* Bottom Music Badge */}
        {selectedMusic && (
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-end gap-2">
            <MusicBadge
              variant="story-sticker"
              contextId={compact ? 'share-hubbs-preview' : 'share-hubbs-editor'}
              music={selectedMusic}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      ref={topAnchorRef}
      className="min-h-screen bg-gradient-to-b from-[#EBE8FD] via-[#F2F0FF] to-[#E8E4FC] text-[#1E1B4B] dark:from-cosmic-bg dark:via-cosmic-bgAlt dark:to-cosmic-bg dark:text-white"
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
        aria-label="Add photos or videos"
      />

      {/* Sticky Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-purple-200/70 bg-gradient-to-r from-[#EEF1FF]/95 via-[#F4F2FF]/95 to-[#EEF1FF]/95 px-4 py-3 backdrop-blur-md dark:border-cosmic-border dark:from-cosmic-surface/95 dark:via-cosmic-bgAlt/95 dark:to-cosmic-surface/95 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1440px] items-center gap-4">
          <button
            type="button"
            onClick={() => {
              stopActiveAudio();
              goBack(navigate, '/');
            }}
            className="focus-ring inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6333EA] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>

          <div className="min-w-0">
            <h1 className="truncate font-display text-base font-bold leading-tight text-[#1E1B4B] dark:text-white sm:text-lg">
              Share HUBBs
            </h1>
            <p className="truncate text-xs text-[#6B7280] dark:text-cosmic-muted">
              Share your vibe with the world! ✨
            </p>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="mx-auto w-full max-w-[1440px] space-y-5 px-3 pb-28 pt-5 sm:px-6">
        {/* Card 1: Media */}
        <section className="rounded-2xl border border-purple-100/90 bg-white p-5 shadow-sm dark:border-cosmic-border dark:bg-cosmic-surface sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
              Media
            </h2>
            {mediaItems.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-[#7C3AED] hover:bg-purple-100 dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Camera
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-hubble-gradient px-3 py-1 text-xs font-semibold text-white shadow-sm hover:brightness-105"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add More
                </button>
              </div>
            )}
          </div>

          {mediaItems.length === 0 ? (
            <div className="rounded-2xl border border-purple-100/80 bg-[#FDFCFF] px-4 py-10 dark:border-cosmic-border dark:bg-cosmic-elevated/40">
              {/* Camera Option */}
              <div className="flex flex-col items-center justify-center">
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="focus-ring group flex flex-col items-center rounded-2xl px-8 py-3 transition hover:bg-purple-50/80 dark:hover:bg-cosmic-elevated"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white shadow-md transition group-hover:scale-105">
                    <Camera className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="mt-2.5 text-sm font-bold text-[#1E1B4B] dark:text-white">
                    Camera
                  </span>
                  <span className="mt-0.5 text-xs text-[#6B7280] dark:text-cosmic-muted">
                    Take a photo/video
                  </span>
                </button>
              </div>

              {/* OR Divider */}
              <div className="mx-auto my-4 flex max-w-2xl items-center gap-4">
                <div className="h-px flex-1 bg-gray-200/80 dark:bg-cosmic-border" />
                <span className="text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-cosmic-muted">
                  OR
                </span>
                <div className="h-px flex-1 bg-gray-200/80 dark:bg-cosmic-border" />
              </div>

              {/* Add Photos/Videos Option */}
              <div className="flex flex-col items-center justify-center">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="focus-ring group flex flex-col items-center rounded-2xl px-8 py-3 transition hover:bg-purple-50/80 dark:hover:bg-cosmic-elevated"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white shadow-md transition group-hover:scale-105">
                    <ImagePlus className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="mt-2.5 text-sm font-bold text-[#1E1B4B] dark:text-white">
                    Add Photos/Videos
                  </span>
                  <span className="mt-0.5 text-xs text-[#6B7280] dark:text-cosmic-muted">
                    Upload from device
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {renderMediaCanvas(false)}

              {/* Media Thumbnail Strip */}
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {mediaItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      idx === activeMediaIndex
                        ? 'border-[#7C3AED] ring-2 ring-purple-300'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveMediaIndex(idx)}
                      className="h-full w-full"
                    >
                      {item.isVideo ? (
                        <video src={item.uri} muted className="h-full w-full object-cover" />
                      ) : (
                        <img
                          src={item.uri}
                          alt={item.name || `Media ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveMedia(item.id)}
                      aria-label="Remove media item"
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white hover:bg-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Card 2: Image Tools */}
        <section className="rounded-2xl border border-purple-100/90 bg-white p-5 shadow-sm dark:border-cosmic-border dark:bg-cosmic-surface sm:p-6">
          <h2 className="mb-5 font-display text-base font-bold text-[#1E1B4B] dark:text-white">
            Image Tools
          </h2>

          <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
            {imageTools.map((tool) => {
              const ToolIcon = tool.icon;
              const isSelected = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleToolClick(tool.id)}
                  className={`focus-ring relative flex flex-col items-center justify-center gap-2 rounded-2xl px-3 py-4 transition ${
                    isSelected
                      ? 'bg-purple-50 ring-2 ring-[#7C3AED]/40 dark:bg-cosmic-elevated dark:ring-cosmic-accent/50'
                      : 'hover:bg-purple-50/60 dark:hover:bg-cosmic-elevated/60'
                  }`}
                >
                  {tool.active && (
                    <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-[#7C3AED] dark:bg-cosmic-accent" />
                  )}
                  <ToolIcon
                    className="h-6 w-6 text-[#7C3AED] dark:text-cosmic-accent"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium text-[#4B5563] dark:text-cosmic-muted">
                    {tool.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Attached Location Bar (with quick Zoom In / Zoom Out & Change) */}
          {locationSticker && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-purple-200 bg-purple-50/70 px-4 py-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3EEFF] text-[#EC4899] dark:bg-cosmic-surface">
                  <MapPin className="h-4 w-4 fill-[#EC4899] text-[#EC4899]" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#1E1B4B] dark:text-white">
                    {locationSticker.name}
                  </p>
                  <p className="truncate text-[11px] text-[#6B7280] dark:text-cosmic-muted">
                    Drag on post to position · Size {Math.round((locationSticker.scale ?? 1) * 100)}%
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAdjustLocationScale(-0.15)}
                  aria-label="Zoom out location"
                  className="focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#7C3AED] shadow-2xs hover:bg-purple-100 dark:bg-cosmic-surface dark:text-cosmic-accent"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleAdjustLocationScale(0.15)}
                  aria-label="Zoom in location"
                  className="focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#7C3AED] shadow-2xs hover:bg-purple-100 dark:bg-cosmic-surface dark:text-cosmic-accent"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setLocationSheetOpen(true)}
                >
                  Change
                </Button>
                <button
                  type="button"
                  aria-label="Remove location"
                  onClick={() => setLocationSticker(null)}
                  className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Attached Music Bar */}
          {selectedMusic && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-purple-200 bg-purple-50/70 px-4 py-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-hubble-gradient text-white">
                  <Music className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#1E1B4B] dark:text-white">
                    {selectedMusic.title} · {selectedMusic.artist}
                  </p>
                  <p className="text-[11px] text-[#6B7280] dark:text-cosmic-muted">
                    {formatDurationSeconds(selectedMusic.clipStartSec)} –{' '}
                    {formatDurationSeconds(
                      selectedMusic.clipStartSec + selectedMusic.clipDurationSec
                    )}{' '}
                    ({selectedMusic.clipDurationSec}s clip)
                  </p>
                </div>
              </div>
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
                  aria-label="Remove music"
                  onClick={() => {
                    stopActiveAudio();
                    setSelectedMusic(null);
                  }}
                  className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Card 3: HUBBs Details & Scheduling */}
        <section className="rounded-2xl border border-purple-100/90 bg-white p-5 shadow-sm dark:border-cosmic-border dark:bg-cosmic-surface sm:p-6">
          <h2 className="mb-6 text-center font-display text-base font-bold text-[#1E1B4B] dark:text-white">
            HUBBs Details &amp; Scheduling
          </h2>

          {/* Caption / HUBBs Text */}
          <div>
            <label
              htmlFor="hubbs-caption"
              className="mb-2 block text-sm font-bold text-[#1E1B4B] dark:text-white"
            >
              Caption / HUBBs Text
            </label>
            <textarea
              id="hubbs-caption"
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={'Write a HUBB caption...\n#hashtags @mentions'}
              className="focus-ring w-full resize-y rounded-xl border border-gray-200 bg-[#FAFAFE] px-4 py-3 text-sm text-[#1E1B4B] placeholder:text-gray-400 dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white dark:placeholder:text-cosmic-muted/70"
            />
          </div>

          <hr className="my-5 border-gray-100 dark:border-cosmic-border" />

          {/* Scheduling */}
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-[#1E1B4B] dark:text-white">Scheduling</span>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-gray-400 dark:text-cosmic-muted">
                  {schedulingEnabled ? 'Enabled' : 'Disabled'}
                </span>
                <Switch
                  checked={schedulingEnabled}
                  onChange={setSchedulingEnabled}
                  label="Enable scheduling"
                />
              </div>
            </div>

            {schedulingEnabled && (
              <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/60 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="schedule-date"
                    className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#4C1D95] dark:text-cosmic-accent"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Publish Date
                  </label>
                  <input
                    id="schedule-date"
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="focus-ring w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs text-[#1E1B4B] dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="schedule-time"
                    className="mb-1 block text-xs font-semibold text-[#4C1D95] dark:text-cosmic-accent"
                  >
                    Publish Time
                  </label>
                  <input
                    id="schedule-time"
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="focus-ring w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs text-[#1E1B4B] dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>

          <hr className="my-5 border-gray-100 dark:border-cosmic-border" />

          {/* Media Layouts */}
          <div>
            <p className="text-sm font-bold text-[#1E1B4B] dark:text-white">Media Layouts</p>
            {mediaItems.length < 2 ? (
              <p className="mt-1.5 text-xs text-[#6B7280] dark:text-cosmic-muted">
                Upload two or more media items to enable layouts.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {MEDIA_LAYOUTS.map((layout) => (
                  <button
                    key={layout.id}
                    type="button"
                    onClick={() => setMediaLayout(layout.id)}
                    className={`focus-ring inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      mediaLayout === layout.id
                        ? 'bg-hubble-gradient text-white shadow-sm'
                        : 'border border-purple-200 bg-white text-[#4C1D95] hover:bg-purple-50 dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    {layout.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Card 4: Drafts */}
        <section className="rounded-2xl border border-purple-100/90 bg-white p-5 shadow-sm dark:border-cosmic-border dark:bg-cosmic-surface sm:p-6">
          <h2 className="mb-6 text-center font-display text-base font-bold text-[#1E1B4B] dark:text-white">
            Drafts ({drafts.length})
          </h2>

          {drafts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3EFFE] text-[#8B5CF6] dark:bg-cosmic-elevated dark:text-cosmic-accent">
                <Inbox className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="mt-3.5 text-sm font-bold text-[#1E1B4B] dark:text-white">
                No Drafts Yet
              </p>
              <p className="mt-1 text-xs text-[#6B7280] dark:text-cosmic-muted">
                Your saved HUBBs will appear here.
              </p>
              <button
                type="button"
                onClick={handleStartNewHubb}
                className="focus-ring mt-4 rounded-xl border border-purple-200 bg-white px-5 py-2 text-xs font-semibold text-[#7C3AED] transition hover:bg-purple-50 dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
              >
                Start a new HUBB
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {drafts.map((draft) => (
                <div
                  key={draft.id}
                  className="flex items-center gap-3 rounded-2xl border border-purple-100 bg-[#FAF9FF] p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-purple-100 dark:bg-cosmic-surface">
                    {draft.mediaItems?.[0]?.uri ? (
                      draft.mediaItems[0].isVideo ? (
                        <video
                          src={draft.mediaItems[0].uri}
                          muted
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={draft.mediaItems[0].uri}
                          alt="Draft preview"
                          className="h-full w-full object-cover"
                        />
                      )
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#8B5CF6]">
                        <FileText className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#1E1B4B] dark:text-white">
                      {draft.caption?.trim() || 'Untitled HUBB Draft'}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#6B7280] dark:text-cosmic-muted">
                      Saved {draft.savedTimeShort || draft.savedAt}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLoadDraft(draft)}
                        className="text-[11px] font-bold text-[#7C3AED] hover:underline dark:text-cosmic-accent"
                      >
                        Load Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDraft(draft.id)}
                        className="text-[11px] font-semibold text-red-500 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Fixed Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 border-t border-purple-200/80 bg-white/95 px-3 py-3 backdrop-blur-md dark:border-cosmic-border dark:bg-cosmic-surface/95 sm:px-6">
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Save as Draft */}
          <button
            type="button"
            onClick={handleSaveDraft}
            className="focus-ring flex items-center gap-3 rounded-xl border-2 border-[#7C3AED] bg-white px-4 py-2.5 text-left transition hover:bg-purple-50/70 active:scale-[0.99] dark:border-cosmic-accent dark:bg-cosmic-elevated dark:hover:bg-cosmic-elevated/80"
          >
            <FileText
              className="h-5 w-5 shrink-0 text-[#4C1D95] dark:text-cosmic-accent"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight text-[#1E1B4B] dark:text-white">
                Save as Draft
              </p>
              <p className="truncate text-[11px] text-[#6B7280] dark:text-cosmic-muted">
                Last saved: {lastSavedText}
              </p>
            </div>
          </button>

          {/* Next -> Preview and publish */}
          <button
            type="button"
            onClick={handleOpenPreview}
            className="focus-ring relative flex items-center justify-center rounded-xl bg-gradient-to-r from-[#7C3AED] via-[#7B42F6] to-[#6333EA] px-4 py-2.5 text-white shadow-md transition hover:brightness-105 active:scale-[0.99]"
          >
            <div className="text-center">
              <p className="inline-flex items-center gap-1.5 text-sm font-bold leading-tight">
                Next
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </p>
              <p className="text-[11px] text-white/80">Preview and publish</p>
            </div>
          </button>
        </div>
      </footer>

      {/* Full-screen Filters Editor */}
      <FiltersEditorOverlay
        open={filtersEditorOpen}
        onClose={() => setFiltersEditorOpen(false)}
        media={activeMedia}
        filterId={filterId}
        onChangeFilter={setFilterId}
        extraFilterCss={adjustmentFilterCss}
        transformCss={computedTransformCss}
        onRequestUpload={() => fileInputRef.current?.click()}
      />

      {/* Full-screen Crop & Aspect Editor */}
      <CropEditorOverlay
        open={cropEditorOpen}
        onClose={() => setCropEditorOpen(false)}
        media={activeMedia}
        cropRatio={cropRatio}
        zoom={zoom}
        onChangeCropRatio={setCropRatio}
        onChangeZoom={setZoom}
        filterCss={computedFilterCss}
        rotation={rotation}
        flipH={flipH}
        onRequestUpload={() => fileInputRef.current?.click()}
      />

      {/* Full-screen Rotate Editor */}
      <RotateEditorOverlay
        open={rotateEditorOpen}
        onClose={() => setRotateEditorOpen(false)}
        media={activeMedia}
        rotation={rotation}
        onApplyRotation={setRotation}
        filterCss={computedFilterCss}
        flipH={flipH}
        zoom={zoom}
        onRequestUpload={() => fileInputRef.current?.click()}
      />

      {/* Full-screen Adjust Editor */}
      <AdjustEditorOverlay
        open={adjustEditorOpen}
        onClose={() => setAdjustEditorOpen(false)}
        media={activeMedia}
        adjustments={adjustments}
        onApplyAdjustments={setAdjustments}
        presetFilterCss={activePresetFilterCss}
        transformCss={computedTransformCss}
        onRequestUpload={() => fileInputRef.current?.click()}
      />

      {/* Full-screen Stickers Editor */}
      <StickersEditorOverlay
        open={stickersEditorOpen}
        onClose={() => setStickersEditorOpen(false)}
        media={activeMedia}
        stickers={stickers}
        onApplyStickers={setStickers}
        filterCss={computedFilterCss || 'none'}
        transformCss={computedTransformCss}
        opacity={mediaOpacity}
        onRequestUpload={() => fileInputRef.current?.click()}
      />

      {/* Full-screen Text Editor */}
      <TextEditorOverlay
        open={textEditorOpen}
        onClose={() => setTextEditorOpen(false)}
        media={activeMedia}
        textOverlay={textOverlay}
        textColor={textColor}
        textFont={textFont}
        onApplyText={({ text, color, font }) => {
          setTextOverlay(text);
          setTextColor(color);
          setTextFont(font);
        }}
        filterCss={computedFilterCss || 'none'}
        transformCss={computedTransformCss}
        opacity={mediaOpacity}
        onRequestUpload={() => fileInputRef.current?.click()}
      />

      {/* Camera Capture Modal */}
      <CameraCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onSendPhoto={handleCameraCapture}
      />

      {/* Add Music to HUBB Bottom Sheet */}
      <AddMusicSheet
        open={musicPickerOpen}
        onClose={() => setMusicPickerOpen(false)}
        selectedMusic={selectedMusic}
        onSelectMusic={(music) => {
          setSelectedMusic(music);
          if (music) {
            showToast(`Added "${music.title}" to your HUBB!`, 'success');
          } else {
            showToast('Music removed', 'success');
          }
        }}
      />

      {/* Add Location to HUBB Bottom Sheet */}
      <AddLocationSheet
        open={locationSheetOpen}
        onClose={() => setLocationSheetOpen(false)}
        selectedLocation={locationSticker}
        onSelectLocation={(loc) => {
          if (!loc) {
            setLocationSticker(null);
            showToast('Location removed', 'success');
            return;
          }
          setLocationSticker((prev) => ({
            name: loc.name,
            address: loc.address || '',
            x: prev?.x ?? 50,
            y: prev?.y ?? 80,
            scale: prev?.scale ?? 1,
          }));
          setLocationControlsActive(true);
          showToast(`Added "${loc.name}" — drag or zoom on your post!`, 'success');
        }}
      />

      {/* Preview & Publish Modal */}
      <AdaptiveModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Preview & Publish"
        subtitle="Review your HUBB story before sharing it with the world"
        maxWidthClass="md:max-w-lg"
      >
        <div className="space-y-4">
          {renderMediaCanvas(true)}

          {caption.trim() && (
            <div className="rounded-xl border border-purple-100 bg-[#FAF9FF] p-3 text-xs text-[#1E1B4B] dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white">
              <p className="mb-1 font-bold text-[#4C1D95] dark:text-cosmic-accent">Caption</p>
              <p className="whitespace-pre-wrap">{caption}</p>
            </div>
          )}

          {schedulingEnabled && (scheduleDate || scheduleTime) && (
            <div className="flex items-center gap-2 rounded-xl border border-purple-100 bg-purple-50/70 px-3 py-2 text-xs font-medium text-[#4C1D95] dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent">
              <Clock className="h-4 w-4" />
              Scheduled for {scheduleDate || 'Today'} {scheduleTime ? `at ${scheduleTime}` : ''}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setPreviewOpen(false)}>
              Back to Edit
            </Button>
            <Button
              onClick={handlePublishStory}
              loading={publishing}
              leftIcon={<Check className="h-4 w-4" />}
            >
              Publish HUBB Story
            </Button>
          </div>
        </div>
      </AdaptiveModal>
    </div>
  );
}
