import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ListMusic,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Music2,
  Pause,
  PhoneOff,
  Play,
  Send,
  Share2,
  SkipBack,
  SkipForward,
  UserPlus,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { chatService, musicService, musicSessionService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { Avatar, Badge } from '@/components/ui';
import { stopActiveAudio } from '@/features/music/audioController';
import { formatDurationSeconds } from '@/utils/format';

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

const INITIAL_MUSIC_CHAT = [
  { id: 'mc1', author: 'Alex Rivers', text: 'Synced audio is playing smoothly on my side!' },
  { id: 'mc2', author: 'Maya Patel', text: 'Love this track, queue Slow Orbit next!' },
];

const PARTICIPANT_SAMPLE_VIDEOS = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
];

function formatNowTime() {
  return new Date()
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    .toLowerCase();
}

export function VirtualMusicSessionModal({
  musicSession,
  participants: participantsProp,
  onClose,
  onManageParticipants,
}) {
  const showToast = useToastStore((s) => s.showToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const songsRaw = useAppStore((s) => s.songs);
  const savedMusicRaw = useAppStore((s) => s.savedMusicIds);
  const chatsRaw = useAppStore((s) => s.chats);
  const isMuted = useAppStore((s) => Boolean(s.jamMusicMuted));
  const setJamMusicMuted = useAppStore((s) => s.setJamMusicMuted);

  const songs = songsRaw || EMPTY_ARRAY;
  const savedMusicIds = savedMusicRaw || EMPTY_OBJECT;
  const chats = chatsRaw || EMPTY_ARRAY;
  const participants = participantsProp || EMPTY_ARRAY;

  const sessionId = musicSession?.id || null;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const audioRef = useRef(null);
  const selfVideoRef = useRef(null);
  const webcamStreamRef = useRef(null);
  const chatEndRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);

  const [micEnabled, setMicEnabled] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [remoteCameraMap, setRemoteCameraMap] = useState({});

  // Side drawer: null | 'queue' | 'chat' (with Group Chat + Private Participant Chat)
  const [sidePanel, setSidePanel] = useState(null);
  const [chatTarget, setChatTarget] = useState('group'); // 'group' | participantId
  const [privateChatIds, setPrivateChatIds] = useState({});
  const [groupMessages, setGroupMessages] = useState(INITIAL_MUSIC_CHAT);
  const [chatInput, setChatInput] = useState('');

  const sessionTracks = useMemo(() => {
    if (!musicSession) return songs;
    const queued = (musicSession.queueIds || [])
      .map((id) => songs.find((s) => s.id === id))
      .filter(Boolean);
    const remaining = songs.filter((s) => !queued.some((q) => q.id === s.id));
    return [...queued, ...remaining];
  }, [musicSession, songs]);

  const activeTrack = useMemo(() => {
    if (!musicSession) return null;
    return (
      sessionTracks.find((t) => t.id === musicSession.activeTrackId) ||
      sessionTracks[0] ||
      null
    );
  }, [musicSession, sessionTracks]);

  const activeTrackId = activeTrack?.id || null;
  const activeTrackUrl = activeTrack?.previewUrl || '';

  const stopWebcam = () => {
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach((track) => track.stop());
      webcamStreamRef.current = null;
    }
    if (selfVideoRef.current) {
      selfVideoRef.current.srcObject = null;
    }
  };

  // Lock page background scrolling completely while Music Session is open
  useEffect(() => {
    if (!sessionId) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [sessionId]);

  // Stable Escape listener via ref (never resets music session)
  useEffect(() => {
    if (!sessionId) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [sessionId]);

  // Reset ONLY when sessionId changes (zero flickering when participants/messages update)
  useEffect(() => {
    if (!sessionId) return undefined;
    stopActiveAudio();
    setIsPlaying(true);
    setVolume(0.8);
    setCurrentTime(0);
    setMicEnabled(false);
    setCameraEnabled(false);
    setCameraError('');
    setSidePanel(null);
    setChatTarget('group');
    setPrivateChatIds({});
    setGroupMessages(INITIAL_MUSIC_CHAT);
    setChatInput('');

    return () => {
      stopWebcam();
    };
  }, [sessionId]);

  const participantSignature = useMemo(
    () => participants.map((p) => `${p.id}:${p.role || ''}`).join('|'),
    [participants]
  );

  useEffect(() => {
    setRemoteCameraMap((prev) => {
      let changed = Object.keys(prev).length !== participants.length;
      const next = {};
      participants.forEach((p) => {
        if (p.id in prev) {
          next[p.id] = prev[p.id];
        } else {
          next[p.id] = p.role === 'co-host';
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [participantSignature, participants]);

  useEffect(() => {
    if (chatTarget !== 'group' && !participants.some((p) => p.id === chatTarget)) {
      setChatTarget('group');
    }
  }, [chatTarget, participants]);

  // Sync HTML5 music audio cleanly keyed on primitives
  useEffect(() => {
    if (!sessionId || !activeTrackId) return undefined;
    const audioEl = audioRef.current;
    if (!audioEl) return undefined;

    audioEl.volume = volume;
    audioEl.muted = isMuted;

    if (isPlaying) {
      audioEl.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      audioEl.pause();
    }
    return undefined;
  }, [sessionId, activeTrackId, activeTrackUrl, isPlaying, volume, isMuted]);

  // Live webcam preview for user tile
  useEffect(() => {
    if (!sessionId) return undefined;
    if (!cameraEnabled) {
      stopWebcam();
      return undefined;
    }

    let cancelled = false;
    setCameraError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera preview unavailable');
      return undefined;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        webcamStreamRef.current = stream;
        if (selfVideoRef.current) {
          selfVideoRef.current.srcObject = stream;
          selfVideoRef.current.play().catch(() => {});
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError('Camera permission denied');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId, cameraEnabled]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      stopWebcam();
    };
  }, []);

  const activePrivateParticipant = useMemo(
    () =>
      chatTarget !== 'group'
        ? participants.find((p) => p.id === chatTarget) || null
        : null,
    [chatTarget, participants]
  );

  const activePrivateChat = useMemo(() => {
    if (!activePrivateParticipant) return null;
    const dmId = privateChatIds[activePrivateParticipant.id];
    if (dmId) {
      return chats.find((c) => c.id === dmId) || null;
    }
    return (
      chats.find(
        (c) =>
          !c.isGroup &&
          c.name?.toLowerCase() === activePrivateParticipant.name?.toLowerCase()
      ) || null
    );
  }, [activePrivateParticipant, privateChatIds, chats]);

  const privateMessages = activePrivateChat?.messages || EMPTY_ARRAY;

  useEffect(() => {
    if (sidePanel === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [sidePanel, chatTarget, groupMessages.length, privateMessages.length]);

  const totalTiles = 2 + participants.length;
  const gridColsClass = useMemo(() => {
    if (totalTiles <= 2) return 'grid-cols-1 sm:grid-cols-2';
    if (totalTiles <= 4) return 'grid-cols-2';
    return 'grid-cols-2 lg:grid-cols-3';
  }, [totalTiles]);

  if (!musicSession) return null;

  const isTrackSaved = activeTrack ? Boolean(savedMusicIds[activeTrack.id]) : false;

  const handleOpenPrivateChat = (person) => {
    const dmId = chatService.ensureDirectChat(person);
    if (dmId) {
      setPrivateChatIds((prev) =>
        prev[person.id] === dmId ? prev : { ...prev, [person.id]: dmId }
      );
      chatService.markRead(dmId);
    }
    setChatTarget(person.id);
    setSidePanel('chat');
    setChatInput('');
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
      if (!nextMuted && volume === 0) {
        audioRef.current.volume = 0.8;
        setVolume(0.8);
      }
    } else if (!nextMuted && volume === 0) {
      setVolume(0.8);
    }
    setJamMusicMuted(nextMuted);
  };

  const handleTogglePlay = () => {
    const audioEl = audioRef.current;
    if (!audioEl) {
      setIsPlaying((v) => !v);
      return;
    }
    if (isPlaying) {
      audioEl.pause();
      setIsPlaying(false);
    } else {
      audioEl
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => showToast('Tap play again to start synced audio', 'info'));
    }
  };

  const handleSwitchTrack = (directionOrId) => {
    if (sessionTracks.length === 0) return;
    let nextTrack = null;
    if (directionOrId === 'next' || directionOrId === 'prev') {
      const idx = sessionTracks.findIndex((t) => t.id === activeTrack?.id);
      const nextIdx =
        directionOrId === 'next'
          ? (idx + 1) % sessionTracks.length
          : (idx - 1 + sessionTracks.length) % sessionTracks.length;
      nextTrack = sessionTracks[nextIdx];
    } else {
      nextTrack = sessionTracks.find((t) => t.id === directionOrId);
    }
    if (!nextTrack) return;
    setCurrentTime(0);
    musicSessionService.setActiveTrack(musicSession.id, nextTrack.id);
    setIsPlaying(true);
  };

  const handleSeek = (e) => {
    const nextSec = Number(e.target.value);
    setCurrentTime(nextSec);
    if (audioRef.current) {
      try {
        audioRef.current.currentTime = nextSec;
      } catch {
        // ignore seek error on unbuffered stream
      }
    }
  };

  const handleSaveTrack = async (track) => {
    if (!track) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to save music.');
      return;
    }
    const saved = await musicService.toggleSaveSong(track.id);
    showToast(
      saved ? `Saved "${track.title}" to Saved Hubbs` : `Removed "${track.title}" from Saved`,
      saved ? 'success' : 'info'
    );
  };

  const handleRemoveParticipant = async (person) => {
    try {
      await musicSessionService.removeParticipant(musicSession.id, person.id);
      showToast(`${person.name} left the music session`, 'info');
    } catch {
      showToast('Could not remove participant', 'error');
    }
  };

  const handleCopySessionLink = async () => {
    const url = `${window.location.origin}/jam?tab=music`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      showToast('Music session invite link copied!', 'success');
    } catch {
      showToast('Could not copy invite link', 'error');
    }
  };

  const handleLeaveSession = () => {
    stopWebcam();
    audioRef.current?.pause();
    onCloseRef.current?.();
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to chat in the music session.');
      return;
    }

    if (activePrivateParticipant) {
      const dmId =
        privateChatIds[activePrivateParticipant.id] ||
        chatService.ensureDirectChat(activePrivateParticipant);
      if (!dmId) return;
      if (!privateChatIds[activePrivateParticipant.id]) {
        setPrivateChatIds((prev) => ({ ...prev, [activePrivateParticipant.id]: dmId }));
      }
      await chatService.sendMessage(dmId, {
        id: `msg_mpriv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sender: 'user',
        senderName: currentUser?.name || 'You',
        text,
        time: formatNowTime(),
        read: true,
      });
      setChatInput('');
      return;
    }

    setGroupMessages((prev) => [
      ...prev,
      { id: `mmsg_${Date.now()}`, author: currentUser?.name || 'You', text, isSelf: true },
    ]);
    setChatInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Virtual Music Session: ${musicSession.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#140C2C] text-white"
    >
      {activeTrack?.previewUrl && (
        <audio
          ref={audioRef}
          src={activeTrack.previewUrl}
          playsInline
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => handleSwitchTrack('next')}
        />
      )}

      {/* Top Static Header Bar */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-cosmic-border bg-[#1A112A] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar src={musicSession.hostAvatar} name={musicSession.host} size="sm" ring />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="truncate font-display text-sm font-bold text-white sm:text-base">
                {musicSession.title}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-hubble-primary px-2 py-0.5 text-[10px] font-bold text-white">
                <Music2 className="h-3 w-3" />
                SYNCED LIVE
              </span>
            </div>
            <p className="truncate text-[11px] text-cosmic-muted">
              Listening together · {1 + participants.length}{' '}
              {participants.length === 0 ? 'participant' : 'participants'} in session
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onManageParticipants?.(musicSession)}
            aria-label="Add or manage session participants"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-cosmic-border bg-cosmic-elevated px-3 text-xs font-bold text-white hover:bg-cosmic-border"
          >
            <UserPlus className="h-4 w-4 text-cosmic-accent" />
            <span className="hidden sm:inline">Add Participants</span>
            <span className="rounded-full bg-hubble-primary px-1.5 py-0.5 text-[10px] text-white">
              {participants.length}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopySessionLink}
            aria-label="Share music session invite link"
            title="Share Session"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl border border-cosmic-border bg-cosmic-elevated text-cosmic-accent hover:bg-cosmic-border"
          >
            <Share2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleLeaveSession}
            aria-label="Close music session"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl border border-cosmic-border bg-cosmic-elevated text-white hover:bg-cosmic-border"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content: Responsive Video Grid + Queue / Private & Group Chat Drawer */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
          <div className={`mx-auto grid h-full max-w-6xl auto-rows-fr gap-3 ${gridColsClass}`}>
            {/* Tile 1: Shared Synced Music Player Tile */}
            <div className="flex min-h-[220px] flex-col overflow-hidden rounded-2xl border border-hubble-primary/60 bg-[#1C1238]">
              <div className="relative flex flex-1 flex-col items-center justify-center p-4 text-center">
                {activeTrack && (
                  <>
                    <div className="relative h-24 w-24 overflow-hidden rounded-2xl border border-cosmic-border bg-[#140C2C] shadow-cosmic">
                      <img
                        src={activeTrack.artwork}
                        alt={activeTrack.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-3 max-w-full truncate font-display text-sm font-bold text-white">
                      {activeTrack.title}
                    </p>
                    <p className="max-w-full truncate text-xs text-cosmic-muted">
                      {activeTrack.artist} · {activeTrack.genre}
                    </p>

                    <div className="mt-3 w-full max-w-xs space-y-1">
                      <input
                        type="range"
                        min={0}
                        max={Math.max(1, Math.floor(duration))}
                        value={Math.min(Math.floor(currentTime), Math.floor(duration))}
                        onChange={handleSeek}
                        aria-label="Music playback position"
                        className="h-1 w-full cursor-pointer accent-[#8B5CF6]"
                      />
                      <div className="flex justify-between text-[10px] font-semibold text-cosmic-muted">
                        <span>{formatDurationSeconds(currentTime)}</span>
                        <span>{formatDurationSeconds(duration)}</span>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSwitchTrack('prev')}
                        aria-label="Previous track"
                        className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-cosmic-elevated text-white hover:bg-cosmic-border"
                      >
                        <SkipBack className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        aria-label={isPlaying ? 'Pause music' : 'Play music'}
                        className="focus-ring flex h-10 w-10 items-center justify-center rounded-full bg-hubble-primary text-white hover:brightness-110"
                      >
                        {isPlaying ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4 translate-x-[1px]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchTrack('next')}
                        aria-label="Next track"
                        className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-cosmic-elevated text-white hover:bg-cosmic-border"
                      >
                        <SkipForward className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleMute}
                        aria-pressed={isMuted}
                        aria-label={isMuted ? 'Unmute song' : 'Mute song'}
                        title={isMuted ? 'Unmute Song' : 'Mute Song'}
                        className={`focus-ring flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                          isMuted
                            ? 'bg-hubble-primary text-white'
                            : 'bg-cosmic-elevated text-cosmic-accent hover:bg-cosmic-border'
                        }`}
                      >
                        {isMuted || volume === 0 ? (
                          <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveTrack(activeTrack)}
                        aria-label={isTrackSaved ? 'Remove track from Saved' : 'Save track'}
                        className={`focus-ring flex h-8 w-8 items-center justify-center rounded-full ${
                          isTrackSaved
                            ? 'bg-hubble-primary text-white'
                            : 'bg-cosmic-elevated text-cosmic-accent hover:bg-cosmic-border'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" fill={isTrackSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-cosmic-border/80 bg-[#241538] px-3 py-2">
                <span className="truncate text-xs font-bold text-white">
                  Shared Music Player ({isPlaying ? 'Playing' : 'Paused'})
                </span>
                <span className="text-[11px] font-semibold text-cosmic-accent">
                  {isMuted || volume === 0 ? 'Muted · Synced' : 'Synced'}
                </span>
              </div>
            </div>

            {/* Tile 2: Current User ("You") */}
            <div className="flex min-h-[220px] flex-col overflow-hidden rounded-2xl border border-cosmic-border bg-[#241538]">
              <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#1C1238]">
                {cameraEnabled && !cameraError ? (
                  <video
                    ref={selfVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full scale-x-[-1] object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-4 text-center">
                    <Avatar
                      src={currentUser?.avatarUrl}
                      name={currentUser?.name || 'You'}
                      size="lg"
                      ring
                    />
                    <span className="mt-2 rounded-full bg-cosmic-elevated px-2.5 py-0.5 text-[10px] font-semibold text-cosmic-muted">
                      {cameraEnabled && cameraError ? cameraError : 'Camera Off'}
                    </span>
                  </div>
                )}

                <span className="absolute left-2.5 top-2.5 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">
                  You
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-cosmic-border/80 bg-[#241538] px-3 py-2">
                <span className="truncate text-xs font-bold text-white">
                  {currentUser?.name || 'You'}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {cameraEnabled ? (
                    <Video className="h-3.5 w-3.5 text-cosmic-accent" />
                  ) : (
                    <VideoOff className="h-3.5 w-3.5 text-cosmic-muted" />
                  )}
                  {micEnabled ? (
                    <Mic className="h-3.5 w-3.5 text-cosmic-accent" />
                  ) : (
                    <MicOff className="h-3.5 w-3.5 text-cosmic-muted" />
                  )}
                </div>
              </div>
            </div>

            {/* Tiles 3..N: Joined Hubber Participant Video Tiles with Individual Chat */}
            {participants.map((person, index) => {
              const isCameraOn = Boolean(remoteCameraMap[person.id]);
              const canSpeak = Boolean(person.permissions?.canSpeak);
              const isChatActive = sidePanel === 'chat' && chatTarget === person.id;
              const sampleVideo =
                PARTICIPANT_SAMPLE_VIDEOS[index % PARTICIPANT_SAMPLE_VIDEOS.length];

              return (
                <div
                  key={person.id}
                  className={`flex min-h-[220px] flex-col overflow-hidden rounded-2xl border bg-[#241538] ${
                    isChatActive ? 'border-cosmic-accent' : 'border-cosmic-border'
                  }`}
                >
                  <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#1C1238]">
                    {isCameraOn ? (
                      <video
                        src={sampleVideo}
                        poster={person.avatar}
                        autoPlay
                        playsInline
                        loop
                        muted
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center p-4 text-center">
                        <Avatar src={person.avatar} name={person.name} size="lg" ring />
                        <span className="mt-2 rounded-full bg-cosmic-elevated px-2.5 py-0.5 text-[10px] font-semibold text-cosmic-muted">
                          Listening Together
                        </span>
                      </div>
                    )}

                    <div className="absolute left-2.5 top-2.5">
                      <Badge variant={person.role === 'co-host' ? 'purple' : 'neutral'}>
                        {person.role === 'co-host' ? 'Co-Host' : 'Hubber'}
                      </Badge>
                    </div>

                    <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setRemoteCameraMap((prev) => ({
                            ...prev,
                            [person.id]: !prev[person.id],
                          }))
                        }
                        aria-label={`Toggle camera view for ${person.name}`}
                        className="focus-ring flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85"
                      >
                        {isCameraOn ? (
                          <Video className="h-3.5 w-3.5 text-cosmic-accent" />
                        ) : (
                          <VideoOff className="h-3.5 w-3.5 text-cosmic-muted" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(person)}
                        aria-label={`Remove ${person.name}`}
                        className="focus-ring flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-hubble-error"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Participant Name + Individual Private Chat Button */}
                  <div className="flex items-center justify-between gap-2 border-t border-cosmic-border/80 bg-[#241538] px-3 py-2">
                    <span className="truncate text-xs font-bold text-white">{person.name}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenPrivateChat(person)}
                        aria-label={`Private chat with ${person.name}`}
                        title={`Chat with ${person.name}`}
                        className={`focus-ring inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold transition-colors ${
                          isChatActive
                            ? 'bg-hubble-primary text-white'
                            : 'bg-cosmic-elevated text-cosmic-accent hover:bg-hubble-primary hover:text-white'
                        }`}
                      >
                        <MessageSquare className="h-3 w-3" />
                        Chat
                      </button>
                      {canSpeak ? (
                        <Mic className="h-3.5 w-3.5 shrink-0 text-cosmic-accent" />
                      ) : (
                        <MicOff className="h-3.5 w-3.5 shrink-0 text-cosmic-muted" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Optional Static Side Drawer: Shared Queue OR Group + Private Chat */}
        {sidePanel && (
          <aside className="flex w-72 shrink-0 flex-col border-l border-cosmic-border bg-[#1A112A] sm:w-80">
            <div className="border-b border-cosmic-border px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-display text-xs font-bold uppercase tracking-wider text-cosmic-accent">
                  {sidePanel === 'queue'
                    ? 'Shared Track Queue'
                    : activePrivateParticipant
                      ? `Private · ${activePrivateParticipant.name}`
                      : 'Session Group Chat'}
                </p>
                <button
                  type="button"
                  onClick={() => setSidePanel(null)}
                  aria-label="Close side panel"
                  className="focus-ring rounded-lg p-1 text-cosmic-muted hover:bg-cosmic-elevated hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {sidePanel === 'chat' && (
                <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => setChatTarget('group')}
                    className={`focus-ring shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      chatTarget === 'group'
                        ? 'bg-hubble-primary text-white'
                        : 'bg-cosmic-elevated text-cosmic-muted hover:text-white'
                    }`}
                  >
                    Group Chat
                  </button>
                  {participants.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => handleOpenPrivateChat(person)}
                      className={`focus-ring inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${
                        chatTarget === person.id
                          ? 'bg-hubble-primary text-white'
                          : 'bg-cosmic-elevated text-cosmic-muted hover:text-white'
                      }`}
                    >
                      <Lock className="h-2.5 w-2.5" />
                      <span>{person.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {sidePanel === 'queue' ? (
              <ul className="flex-1 divide-y divide-cosmic-border/60 overflow-y-auto overscroll-contain p-2.5">
                {sessionTracks.map((track) => {
                  const isCurrent = track.id === activeTrack?.id;
                  const saved = Boolean(savedMusicIds[track.id]);
                  return (
                    <li
                      key={track.id}
                      className={`flex items-center justify-between gap-2 rounded-xl p-2 ${
                        isCurrent ? 'bg-hubble-primary/25' : 'hover:bg-cosmic-elevated/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSwitchTrack(track.id)}
                        className="focus-ring flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <img
                          src={track.artwork}
                          alt={track.title}
                          className="h-9 w-9 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-white">{track.title}</p>
                          <p className="truncate text-[11px] text-cosmic-muted">
                            {track.artist} · {track.duration}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveTrack(track)}
                        aria-label={saved ? `Unsave ${track.title}` : `Save ${track.title}`}
                        className={`focus-ring flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          saved ? 'text-cosmic-accent' : 'text-cosmic-muted hover:text-white'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" fill={saved ? 'currentColor' : 'none'} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <>
                {activePrivateParticipant && (
                  <div className="flex items-center gap-2 border-b border-cosmic-border/60 bg-cosmic-elevated/40 px-3.5 py-2">
                    <Avatar
                      src={activePrivateParticipant.avatar}
                      name={activePrivateParticipant.name}
                      size="xs"
                      ring
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-white">
                        {activePrivateParticipant.name}
                      </p>
                      <p className="truncate text-[10px] text-cosmic-muted">
                        {activePrivateParticipant.handle} · Private DM
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex-1 space-y-2 overflow-y-auto overscroll-contain p-3 text-xs">
                  {activePrivateParticipant ? (
                    privateMessages.length === 0 ? (
                      <p className="py-6 text-center text-[11px] text-cosmic-muted">
                        Chat privately with {activePrivateParticipant.name} without leaving this Jam session.
                      </p>
                    ) : (
                      privateMessages.map((msg) => {
                        const isMine = msg.sender === 'user' || msg.sender === 'me';
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[85%] rounded-xl px-2.5 py-2 ${
                                isMine
                                  ? 'bg-hubble-primary text-white'
                                  : 'bg-cosmic-elevated text-white/95'
                              }`}
                            >
                              <p>{msg.text}</p>
                            </div>
                            <span className="mt-0.5 text-[10px] text-cosmic-muted">
                              {msg.time}
                            </span>
                          </div>
                        );
                      })
                    )
                  ) : (
                    groupMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-xl px-2.5 py-2 ${
                          msg.isSelf
                            ? 'bg-hubble-primary/40 text-white'
                            : 'bg-cosmic-elevated text-white/90'
                        }`}
                      >
                        <span className="font-bold text-cosmic-accent">{msg.author}: </span>
                        <span>{msg.text}</span>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={handleSendChat}
                  className="flex items-center gap-2 border-t border-cosmic-border p-2.5"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={
                      activePrivateParticipant
                        ? `Private message ${activePrivateParticipant.name}...`
                        : 'Message everyone in session...'
                    }
                    aria-label="Send music session message"
                    className="focus-ring min-w-0 flex-1 rounded-xl border border-cosmic-border bg-cosmic-bg px-3 py-2 text-xs text-white placeholder:text-cosmic-muted"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-hubble-primary text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </>
            )}
          </aside>
        )}
      </div>

      {/* Bottom WhatsApp-Style Static Call + Music Playback Control Bar */}
      <footer className="flex shrink-0 items-center justify-center border-t border-cosmic-border bg-[#1A112A] px-3 py-3">
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            title={isPlaying ? 'Pause Music' : 'Play Music'}
            className="focus-ring flex h-11 w-11 items-center justify-center rounded-full border border-hubble-primary bg-hubble-primary text-white hover:brightness-110"
          >
            {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-[1px]" />}
          </button>

          <div className="flex items-center gap-2 rounded-full border border-cosmic-border bg-cosmic-elevated px-3 py-2">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-pressed={isMuted}
              aria-label={isMuted ? 'Unmute music' : 'Mute music'}
              title={isMuted ? 'Unmute Song' : 'Mute Song'}
              className={`focus-ring inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold transition-colors ${
                isMuted || volume === 0
                  ? 'bg-hubble-primary text-white'
                  : 'text-white hover:text-cosmic-accent'
              }`}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-cosmic-accent" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isMuted || volume === 0 ? 'Unmute' : 'Mute'}</span>
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              aria-label="Music volume"
              onChange={(e) => {
                const next = Number(e.target.value);
                setVolume(next);
                if (audioRef.current) {
                  audioRef.current.volume = next;
                  audioRef.current.muted = next === 0;
                }
                setJamMusicMuted(next === 0);
              }}
              className="h-1 w-20 cursor-pointer accent-[#C4A8FF]"
            />
          </div>

          <button
            type="button"
            onClick={() => setMicEnabled((v) => !v)}
            aria-label={micEnabled ? 'Mute microphone' : 'Unmute microphone'}
            title={micEnabled ? 'Mute Mic' : 'Unmute Mic'}
            className={`focus-ring flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
              micEnabled
                ? 'border-hubble-primary bg-hubble-primary text-white'
                : 'border-cosmic-border bg-cosmic-elevated text-white hover:bg-cosmic-border'
            }`}
          >
            {micEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setCameraEnabled((v) => !v)}
            aria-label={cameraEnabled ? 'Turn off camera' : 'Turn on camera'}
            title={cameraEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
            className={`focus-ring flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
              cameraEnabled
                ? 'border-hubble-primary bg-hubble-primary text-white'
                : 'border-cosmic-border bg-cosmic-elevated text-white hover:bg-cosmic-border'
            }`}
          >
            {cameraEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => onManageParticipants?.(musicSession)}
            aria-label="Add participants"
            title="Add Participants"
            className="focus-ring flex h-11 w-11 items-center justify-center rounded-full border border-cosmic-border bg-cosmic-elevated text-white hover:bg-cosmic-border"
          >
            <Users className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setSidePanel((p) => (p === 'queue' ? null : 'queue'))}
            aria-label="Toggle shared music queue"
            title="Shared Queue"
            className={`focus-ring flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
              sidePanel === 'queue'
                ? 'border-hubble-primary bg-hubble-primary text-white'
                : 'border-cosmic-border bg-cosmic-elevated text-white hover:bg-cosmic-border'
            }`}
          >
            <ListMusic className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setSidePanel((p) => (p === 'chat' ? null : 'chat'))}
            aria-label="Toggle session chat"
            title="Session Chat"
            className={`focus-ring flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
              sidePanel === 'chat'
                ? 'border-hubble-primary bg-hubble-primary text-white'
                : 'border-cosmic-border bg-cosmic-elevated text-white hover:bg-cosmic-border'
            }`}
          >
            <MessageSquare className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={handleLeaveSession}
            aria-label="Leave music session"
            title="Leave Session"
            className="focus-ring inline-flex h-11 items-center gap-2 rounded-full bg-hubble-error px-5 text-xs font-bold text-white hover:brightness-110"
          >
            <PhoneOff className="h-4 w-4" />
            <span>Leave</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
