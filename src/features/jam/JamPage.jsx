import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Heart,
  MessageSquare,
  Mic,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  Search,
  Share2,
  UserPlus,
  Users,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { concertService, musicService, musicSessionService, podcastService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  FeedCardSkeleton,
  Input,
} from '@/components/ui';
import {
  setAudioMuted,
  stopActiveAudio,
  subscribeAudioState,
  toggleAudioClip,
} from '@/features/music/audioController';
import { formatCompactCount } from '@/utils/format';
import { ConcertDetailModal } from './ConcertDetailModal';
import { ShareConcertModal } from './ShareConcertModal';
import { VirtualConcertStreamModal } from './VirtualConcertStreamModal';
import { CreatePodcastModal } from './CreatePodcastModal';
import { ConcertParticipantsModal } from './ConcertParticipantsModal';
import { CreateMusicSessionModal } from './CreateMusicSessionModal';
import { MusicSessionParticipantsModal } from './MusicSessionParticipantsModal';
import { VirtualMusicSessionModal } from './VirtualMusicSessionModal';
import { PrivateParticipantChatModal } from './PrivateParticipantChatModal';

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

export default function JamPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const showToast = useToastStore((s) => s.showToast);

  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const storeConcertsRaw = useAppStore((s) => s.concerts);
  const concertBookingsRaw = useAppStore((s) => s.concertBookings);
  const concertRemindersRaw = useAppStore((s) => s.concertReminders);
  const notificationsRaw = useAppStore((s) => s.notifications);
  const storePodcastsRaw = useAppStore((s) => s.podcasts);
  const likedPodcastsRaw = useAppStore((s) => s.likedPodcasts);
  const savedConcertIdsRaw = useAppStore((s) => s.savedConcertIds);
  const savedPodcastIdsRaw = useAppStore((s) => s.savedPodcastIds);
  const savedMusicIdsRaw = useAppStore((s) => s.savedMusicIds);
  const concertParticipantsRaw = useAppStore((s) => s.concertParticipants);
  const storeMusicSessionsRaw = useAppStore((s) => s.musicSessions);
  const musicSessionParticipantsRaw = useAppStore((s) => s.musicSessionParticipants);
  const storeSongsRaw = useAppStore((s) => s.songs);
  const jamMusicMuted = useAppStore((s) => Boolean(s.jamMusicMuted));
  const setJamMusicMuted = useAppStore((s) => s.setJamMusicMuted);

  const storeConcerts = storeConcertsRaw || EMPTY_ARRAY;
  const concertBookings = concertBookingsRaw || EMPTY_ARRAY;
  const concertReminders = concertRemindersRaw || EMPTY_OBJECT;
  const notifications = notificationsRaw || EMPTY_ARRAY;
  const storePodcasts = storePodcastsRaw || EMPTY_ARRAY;
  const likedPodcasts = likedPodcastsRaw || EMPTY_OBJECT;
  const savedConcertIds = savedConcertIdsRaw || EMPTY_OBJECT;
  const savedPodcastIds = savedPodcastIdsRaw || EMPTY_OBJECT;
  const savedMusicIds = savedMusicIdsRaw || EMPTY_OBJECT;
  const concertParticipants = concertParticipantsRaw || EMPTY_OBJECT;
  const storeMusicSessions = storeMusicSessionsRaw || EMPTY_ARRAY;
  const musicSessionParticipants = musicSessionParticipantsRaw || EMPTY_OBJECT;
  const storeSongs = storeSongsRaw || EMPTY_ARRAY;

  const currentUserId = session?.userId || currentUser?.id || 'usr_hymasri';
  const preAlertCheckedRef = useRef(false);

  // Jam sub-sections: 'concerts' | 'music' | 'podcasts'
  const [activeTab, setActiveTab] = useState('concerts');
  const [loading, setLoading] = useState(
    () =>
      storeConcerts.length === 0 &&
      storeMusicSessions.length === 0 &&
      storePodcasts.length === 0
  );
  const [playingKey, setPlayingKey] = useState(null);

  // Virtual Concerts state
  const [categories, setCategories] = useState(['All Categories']);
  const [concertQuery, setConcertQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'live' | 'upcoming' | 'booked'
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [bookingBusyMap, setBookingBusyMap] = useState({});
  const [reminderBusyMap, setReminderBusyMap] = useState({});

  // Podcasts state
  const [podcastCategories, setPodcastCategories] = useState(['All']);
  const [podcastQuery, setPodcastQuery] = useState('');
  const [selectedPodcastCategory, setSelectedPodcastCategory] = useState('All');
  const [createPodcastOpen, setCreatePodcastOpen] = useState(false);

  // Music sessions state
  const [musicGenres, setMusicGenres] = useState(['All']);
  const [musicQuery, setMusicQuery] = useState('');
  const [musicStatusFilter, setMusicStatusFilter] = useState('all'); // 'all' | 'live' | 'upcoming'
  const [selectedMusicGenre, setSelectedMusicGenre] = useState('All');
  const [createMusicOpen, setCreateMusicOpen] = useState(false);
  const [activeMusicSessionId, setActiveMusicSessionId] = useState(null);
  const [musicParticipantsId, setMusicParticipantsId] = useState(null);

  // Modals
  const [detailConcertId, setDetailConcertId] = useState(null);
  const [sharePayload, setSharePayload] = useState(null); // { concert } | { podcast }
  const [activeStreamConcertId, setActiveStreamConcertId] = useState(null);
  const [participantsModal, setParticipantsModal] = useState(null); // { concertId }
  const [privateChatPayload, setPrivateChatPayload] = useState(null); // { participant, contextTitle }

  useEffect(() => {
    const unsubscribe = subscribeAudioState((key) => setPlayingKey(key));
    return () => {
      unsubscribe();
      stopActiveAudio();
    };
  }, []);

  useEffect(() => {
    setAudioMuted(jamMusicMuted);
  }, [jamMusicMuted]);

  useEffect(() => {
    let active = true;
    const hasInitialContent =
      (useAppStore.getState().concerts || EMPTY_ARRAY).length > 0 ||
      (useAppStore.getState().musicSessions || EMPTY_ARRAY).length > 0 ||
      (useAppStore.getState().podcasts || EMPTY_ARRAY).length > 0;
    if (!hasInitialContent) {
      setLoading(true);
    }
    Promise.all([
      concertService.getConcerts(),
      concertService.getFilterOptions(),
      podcastService.getPodcasts(),
      podcastService.getCategories(),
      musicSessionService.getSessions(),
      musicSessionService.getMeta(),
    ])
      .then(([, filterOpts, , podMeta, , musicMeta]) => {
        if (!active) return;
        setCategories(filterOpts.categories);
        setPodcastCategories(podMeta.categories);
        setMusicGenres(musicMeta.genres);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        showToast('Could not load Jam content', 'error');
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  const activeBookingsByConcertId = useMemo(() => {
    const map = {};
    concertBookings.forEach((b) => {
      if (b.userId === currentUserId && b.status !== 'cancelled' && !map[b.concertId]) {
        map[b.concertId] = b;
      }
    });
    return map;
  }, [concertBookings, currentUserId]);

  const activeUserBookedCount = useMemo(
    () => storeConcerts.filter((c) => Boolean(activeBookingsByConcertId[c.id])).length,
    [storeConcerts, activeBookingsByConcertId]
  );

  // Pre-concert notification check
  useEffect(() => {
    if (loading || preAlertCheckedRef.current) return;
    preAlertCheckedRef.current = true;

    const upcomingSoon = storeConcerts.find(
      (c) =>
        c.status === 'upcoming' &&
        (concertReminders[c.id] || activeBookingsByConcertId[c.id])
    );
    if (upcomingSoon) {
      const sent = concertService.sendPreConcertAlert(upcomingSoon.id);
      if (sent) {
        showToast(
          `Upcoming Concert Alert: ${upcomingSoon.title}`,
          'info',
          `${upcomingSoon.startsInText || upcomingSoon.date} · Tap Join Concert when live!`
        );
      }
    }
  }, [loading, storeConcerts, concertReminders, activeBookingsByConcertId, showToast]);

  // Deep-link support (?join=, ?concert=, ?tab=podcasts|concerts|music)
  useEffect(() => {
    const joinId = searchParams.get('join');
    const detailId = searchParams.get('concert');
    const tabParam = searchParams.get('tab');

    let changed = false;
    const nextParams = new URLSearchParams(searchParams);

    if (tabParam && ['concerts', 'music', 'podcasts'].includes(tabParam)) {
      setActiveTab(tabParam);
      nextParams.delete('tab');
      changed = true;
    }
    if (joinId && storeConcerts.some((c) => c.id === joinId)) {
      setActiveTab('concerts');
      setActiveStreamConcertId(joinId);
      nextParams.delete('join');
      changed = true;
    } else if (detailId && storeConcerts.some((c) => c.id === detailId)) {
      setActiveTab('concerts');
      setDetailConcertId(detailId);
      nextParams.delete('concert');
      changed = true;
    }

    if (changed) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams, storeConcerts]);

  const liveConcerts = useMemo(
    () => storeConcerts.filter((c) => c.status === 'live'),
    [storeConcerts]
  );

  const filteredConcerts = useMemo(() => {
    const q = concertQuery.trim().toLowerCase();
    return storeConcerts.filter((concert) => {
      if (statusFilter === 'live' && concert.status !== 'live') return false;
      if (statusFilter === 'upcoming' && concert.status !== 'upcoming') return false;
      if (statusFilter === 'booked' && !activeBookingsByConcertId[concert.id]) return false;
      if (selectedCategory !== 'All Categories' && concert.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        concert.title.toLowerCase().includes(q) ||
        concert.artist.toLowerCase().includes(q) ||
        concert.category.toLowerCase().includes(q) ||
        (concert.description || '').toLowerCase().includes(q)
      );
    });
  }, [storeConcerts, concertQuery, statusFilter, selectedCategory, activeBookingsByConcertId]);

  const filteredPodcasts = useMemo(() => {
    const q = podcastQuery.trim().toLowerCase();
    return storePodcasts.filter((pod) => {
      if (selectedPodcastCategory !== 'All' && pod.category !== selectedPodcastCategory) {
        return false;
      }
      if (!q) return true;
      return (
        pod.title.toLowerCase().includes(q) ||
        pod.host.toLowerCase().includes(q) ||
        pod.category.toLowerCase().includes(q) ||
        (pod.description || '').toLowerCase().includes(q)
      );
    });
  }, [storePodcasts, podcastQuery, selectedPodcastCategory]);

  const liveMusicSessions = useMemo(
    () => storeMusicSessions.filter((s) => s.status === 'live'),
    [storeMusicSessions]
  );

  const filteredMusicSessions = useMemo(() => {
    const q = musicQuery.trim().toLowerCase();
    return storeMusicSessions.filter((item) => {
      if (musicStatusFilter === 'live' && item.status !== 'live') return false;
      if (musicStatusFilter === 'upcoming' && item.status !== 'upcoming') return false;
      if (selectedMusicGenre !== 'All' && item.genre !== selectedMusicGenre) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.host.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [storeMusicSessions, musicQuery, musicStatusFilter, selectedMusicGenre]);

  const activeMusicSession = useMemo(
    () =>
      activeMusicSessionId
        ? storeMusicSessions.find((s) => s.id === activeMusicSessionId) || null
        : null,
    [activeMusicSessionId, storeMusicSessions]
  );

  const musicParticipantsSession = useMemo(
    () =>
      musicParticipantsId
        ? storeMusicSessions.find((s) => s.id === musicParticipantsId) || null
        : null,
    [musicParticipantsId, storeMusicSessions]
  );

  const concertAlerts = useMemo(() => {
    const recentConcertNotifs = notifications.filter(
      (n) =>
        n.type === 'concert_booking' ||
        n.type === 'concert_upcoming' ||
        n.type === 'concert_starting_soon'
    );
    const remindedUpcoming = storeConcerts
      .filter((c) => c.status === 'upcoming' && concertReminders[c.id])
      .map((c) => ({
        id: `rem_${c.id}`,
        title: c.title,
        subtitle: `${c.artist} · ${c.date} · ${c.time}`,
        badge: c.startsInText || 'Alert On',
        concertId: c.id,
        poster: c.poster,
      }));
    return { recentConcertNotifs, remindedUpcoming };
  }, [notifications, storeConcerts, concertReminders]);

  const activeDetailConcert = useMemo(
    () => (detailConcertId ? storeConcerts.find((c) => c.id === detailConcertId) || null : null),
    [detailConcertId, storeConcerts]
  );

  const activeStreamConcert = useMemo(
    () =>
      activeStreamConcertId
        ? storeConcerts.find((c) => c.id === activeStreamConcertId) || null
        : null,
    [activeStreamConcertId, storeConcerts]
  );

  const activeParticipantsConcert = useMemo(
    () =>
      participantsModal?.concertId
        ? storeConcerts.find((c) => c.id === participantsModal.concertId) || null
        : null,
    [participantsModal, storeConcerts]
  );

  const guardGuest = (actionLabel) => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', `Sign in to ${actionLabel}.`);
      return true;
    }
    return false;
  };

  const handleBookSlot = async (concert) => {
    if (!concert || bookingBusyMap[concert.id] || guardGuest('book a virtual concert slot')) return;
    if (activeBookingsByConcertId[concert.id]) {
      showToast('Slot already booked', 'info', 'You already have a confirmed slot for this concert.');
      return;
    }

    setBookingBusyMap((prev) => ({ ...prev, [concert.id]: true }));
    try {
      const booking = await concertService.bookSlot(concert.id);
      showToast(
        `Slot booked for ${concert.title}!`,
        'success',
        `Pass ${booking.slotCode} saved in your Profile & pre-concert alert enabled.`
      );
    } catch (err) {
      showToast(err?.message || 'Could not book virtual slot', 'error');
    } finally {
      setBookingBusyMap((prev) => ({ ...prev, [concert.id]: false }));
    }
  };

  const handleJoinConcert = async (concert) => {
    if (!concert) return;
    const booked = activeBookingsByConcertId[concert.id];

    if (!booked) {
      if (guardGuest('book a free slot and join the virtual concert screen')) return;
      const remaining = Math.max(0, (concert.totalSlots || 0) - (concert.bookedSlots || 0));
      if (remaining <= 0) {
        showToast('Virtual concert is full', 'error', 'No remaining slots available.');
        return;
      }
      setBookingBusyMap((prev) => ({ ...prev, [concert.id]: true }));
      try {
        await concertService.bookSlot(concert.id);
        showToast('Free slot booked — entering virtual concert screen!', 'success');
        setDetailConcertId(null);
        setActiveStreamConcertId(concert.id);
      } catch (err) {
        showToast(err?.message || 'Could not join concert', 'error');
      } finally {
        setBookingBusyMap((prev) => ({ ...prev, [concert.id]: false }));
      }
      return;
    }

    setDetailConcertId(null);
    setActiveStreamConcertId(concert.id);
  };

  const handleToggleReminder = async (concert) => {
    if (!concert || reminderBusyMap[concert.id] || guardGuest('enable pre-concert alerts')) return;
    setReminderBusyMap((prev) => ({ ...prev, [concert.id]: true }));
    try {
      const enabled = await concertService.toggleReminder(concert.id);
      showToast(
        enabled
          ? `Pre-concert alert set for ${concert.title}`
          : `Alert removed for ${concert.title}`,
        enabled ? 'success' : 'info'
      );
    } catch {
      showToast('Could not update concert alert', 'error');
    } finally {
      setReminderBusyMap((prev) => ({ ...prev, [concert.id]: false }));
    }
  };

  const handleToggleSaveConcert = async (concert) => {
    if (!concert || guardGuest('save concerts')) return;
    try {
      const saved = await concertService.toggleSaveConcert(concert.id);
      showToast(
        saved ? 'Saved concert to Saved Hubbs' : 'Removed concert from Saved',
        saved ? 'success' : 'info'
      );
    } catch {
      showToast('Could not update saved concerts', 'error');
    }
  };

  const handleToggleLikePodcast = async (podcast) => {
    if (!podcast || guardGuest('like podcasts')) return;
    try {
      await podcastService.toggleLikePodcast(podcast.id);
    } catch {
      showToast('Could not update like', 'error');
    }
  };

  const handleToggleSavePodcast = async (podcast) => {
    if (!podcast || guardGuest('save podcasts')) return;
    try {
      const saved = await podcastService.toggleSavePodcast(podcast.id);
      showToast(
        saved ? `Saved "${podcast.title}" to Saved Hubbs` : 'Removed podcast from Saved',
        saved ? 'success' : 'info'
      );
    } catch {
      showToast('Could not update saved podcasts', 'error');
    }
  };

  const handleToggleSaveTrack = async (track) => {
    if (!track || guardGuest('save music')) return;
    try {
      const saved = await musicService.toggleSaveSong(track.id);
      showToast(
        saved ? `Saved "${track.title}" to Saved Hubbs` : `Removed "${track.title}" from Saved`,
        saved ? 'success' : 'info'
      );
    } catch {
      showToast('Could not update saved music', 'error');
    }
  };

  const handleTogglePodcast = (podcast) => {
    toggleAudioClip({
      key: `jam_podcast_${podcast.id}`,
      previewUrl: podcast.audioUrl,
      clipStartSec: 0,
      clipDurationSec: 60,
      onBlocked: () => showToast('Tap again to play podcast audio', 'info'),
    });
  };

  const handleToggleMusicMute = () => {
    const nextMuted = !jamMusicMuted;
    setAudioMuted(nextMuted);
    setJamMusicMuted(nextMuted);
  };

  const handleToggleSessionSongPreview = (sessionItem, track) => {
    if (!track?.previewUrl) return;
    toggleAudioClip({
      key: `jam_music_${sessionItem.id}_${track.id}`,
      previewUrl: track.previewUrl,
      clipStartSec: 0,
      clipDurationSec: 45,
      onBlocked: () => showToast('Tap play again to listen to synced music', 'info'),
    });
  };

  const handleSwitchTab = (nextTab) => {
    stopActiveAudio();
    setActiveTab(nextTab);
  };

  const resetFilters = () => {
    setConcertQuery('');
    setSelectedCategory('All Categories');
    setStatusFilter('all');
  };

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <FeedCardSkeleton />
        <FeedCardSkeleton />
      </div>
    );
  }

  const totalAlertsCount =
    concertAlerts.remindedUpcoming.length + concertAlerts.recentConcertNotifs.length;

  return (
    <div className="space-y-4">
      {/* Unified Primary-Themed Jam Header with Back Navigation */}
      <section className="hubble-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleGoBack}
            aria-label="Go back to previous screen"
            className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg px-3 py-1.5 text-xs font-bold text-hubble-primary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>

          <button
            type="button"
            onClick={() => setAlertsOpen((v) => !v)}
            aria-expanded={alertsOpen}
            aria-label="Toggle pre-concert notifications"
            className={`focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
              alertsOpen
                ? 'border-hubble-primary bg-hubble-primary text-white'
                : 'border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
            }`}
          >
            <BellRing className="h-3.5 w-3.5" />
            Alerts
            {totalAlertsCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  alertsOpen ? 'bg-white/20 text-white' : 'bg-hubble-primary text-white'
                }`}
              >
                {totalAlertsCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-hubble-purpleSoft text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
              <Music2 className="h-5 w-5" strokeWidth={2} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold text-hubble-textPrimary dark:text-white">
                  HiHubble Jam
                </h1>
                {liveConcerts.length > 0 && (
                  <Badge variant="purple">{liveConcerts.length} Live Now</Badge>
                )}
              </div>
              <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                Online virtual concerts with participants &amp; creator podcasts
              </p>
            </div>
          </div>
        </div>

        {/* Clean 3-Tab Switcher: Concerts | Music | Podcasts */}
        <div
          role="tablist"
          aria-label="Jam sections"
          className="mt-4 grid grid-cols-3 gap-1 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/70 p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'concerts'}
            onClick={() => handleSwitchTab('concerts')}
            className={`focus-ring flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
              activeTab === 'concerts'
                ? 'bg-hubble-primary text-white shadow-hubble-sm'
                : 'text-hubble-textPrimary hover:bg-white/70 dark:text-cosmic-accent dark:hover:bg-cosmic-surface/60'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span>Concerts</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'music'}
            onClick={() => handleSwitchTab('music')}
            className={`focus-ring flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
              activeTab === 'music'
                ? 'bg-hubble-primary text-white shadow-hubble-sm'
                : 'text-hubble-textPrimary hover:bg-white/70 dark:text-cosmic-accent dark:hover:bg-cosmic-surface/60'
            }`}
          >
            <Music2 className="h-3.5 w-3.5" />
            <span>Music</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'podcasts'}
            onClick={() => handleSwitchTab('podcasts')}
            className={`focus-ring flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
              activeTab === 'podcasts'
                ? 'bg-hubble-primary text-white shadow-hubble-sm'
                : 'text-hubble-textPrimary hover:bg-white/70 dark:text-cosmic-accent dark:hover:bg-cosmic-surface/60'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>Podcasts</span>
          </button>
        </div>

        {/* Pre-Concert Alerts Drawer */}
        {alertsOpen && (
          <div className="mt-3.5 rounded-2xl border border-hubble-purpleBorder bg-hubble-inputBg p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-sm font-bold text-hubble-textPrimary dark:text-white">
                Pre-Concert Alerts &amp; Slot Updates
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/profile?tab=concerts')}
                  className="focus-ring rounded-md text-xs font-bold text-hubble-primary hover:underline dark:text-cosmic-accent"
                >
                  My Bookings
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/notifications')}
                  className="focus-ring rounded-md text-xs font-bold text-hubble-primary hover:underline dark:text-cosmic-accent"
                >
                  All Alerts →
                </button>
              </div>
            </div>

            {totalAlertsCount === 0 ? (
              <p className="py-2 text-xs text-hubble-textMuted dark:text-cosmic-muted">
                Book a virtual slot or tap the bell on any upcoming concert to get notified before it starts.
              </p>
            ) : (
              <div className="space-y-2">
                {concertAlerts.recentConcertNotifs.slice(0, 3).map((n) => (
                  <div
                    key={n.id}
                    className="flex items-center gap-2.5 rounded-xl border border-hubble-purpleBorder/60 bg-white p-2.5 dark:border-cosmic-border dark:bg-cosmic-surface"
                  >
                    <img
                      src={n.avatar}
                      alt={n.displayName}
                      className="h-9 w-9 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-hubble-textPrimary dark:text-white">
                        {n.actionText}
                      </p>
                      <p className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                        {n.timeAgo}
                      </p>
                    </div>
                    <Badge variant={n.type === 'concert_booking' ? 'success' : 'purple'}>
                      {n.type === 'concert_booking' ? 'Slot' : 'Soon'}
                    </Badge>
                  </div>
                ))}

                {concertAlerts.remindedUpcoming.map((rem) => (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() => setDetailConcertId(rem.concertId)}
                    className="focus-ring flex w-full items-center gap-2.5 rounded-xl border border-hubble-purpleBorder/60 bg-white p-2.5 text-left transition-colors hover:bg-hubble-purpleBg/40 dark:border-cosmic-border dark:bg-cosmic-surface dark:hover:bg-cosmic-elevated"
                  >
                    <img
                      src={rem.poster}
                      alt={rem.title}
                      className="h-9 w-9 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
                        {rem.title}
                      </p>
                      <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                        {rem.subtitle}
                      </p>
                    </div>
                    <Badge variant="purple">{rem.badge}</Badge>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ==================== VIRTUAL CONCERTS TAB ==================== */}
      {activeTab === 'concerts' ? (
        <div className="space-y-4">
          {statusFilter !== 'upcoming' && statusFilter !== 'booked' && liveConcerts.length > 0 && (
            <section className="space-y-2.5" aria-labelledby="live-virtual-heading">
              <div className="flex items-center justify-between px-1">
                <h2
                  id="live-virtual-heading"
                  className="flex items-center gap-2 font-display text-base font-bold text-hubble-textPrimary dark:text-white"
                >
                  <span className="inline-flex h-2 w-2 rounded-full bg-hubble-primary" />
                  Live Virtual Concerts Now
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-hubble-primary dark:text-cosmic-accent">
                  <Globe className="h-3.5 w-3.5" />
                  Online Only
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {liveConcerts.map((concert) => {
                  const booked = activeBookingsByConcertId[concert.id];
                  const isSaved = Boolean(savedConcertIds[concert.id]);
                  const participants = concertParticipants[concert.id] || [];
                  const remaining = Math.max(
                    0,
                    (concert.totalSlots || 0) - (concert.bookedSlots || 0)
                  );
                  return (
                    <article key={concert.id} className="hubble-card overflow-hidden">
                      <div className="relative h-36 w-full overflow-hidden bg-[#140E33]">
                        <button
                          type="button"
                          onClick={() => setDetailConcertId(concert.id)}
                          aria-label={`View details for ${concert.title}`}
                          className="focus-ring h-full w-full text-left"
                        >
                          <img
                            src={concert.poster}
                            alt={concert.title}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </button>
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#140C2C]/90 via-[#140C2C]/25 to-transparent" />
                        <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-hubble-primary px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                            LIVE
                          </span>
                          <span className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white">
                            {formatCompactCount(concert.liveViewers)} streaming
                          </span>
                        </div>
                        <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setParticipantsModal({ concertId: concert.id })}
                            aria-label={`Add participants to ${concert.title}`}
                            title="Add Participants"
                            className="focus-ring flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleSaveConcert(concert)}
                            aria-label={isSaved ? 'Remove concert from Saved' : 'Save concert'}
                            className={`focus-ring flex h-7 w-7 items-center justify-center rounded-full ${
                              isSaved
                                ? 'bg-hubble-primary text-white'
                                : 'bg-black/55 text-white hover:bg-black/75'
                            }`}
                          >
                            <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSharePayload({ concert })}
                            aria-label={`Share ${concert.title} with Hubbers`}
                            className="focus-ring flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="pointer-events-none absolute bottom-2.5 left-3 right-3">
                          <p className="truncate font-display text-sm font-bold text-white">
                            {concert.title}
                          </p>
                          <p className="truncate text-[11px] font-medium text-white/85">
                            {concert.artist} · {participants.length} participants
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                            {concert.time}
                          </p>
                          <p className="text-xs font-bold text-hubble-primary dark:text-cosmic-accent">
                            {booked
                              ? `Slot Booked (${booked.slotCode})`
                              : `${remaining} / ${concert.totalSlots} slots open`}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          loading={Boolean(bookingBusyMap[concert.id])}
                          leftIcon={<Video className="h-3.5 w-3.5" />}
                          onClick={() => handleJoinConcert(concert)}
                        >
                          Join Concert
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Filter Bar */}
          <section className="hubble-card space-y-3 p-4" aria-label="Explore virtual concerts">
            <Input
              value={concertQuery}
              onChange={(e) => setConcertQuery(e.target.value)}
              placeholder="Search virtual concerts, artists, or genres..."
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search virtual concerts"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All Concerts' },
                { id: 'live', label: `Live Now (${liveConcerts.length})` },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'booked', label: `My Booked Slots (${activeUserBookedCount})` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`focus-ring rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    statusFilter === pill.id
                      ? 'bg-hubble-primary text-white shadow-hubble-sm'
                      : 'bg-hubble-purpleBg text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-muted dark:hover:text-white'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`focus-ring shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                    selectedCategory === cat
                      ? 'border-hubble-primary bg-hubble-primary/10 text-hubble-primary dark:border-cosmic-accent dark:bg-cosmic-accent/15 dark:text-cosmic-accent'
                      : 'border-hubble-purpleBorder/80 bg-white text-hubble-textMuted hover:border-hubble-primary/40 hover:text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surfaceAlt dark:text-cosmic-muted'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {/* Virtual Concert Cards List */}
          {filteredConcerts.length === 0 ? (
            <EmptyState
              icon={<Radio className="h-7 w-7" />}
              title={
                statusFilter === 'booked'
                  ? 'No virtual concert slots booked yet.'
                  : 'No virtual concerts match your filters.'
              }
              description={
                statusFilter === 'booked'
                  ? 'Book a free slot on any live or upcoming virtual concert to join online.'
                  : 'Try another genre or clear your search to view all online concerts.'
              }
              actionLabel="Show All Virtual Concerts"
              onAction={resetFilters}
            />
          ) : (
            <div className="space-y-3.5">
              {filteredConcerts.map((concert) => {
                const booked = activeBookingsByConcertId[concert.id];
                const isBooked = Boolean(booked);
                const isSaved = Boolean(savedConcertIds[concert.id]);
                const isReminded = Boolean(concertReminders[concert.id]);
                const participants = concertParticipants[concert.id] || [];
                const totalSlots = Math.max(0, Number(concert.totalSlots) || 0);
                const bookedSlots = Math.max(0, Number(concert.bookedSlots) || 0);
                const remainingSlots = Math.max(0, totalSlots - bookedSlots);
                const fillPct =
                  totalSlots > 0 ? Math.min(100, Math.round((bookedSlots / totalSlots) * 100)) : 0;
                const isFull = remainingSlots <= 0;

                return (
                  <article key={concert.id} className="hubble-card overflow-hidden">
                    <div className="flex flex-col sm:flex-row">
                      <button
                        type="button"
                        onClick={() => setDetailConcertId(concert.id)}
                        className="focus-ring relative h-44 w-full shrink-0 overflow-hidden bg-[#140E33] text-left sm:h-auto sm:w-44"
                      >
                        <img
                          src={concert.poster}
                          alt={concert.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#140C2C]/75 via-transparent to-transparent" />
                        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                          {concert.status === 'live' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-hubble-primary px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                              <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              LIVE NOW
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#140C2C]/80 px-2.5 py-0.5 text-[10px] font-bold text-white">
                              {concert.category}
                            </span>
                          )}
                        </div>
                        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-hubble-primary shadow-sm dark:bg-cosmic-surface/95 dark:text-cosmic-accent">
                          <Globe className="h-3 w-3" />
                          Online Only
                        </span>
                      </button>

                      <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setDetailConcertId(concert.id)}
                                className="focus-ring rounded text-left font-display text-base font-bold text-hubble-textPrimary hover:text-hubble-primary dark:text-white dark:hover:text-cosmic-accent"
                              >
                                {concert.title}
                              </button>
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                <Avatar
                                  src={concert.artistAvatar}
                                  name={concert.artist}
                                  size="xs"
                                />
                                <span className="truncate text-xs font-bold text-hubble-primary dark:text-cosmic-accent">
                                  {concert.artist}
                                </span>
                                {isBooked && (
                                  <Badge variant="success">
                                    Slot Booked · {booked.slotCode}
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleSaveConcert(concert)}
                                aria-label={
                                  isSaved
                                    ? `Remove ${concert.title} from Saved`
                                    : `Save ${concert.title}`
                                }
                                title={isSaved ? 'Saved' : 'Save concert'}
                                className={`focus-ring flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                                  isSaved
                                    ? 'border-hubble-primary bg-hubble-primary text-white'
                                    : 'border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                                }`}
                              >
                                <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(reminderBusyMap[concert.id])}
                                onClick={() => handleToggleReminder(concert)}
                                aria-label={
                                  isReminded
                                    ? `Remove pre-concert reminder for ${concert.title}`
                                    : `Notify me before ${concert.title} starts`
                                }
                                title={
                                  isReminded
                                    ? 'Pre-concert alert active'
                                    : 'Notify me before concert starts'
                                }
                                className={`focus-ring flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                                  isReminded
                                    ? 'border-hubble-primary bg-hubble-primary text-white'
                                    : 'border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                                }`}
                              >
                                {isReminded ? (
                                  <BellRing className="h-4 w-4" />
                                ) : (
                                  <Bell className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-hubble-textBody dark:text-cosmic-muted">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-hubble-textPrimary dark:text-white">
                              <Calendar className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
                              {concert.date}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
                              {concert.time}
                            </span>
                          </div>

                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-hubble-textMuted dark:text-cosmic-muted">
                            {concert.description}
                          </p>

                          <div className="mt-3 rounded-xl border border-hubble-purpleBorder/70 bg-hubble-purpleBg/45 p-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/55">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                              <span className="text-hubble-textPrimary dark:text-white">
                                Available: <span className="font-display">{totalSlots}</span>
                              </span>
                              <span className="text-hubble-primary dark:text-cosmic-accent">
                                Booked: <span className="font-display">{bookedSlots}</span>
                              </span>
                              <span className="text-hubble-textPrimary dark:text-white">
                                Remaining: <span className="font-display">{remainingSlots}</span>
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-hubble-purpleBorder/70 dark:bg-cosmic-border">
                              <div
                                className="h-full rounded-full bg-hubble-primary"
                                style={{ width: `${fillPct}%` }}
                              />
                            </div>
                          </div>

                          {/* All Added Participants Directly on Concert Card with Individual Chat */}
                          {participants.length > 0 && (
                            <div className="mt-2.5 rounded-xl border border-hubble-purpleBorder/70 bg-hubble-inputBg p-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/50">
                              <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-hubble-textPrimary dark:text-white">
                                  Participants ({participants.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setParticipantsModal({ concertId: concert.id })}
                                  className="focus-ring rounded text-[11px] font-bold text-hubble-primary hover:underline dark:text-cosmic-accent"
                                >
                                  Manage
                                </button>
                              </div>
                              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                {participants.map((person) => (
                                  <div
                                    key={person.id}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-hubble-purpleBorder/60 bg-white px-2.5 py-1.5 dark:border-cosmic-border dark:bg-cosmic-surface"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <Avatar
                                        src={person.avatar}
                                        name={person.name}
                                        size="xs"
                                        ring={person.status === 'accepted'}
                                      />
                                      <div className="min-w-0">
                                        <p className="truncate text-[11px] font-bold text-hubble-textPrimary dark:text-white">
                                          {person.name}
                                        </p>
                                        <p className="truncate text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                                          {person.status === 'accepted' ? 'Accepted' : 'Invited'}
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPrivateChatPayload({
                                          participant: person,
                                          contextTitle: concert.title,
                                        })
                                      }
                                      aria-label={`Chat privately with ${person.name}`}
                                      className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-lg bg-hubble-purpleBg px-2 py-1 text-[10px] font-bold text-hubble-primary hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-accent"
                                    >
                                      <MessageSquare className="h-3 w-3" />
                                      Chat
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hubble-purpleBorder/60 pt-3 dark:border-cosmic-border">
                          <div className="flex items-center gap-3 text-[11px] font-semibold text-hubble-textMuted dark:text-cosmic-muted">
                            <button
                              type="button"
                              onClick={() => setParticipantsModal({ concertId: concert.id })}
                              className="focus-ring inline-flex items-center gap-1 rounded-md text-hubble-primary hover:underline dark:text-cosmic-accent"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Add Participants
                            </button>
                            <button
                              type="button"
                              onClick={() => setSharePayload({ concert })}
                              className="focus-ring inline-flex items-center gap-1 rounded-md text-hubble-textPrimary hover:text-hubble-primary dark:text-cosmic-accent"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                              Share ({concert.sharesCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetailConcertId(concert.id)}
                              className="focus-ring rounded-md text-hubble-primary hover:underline dark:text-cosmic-accent"
                            >
                              Details
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            {!isBooked ? (
                              <Button
                                size="sm"
                                variant={concert.status === 'live' ? 'secondary' : 'primary'}
                                loading={Boolean(bookingBusyMap[concert.id])}
                                disabled={isFull}
                                leftIcon={<Users className="h-3.5 w-3.5" />}
                                onClick={() => handleBookSlot(concert)}
                              >
                                {isFull ? 'Full' : 'Book Slot'}
                              </Button>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-hubble-purpleSoft px-2.5 py-1 text-[11px] font-bold text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Booked
                              </span>
                            )}

                            <Button
                              size="sm"
                              loading={Boolean(bookingBusyMap[concert.id])}
                              leftIcon={<Video className="h-3.5 w-3.5" />}
                              onClick={() => handleJoinConcert(concert)}
                            >
                              Join Concert
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : activeTab === 'music' ? (
        /* ==================== VIRTUAL MUSIC SESSIONS TAB ==================== */
        <div className="space-y-4">
          <section className="hubble-card space-y-3 p-4" aria-label="Virtual Music Sessions">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                  Virtual Music Sessions
                </h2>
                <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  Create or join a live music session and listen together with Hubbers in real time
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMusicMute}
                  aria-pressed={jamMusicMuted}
                  aria-label={jamMusicMuted ? 'Unmute Jam music' : 'Mute Jam music'}
                  title={jamMusicMuted ? 'Unmute song audio' : 'Mute song audio'}
                  className={`focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                    jamMusicMuted
                      ? 'border-hubble-primary bg-hubble-primary text-white shadow-hubble-sm'
                      : 'border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                  }`}
                >
                  {jamMusicMuted ? (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{jamMusicMuted ? 'Unmute' : 'Mute'}</span>
                </button>
                <Button
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    if (guardGuest('create a virtual music session')) return;
                    setCreateMusicOpen(true);
                  }}
                >
                  Create Session
                </Button>
              </div>
            </div>

            <Input
              value={musicQuery}
              onChange={(e) => setMusicQuery(e.target.value)}
              placeholder="Search music sessions, hosts, or genres..."
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search music sessions"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All Sessions' },
                { id: 'live', label: `Live Now (${liveMusicSessions.length})` },
                { id: 'upcoming', label: 'Upcoming' },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setMusicStatusFilter(pill.id)}
                  className={`focus-ring rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    musicStatusFilter === pill.id
                      ? 'bg-hubble-primary text-white shadow-hubble-sm'
                      : 'bg-hubble-purpleBg text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-muted dark:hover:text-white'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              {musicGenres.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedMusicGenre(genre)}
                  className={`focus-ring shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                    selectedMusicGenre === genre
                      ? 'border-hubble-primary bg-hubble-primary/10 text-hubble-primary dark:border-cosmic-accent dark:bg-cosmic-accent/15 dark:text-cosmic-accent'
                      : 'border-hubble-purpleBorder/80 bg-white text-hubble-textMuted hover:border-hubble-primary/40 hover:text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surfaceAlt dark:text-cosmic-muted'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </section>

          {filteredMusicSessions.length === 0 ? (
            <EmptyState
              icon={<Music2 className="h-7 w-7" />}
              title="No virtual music sessions match your filters."
              description="Try another genre or start your own live listening session with Hubbers!"
              actionLabel="Create Music Session"
              onAction={() => {
                if (guardGuest('create a virtual music session')) return;
                setCreateMusicOpen(true);
              }}
            />
          ) : (
            <div className="space-y-3.5">
              {filteredMusicSessions.map((item) => {
                const participants = musicSessionParticipants[item.id] || [];
                const activeTrack =
                  storeSongs.find((s) => s.id === item.activeTrackId) || storeSongs[0];
                const isTrackSaved = activeTrack ? Boolean(savedMusicIds[activeTrack.id]) : false;

                return (
                  <article key={item.id} className="hubble-card overflow-hidden">
                    <div className="flex flex-col sm:flex-row">
                      <button
                        type="button"
                        onClick={() => setActiveMusicSessionId(item.id)}
                        className="focus-ring relative h-44 w-full shrink-0 overflow-hidden bg-[#140E33] text-left sm:h-auto sm:w-44"
                      >
                        <img
                          src={item.coverUrl}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#140C2C]/80 via-transparent to-transparent" />
                        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                          {item.status === 'live' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-hubble-primary px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                              <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              LIVE NOW
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#140C2C]/80 px-2.5 py-0.5 text-[10px] font-bold text-white">
                              {item.genre}
                            </span>
                          )}
                        </div>
                        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-hubble-primary shadow-sm dark:bg-cosmic-surface/95 dark:text-cosmic-accent">
                          <Globe className="h-3 w-3" />
                          Synced Audio
                        </span>
                      </button>

                      <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setActiveMusicSessionId(item.id)}
                                className="focus-ring rounded text-left font-display text-base font-bold text-hubble-textPrimary hover:text-hubble-primary dark:text-white dark:hover:text-cosmic-accent"
                              >
                                {item.title}
                              </button>
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                <Avatar src={item.hostAvatar} name={item.host} size="xs" />
                                <span className="truncate text-xs font-bold text-hubble-primary dark:text-cosmic-accent">
                                  {item.host}
                                </span>
                                <Badge variant="purple">{item.genre}</Badge>
                              </div>
                            </div>

                            {activeTrack && (
                              <button
                                type="button"
                                onClick={() => handleToggleSaveTrack(activeTrack)}
                                aria-label={
                                  isTrackSaved
                                    ? `Remove ${activeTrack.title} from Saved`
                                    : `Save ${activeTrack.title}`
                                }
                                title={isTrackSaved ? 'Track Saved' : 'Save playing track'}
                                className={`focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                                  isTrackSaved
                                    ? 'border-hubble-primary bg-hubble-primary text-white'
                                    : 'border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                                }`}
                              >
                                <Bookmark
                                  className="h-4 w-4"
                                  fill={isTrackSaved ? 'currentColor' : 'none'}
                                />
                              </button>
                            )}
                          </div>

                          {activeTrack && (
                            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-hubble-purpleBorder/70 bg-hubble-purpleBg/75 px-2.5 py-1.5 dark:border-cosmic-border dark:bg-cosmic-elevated/75">
                              <div className="flex min-w-0 items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleToggleSessionSongPreview(item, activeTrack)}
                                  aria-label={
                                    playingKey === `jam_music_${item.id}_${activeTrack.id}`
                                      ? `Pause ${activeTrack.title}`
                                      : `Play ${activeTrack.title}`
                                  }
                                  className="focus-ring flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-hubble-primary text-white hover:brightness-110"
                                >
                                  {playingKey === `jam_music_${item.id}_${activeTrack.id}` ? (
                                    <Pause className="h-3 w-3" />
                                  ) : (
                                    <Play className="h-3 w-3 translate-x-[0.5px]" />
                                  )}
                                </button>
                                <span className="truncate text-[11px] font-semibold text-hubble-primary dark:text-cosmic-accent">
                                  Now Playing: {activeTrack.title} · {activeTrack.artist}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={handleToggleMusicMute}
                                aria-pressed={jamMusicMuted}
                                aria-label={
                                  jamMusicMuted
                                    ? `Unmute ${activeTrack.title}`
                                    : `Mute ${activeTrack.title}`
                                }
                                title={jamMusicMuted ? 'Unmute Song' : 'Mute Song'}
                                className={`focus-ring inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                  jamMusicMuted
                                    ? 'bg-hubble-primary text-white'
                                    : 'bg-white text-hubble-primary hover:bg-hubble-purpleSoft dark:bg-cosmic-surface dark:text-cosmic-accent'
                                }`}
                              >
                                {jamMusicMuted ? (
                                  <VolumeX className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                                )}
                                <span>{jamMusicMuted ? 'Muted' : 'Sound'}</span>
                              </button>
                            </div>
                          )}

                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-hubble-textMuted dark:text-cosmic-muted">
                            {item.description}
                          </p>

                          {/* All Added Participants Directly on Music Session Card with Individual Chat */}
                          {participants.length > 0 && (
                            <div className="mt-2.5 rounded-xl border border-hubble-purpleBorder/70 bg-hubble-inputBg p-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/50">
                              <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-hubble-textPrimary dark:text-white">
                                  Participants ({participants.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setMusicParticipantsId(item.id)}
                                  className="focus-ring rounded text-[11px] font-bold text-hubble-primary hover:underline dark:text-cosmic-accent"
                                >
                                  Manage
                                </button>
                              </div>
                              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                {participants.map((person) => (
                                  <div
                                    key={person.id}
                                    className="flex items-center justify-between gap-2 rounded-xl border border-hubble-purpleBorder/60 bg-white px-2.5 py-1.5 dark:border-cosmic-border dark:bg-cosmic-surface"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <Avatar src={person.avatar} name={person.name} size="xs" ring />
                                      <div className="min-w-0">
                                        <p className="truncate text-[11px] font-bold text-hubble-textPrimary dark:text-white">
                                          {person.name}
                                        </p>
                                        <p className="truncate text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                                          {person.role === 'co-host' ? 'Co-Host' : 'Hubber'}
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPrivateChatPayload({
                                          participant: person,
                                          contextTitle: item.title,
                                        })
                                      }
                                      aria-label={`Chat privately with ${person.name}`}
                                      className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-lg bg-hubble-purpleBg px-2 py-1 text-[10px] font-bold text-hubble-primary hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-accent"
                                    >
                                      <MessageSquare className="h-3 w-3" />
                                      Chat
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hubble-purpleBorder/60 pt-3 dark:border-cosmic-border">
                          <button
                            type="button"
                            onClick={() => setMusicParticipantsId(item.id)}
                            className="focus-ring inline-flex items-center gap-1 rounded-md text-[11px] font-semibold text-hubble-primary hover:underline dark:text-cosmic-accent"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            Add Participants
                          </button>

                          <Button
                            size="sm"
                            leftIcon={<Video className="h-3.5 w-3.5" />}
                            onClick={() => setActiveMusicSessionId(item.id)}
                          >
                            Join Session
                          </Button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ==================== PODCASTS TAB ==================== */
        <div className="space-y-4">
          <section className="hubble-card space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                  Creator Podcasts
                </h2>
                <p className="text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  Listen to episodes or upload your own podcast to HiHubble Jam
                </p>
              </div>
              <Button
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => {
                  if (guardGuest('upload a podcast')) return;
                  setCreatePodcastOpen(true);
                }}
              >
                Upload Podcast
              </Button>
            </div>

            <Input
              value={podcastQuery}
              onChange={(e) => setPodcastQuery(e.target.value)}
              placeholder="Search podcasts, hosts, or topics..."
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search podcasts"
            />

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              {podcastCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedPodcastCategory(cat)}
                  className={`focus-ring shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                    selectedPodcastCategory === cat
                      ? 'border-hubble-primary bg-hubble-primary text-white'
                      : 'border-hubble-purpleBorder/80 bg-white text-hubble-textMuted hover:border-hubble-primary/40 hover:text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surfaceAlt dark:text-cosmic-muted'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {filteredPodcasts.length === 0 ? (
            <EmptyState
              icon={<Mic className="h-7 w-7" />}
              title="No podcasts found."
              description="Try another category or upload the first episode in this topic!"
              actionLabel="Upload Podcast"
              onAction={() => {
                if (guardGuest('upload a podcast')) return;
                setCreatePodcastOpen(true);
              }}
            />
          ) : (
            <div className="space-y-3">
              {filteredPodcasts.map((podcast) => {
                const isPlaying = playingKey === `jam_podcast_${podcast.id}`;
                const isLiked = Boolean(likedPodcasts[podcast.id]);
                const isSaved = Boolean(savedPodcastIds[podcast.id]);

                return (
                  <article key={podcast.id} className="hubble-card overflow-hidden p-4">
                    <div className="flex flex-col gap-3.5 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => handleTogglePodcast(podcast)}
                        aria-label={isPlaying ? `Pause ${podcast.title}` : `Listen to ${podcast.title}`}
                        className="focus-ring relative h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-[#140E33] sm:h-32 sm:w-32"
                      >
                        <img
                          src={podcast.coverUrl}
                          alt={podcast.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-hubble-primary text-white shadow-hubble-sm">
                            {isPlaying ? (
                              <Pause className="h-5 w-5" />
                            ) : (
                              <Play className="h-5 w-5 translate-x-[1px]" />
                            )}
                          </span>
                        </div>
                        <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">
                          {podcast.duration}
                        </span>
                      </button>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant="purple">{podcast.category}</Badge>
                            <span className="text-[11px] font-medium text-hubble-textMuted dark:text-cosmic-muted">
                              {podcast.publishedAt}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                            {podcast.title}
                          </h3>
                          <div className="mt-1 flex items-center gap-2">
                            <Avatar src={podcast.hostAvatar} name={podcast.host} size="xs" />
                            <span className="text-xs font-semibold text-hubble-primary dark:text-cosmic-accent">
                              {podcast.host}
                            </span>
                            <span className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                              {podcast.hostHandle}
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
                            {podcast.description}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-hubble-purpleBorder/60 pt-2.5 dark:border-cosmic-border">
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => handleToggleLikePodcast(podcast)}
                              aria-label={isLiked ? 'Unlike podcast' : 'Like podcast'}
                              className={`focus-ring inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                isLiked
                                  ? 'text-hubble-primary dark:text-cosmic-accent'
                                  : 'text-hubble-textPrimary/80 hover:text-hubble-primary dark:text-cosmic-muted dark:hover:text-white'
                              }`}
                            >
                              <Heart
                                className="h-[18px] w-[18px]"
                                fill={isLiked ? 'currentColor' : 'none'}
                                strokeWidth={1.9}
                              />
                              <span>{formatCompactCount(podcast.likesCount || 0)}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSharePayload({ podcast })}
                              aria-label={`Share ${podcast.title}`}
                              className="focus-ring inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-hubble-textPrimary/80 transition-colors hover:text-hubble-primary dark:text-cosmic-muted dark:hover:text-white"
                            >
                              <Share2 className="h-[18px] w-[18px]" strokeWidth={1.9} />
                              <span>{formatCompactCount(podcast.sharesCount || 0)}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleTogglePodcast(podcast)}
                              className="focus-ring inline-flex items-center gap-1 rounded-full bg-hubble-purpleBg px-2.5 py-1 text-[11px] font-bold text-hubble-primary hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-accent"
                            >
                              {isPlaying ? 'Playing...' : 'Listen'}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleSavePodcast(podcast)}
                            aria-label={isSaved ? 'Remove podcast from Saved' : 'Save podcast'}
                            title={isSaved ? 'Saved' : 'Save podcast'}
                            className={`focus-ring flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                              isSaved
                                ? 'text-hubble-primary dark:text-cosmic-accent'
                                : 'text-hubble-textPrimary/75 hover:text-hubble-primary dark:text-cosmic-muted dark:hover:text-white'
                            }`}
                          >
                            <Bookmark
                              className="h-[19px] w-[19px]"
                              fill={isSaved ? 'currentColor' : 'none'}
                              strokeWidth={1.9}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Virtual Concert Details & Slot Booking Modal */}
      <ConcertDetailModal
        concert={activeDetailConcert}
        existingBooking={
          activeDetailConcert ? activeBookingsByConcertId[activeDetailConcert.id] || null : null
        }
        participants={
          activeDetailConcert
            ? concertParticipants[activeDetailConcert.id] || EMPTY_ARRAY
            : EMPTY_ARRAY
        }
        isReminded={
          activeDetailConcert ? Boolean(concertReminders[activeDetailConcert.id]) : false
        }
        isSaved={
          activeDetailConcert ? Boolean(savedConcertIds[activeDetailConcert.id]) : false
        }
        onClose={() => setDetailConcertId(null)}
        onToggleReminder={handleToggleReminder}
        onToggleSave={handleToggleSaveConcert}
        onJoinConcert={handleJoinConcert}
        onManageParticipants={(concert) => {
          setDetailConcertId(null);
          setParticipantsModal({ concertId: concert.id });
        }}
        onOpenPrivateChat={(participant, contextTitle) =>
          setPrivateChatPayload({ participant, contextTitle })
        }
        onShare={(concert) => {
          setDetailConcertId(null);
          setSharePayload({ concert });
        }}
      />

      {/* WhatsApp-Style Virtual Concert Participant Screen (Live Video + Audio + Tiles) */}
      <VirtualConcertStreamModal
        concert={activeStreamConcert}
        booking={
          activeStreamConcert ? activeBookingsByConcertId[activeStreamConcert.id] || null : null
        }
        participants={
          activeStreamConcert
            ? concertParticipants[activeStreamConcert.id] || EMPTY_ARRAY
            : EMPTY_ARRAY
        }
        onClose={() => setActiveStreamConcertId(null)}
        onShare={(concert) => setSharePayload({ concert })}
        onManageParticipants={(concert) => setParticipantsModal({ concertId: concert.id })}
      />

      {/* Add / Manage Virtual Concert Participants */}
      <ConcertParticipantsModal
        concert={activeParticipantsConcert}
        onClose={() => setParticipantsModal(null)}
        onOpenConcertScreen={(concert) => handleJoinConcert(concert)}
        onOpenPrivateChat={(participant, contextTitle) =>
          setPrivateChatPayload({ participant, contextTitle })
        }
      />

      {/* Share Concert or Podcast with Hubbers */}
      <ShareConcertModal
        concert={sharePayload?.concert || null}
        podcast={sharePayload?.podcast || null}
        onClose={() => setSharePayload(null)}
      />

      {/* Create & Upload Podcast Modal */}
      <CreatePodcastModal
        open={createPodcastOpen}
        onClose={() => setCreatePodcastOpen(false)}
      />

      {/* Create Virtual Music Session Modal */}
      <CreateMusicSessionModal
        open={createMusicOpen}
        onClose={() => setCreateMusicOpen(false)}
        onCreated={(createdSession) => {
          setActiveTab('music');
          setActiveMusicSessionId(createdSession.id);
        }}
      />

      {/* WhatsApp-Style Virtual Music Session Screen */}
      <VirtualMusicSessionModal
        musicSession={activeMusicSession}
        participants={
          activeMusicSession
            ? musicSessionParticipants[activeMusicSession.id] || EMPTY_ARRAY
            : EMPTY_ARRAY
        }
        onClose={() => setActiveMusicSessionId(null)}
        onManageParticipants={(item) => setMusicParticipantsId(item.id)}
      />

      {/* Add / Manage Music Session Participants */}
      <MusicSessionParticipantsModal
        musicSession={musicParticipantsSession}
        onClose={() => setMusicParticipantsId(null)}
        onOpenSessionScreen={(item) => setActiveMusicSessionId(item.id)}
        onOpenPrivateChat={(participant, contextTitle) =>
          setPrivateChatPayload({ participant, contextTitle })
        }
      />

      {/* Private 1-on-1 Participant Chat Overlay (without leaving Jam) */}
      <PrivateParticipantChatModal
        participant={privateChatPayload?.participant || null}
        contextTitle={privateChatPayload?.contextTitle || ''}
        onClose={() => setPrivateChatPayload(null)}
      />
    </div>
  );
}
