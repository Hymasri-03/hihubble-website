import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  Radio,
  Send,
  Share2,
  UserPlus,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { chatService, concertService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { Avatar, Badge } from '@/components/ui';
import { stopActiveAudio } from '@/features/music/audioController';

const EMPTY_ARRAY = Object.freeze([]);

const INITIAL_STAGE_CHAT = [
  { id: 'sc1', author: 'Alex Rivers', text: 'Audio and stage video look super sharp!' },
  { id: 'sc2', author: 'Maya Patel', text: 'So good watching this virtual concert together!' },
  { id: 'sc3', author: 'Jamie Sun', text: 'Turn up the volume for the next track!' },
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

export function VirtualConcertStreamModal({
  concert,
  booking,
  participants: participantsProp,
  onClose,
  onShare,
  onManageParticipants,
}) {
  const showToast = useToastStore((s) => s.showToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const chatsRaw = useAppStore((s) => s.chats);

  const chats = chatsRaw || EMPTY_ARRAY;
  const participants = participantsProp || EMPTY_ARRAY;

  const concertId = concert?.id || null;
  const concertAudioUrl = concert?.streamAudioUrl || '';

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const stageVideoRef = useRef(null);
  const stageAudioRef = useRef(null);
  const selfVideoRef = useRef(null);
  const webcamStreamRef = useRef(null);
  const chatEndRef = useRef(null);

  const [stagePlaying, setStagePlaying] = useState(true);
  const [stageMuted, setStageMuted] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [remoteCameraMap, setRemoteCameraMap] = useState({});

  // Restored Group Concert Chat + Individual Participant Private Chat
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTarget, setChatTarget] = useState('group'); // 'group' | participantId
  const [privateChatIds, setPrivateChatIds] = useState({}); // { [participantId]: dmChatId }
  const [groupMessages, setGroupMessages] = useState(INITIAL_STAGE_CHAT);
  const [chatInput, setChatInput] = useState('');

  const stopWebcam = () => {
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach((track) => track.stop());
      webcamStreamRef.current = null;
    }
    if (selfVideoRef.current) {
      selfVideoRef.current.srcObject = null;
    }
  };

  // Lock background scrolling while concert screen is open
  useEffect(() => {
    if (!concertId) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [concertId]);

  // Escape key handler (stable via ref — never resets concert state)
  useEffect(() => {
    if (!concertId) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [concertId]);

  // Initialize state ONLY when concertId changes (prevents flickering on participant/store updates)
  useEffect(() => {
    if (!concertId) return undefined;
    stopActiveAudio();
    setStagePlaying(true);
    setStageMuted(false);
    setMicEnabled(false);
    setCameraEnabled(false);
    setCameraError('');
    setChatOpen(false);
    setChatTarget('group');
    setPrivateChatIds({});
    setGroupMessages(INITIAL_STAGE_CHAT);
    setChatInput('');

    return () => {
      stopWebcam();
    };
  }, [concertId]);

  // Sync participant camera states without useless state churn
  const participantSignature = useMemo(
    () => participants.map((p) => `${p.id}:${p.role || ''}:${p.status || ''}`).join('|'),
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
          next[p.id] = p.role === 'co-host' && p.status === 'accepted';
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [participantSignature, participants]);

  // If the currently open private-chat participant was removed, return cleanly to Group Chat
  useEffect(() => {
    if (chatTarget !== 'group' && !participants.some((p) => p.id === chatTarget)) {
      setChatTarget('group');
    }
  }, [chatTarget, participants]);

  // Sync live concert stage video + audio (keyed strictly on primitives to prevent reloads)
  useEffect(() => {
    if (!concertId) return undefined;
    const videoEl = stageVideoRef.current;
    const audioEl = stageAudioRef.current;

    if (videoEl) {
      videoEl.muted = Boolean(concertAudioUrl) || stageMuted;
    }
    if (audioEl) {
      audioEl.muted = stageMuted;
      audioEl.volume = 0.75;
    }

    if (stagePlaying) {
      videoEl?.play().catch(() => {});
      audioEl?.play().catch(() => {
        setStageMuted(true);
      });
    } else {
      videoEl?.pause();
      audioEl?.pause();
    }

    return undefined;
  }, [concertId, concertAudioUrl, stagePlaying, stageMuted]);

  // Live webcam preview for user tile
  useEffect(() => {
    if (!concertId) return undefined;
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
  }, [concertId, cameraEnabled]);

  useEffect(() => {
    return () => {
      stageVideoRef.current?.pause();
      stageAudioRef.current?.pause();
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
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [chatOpen, chatTarget, groupMessages.length, privateMessages.length]);

  const totalTiles = 2 + participants.length;
  const gridColsClass = useMemo(() => {
    if (totalTiles <= 2) return 'grid-cols-1 sm:grid-cols-2';
    if (totalTiles <= 4) return 'grid-cols-2';
    return 'grid-cols-2 lg:grid-cols-3';
  }, [totalTiles]);

  if (!concert) return null;

  const isLive = concert.status === 'live';

  const handleOpenPrivateChat = (person) => {
    const dmId = chatService.ensureDirectChat(person);
    if (dmId) {
      setPrivateChatIds((prev) =>
        prev[person.id] === dmId ? prev : { ...prev, [person.id]: dmId }
      );
      chatService.markRead(dmId);
    }
    setChatTarget(person.id);
    setChatOpen(true);
    setChatInput('');
  };

  const handleToggleStageAudio = () => {
    const nextMuted = !stageMuted;
    setStageMuted(nextMuted);
    if (!nextMuted && stageAudioRef.current && stagePlaying) {
      stageAudioRef.current.muted = false;
      stageAudioRef.current.play().catch(() => {});
    }
  };

  const handleToggleRemoteCamera = (participantId) => {
    setRemoteCameraMap((prev) => ({
      ...prev,
      [participantId]: !prev[participantId],
    }));
  };

  const handleRemoveParticipant = async (person) => {
    try {
      await concertService.removeParticipant(concert.id, person.id);
      showToast(`${person.name} left the concert screen`, 'info');
    } catch {
      showToast('Could not remove participant', 'error');
    }
  };

  const handleLeaveConcert = () => {
    stopWebcam();
    stageVideoRef.current?.pause();
    stageAudioRef.current?.pause();
    onCloseRef.current?.();
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to chat during the concert.');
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
        id: `msg_cpriv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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
      { id: `msg_${Date.now()}`, author: currentUser?.name || 'You', text, isSelf: true },
    ]);
    setChatInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Virtual Concert Screen: ${concert.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#140C2C] text-white"
    >
      {concert.streamAudioUrl && (
        <audio ref={stageAudioRef} src={concert.streamAudioUrl} loop playsInline />
      )}

      {/* Top Static Call Header */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-cosmic-border bg-[#1A112A] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar src={concert.artistAvatar} name={concert.artist} size="sm" ring />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="truncate font-display text-sm font-bold text-white sm:text-base">
                {concert.title}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-hubble-primary px-2 py-0.5 text-[10px] font-bold text-white">
                <Radio className="h-3 w-3" />
                {isLive ? 'LIVE' : 'VIRTUAL'}
              </span>
            </div>
            <p className="truncate text-[11px] text-cosmic-muted">
              {concert.artist} · {1 + participants.length}{' '}
              {participants.length === 0 ? 'participant' : 'participants'} in concert
              {booking?.slotCode ? ` · ${booking.slotCode}` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onManageParticipants?.(concert)}
            aria-label="Add or manage concert participants"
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
            onClick={() => onShare?.(concert)}
            aria-label="Share virtual concert"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl border border-cosmic-border bg-cosmic-elevated text-cosmic-accent hover:bg-cosmic-border"
          >
            <Share2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleLeaveConcert}
            aria-label="Close virtual concert screen"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-xl border border-cosmic-border bg-cosmic-elevated text-white hover:bg-cosmic-border"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content: Responsive WhatsApp-Style Grid + Group & Private Chat Panel */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
          <div className={`mx-auto grid h-full max-w-6xl auto-rows-fr gap-3 ${gridColsClass}`}>
            {/* Tile 1: Live Concert Artist Stage */}
            <div className="flex min-h-[210px] flex-col overflow-hidden rounded-2xl border border-hubble-primary/60 bg-[#1C1238]">
              <div className="relative flex-1 overflow-hidden bg-black">
                <video
                  ref={stageVideoRef}
                  src={concert.streamVideoUrl}
                  poster={concert.poster}
                  playsInline
                  autoPlay
                  loop
                  muted={Boolean(concert.streamAudioUrl) || stageMuted}
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-hubble-primary px-2.5 py-0.5 text-[10px] font-bold text-white">
                    <Radio className="h-3 w-3" />
                    Concert Stage
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStagePlaying((v) => !v)}
                  aria-label={stagePlaying ? 'Pause concert stage' : 'Play concert stage'}
                  className="focus-ring absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black/90"
                >
                  {stagePlaying ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                  )}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-cosmic-border/80 bg-[#241538] px-3 py-2">
                <span className="truncate text-xs font-bold text-white">
                  {concert.artist} (Live Stage)
                </span>
                {stageMuted ? (
                  <VolumeX className="h-3.5 w-3.5 shrink-0 text-cosmic-muted" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-cosmic-accent" />
                )}
              </div>
            </div>

            {/* Tile 2: Current User ("You") */}
            <div className="flex min-h-[210px] flex-col overflow-hidden rounded-2xl border border-cosmic-border bg-[#241538]">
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

            {/* Tiles 3..N: Added Participants with Individual Private Chat Button */}
            {participants.map((person, index) => {
              const isCameraOn = Boolean(remoteCameraMap[person.id]);
              const canSpeak = Boolean(person.permissions?.canSpeak);
              const isChatActive = chatOpen && chatTarget === person.id;
              const sampleVideo =
                PARTICIPANT_SAMPLE_VIDEOS[index % PARTICIPANT_SAMPLE_VIDEOS.length];

              return (
                <div
                  key={person.id}
                  className={`flex min-h-[210px] flex-col overflow-hidden rounded-2xl border bg-[#241538] ${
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
                        <Avatar
                          src={person.avatar}
                          name={person.name}
                          size="lg"
                          ring={person.status === 'accepted'}
                        />
                        <span className="mt-2 rounded-full bg-cosmic-elevated px-2.5 py-0.5 text-[10px] font-semibold text-cosmic-muted">
                          {person.status === 'accepted' ? 'Camera Off' : 'Invited · Joining'}
                        </span>
                      </div>
                    )}

                    <div className="absolute left-2.5 top-2.5 flex items-center gap-1">
                      <Badge variant={person.role === 'co-host' ? 'purple' : 'neutral'}>
                        {person.role === 'co-host'
                          ? 'Co-Host'
                          : person.role === 'restricted'
                            ? 'Restricted'
                            : 'Hubber'}
                      </Badge>
                    </div>

                    <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleRemoteCamera(person.id)}
                        aria-label={
                          isCameraOn
                            ? `Turn off ${person.name} video preview`
                            : `Enable ${person.name} video preview`
                        }
                        title={isCameraOn ? 'Switch to profile picture' : 'Enable video'}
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
                        aria-label={`Remove ${person.name} from concert`}
                        title="Remove participant"
                        className="focus-ring flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-hubble-error"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Participant Name + Individual Private Chat Option */}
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
                        <Mic className="h-3.5 w-3.5 text-cosmic-accent" />
                      ) : (
                        <MicOff className="h-3.5 w-3.5 text-cosmic-muted" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Side Chat Panel: Supports BOTH Restored Group Concert Chat & Individual Private Chat */}
        {chatOpen && (
          <aside className="flex w-72 shrink-0 flex-col border-l border-cosmic-border bg-[#1A112A] sm:w-80">
            <div className="border-b border-cosmic-border px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-display text-xs font-bold uppercase tracking-wider text-cosmic-accent">
                  {activePrivateParticipant
                    ? `Private · ${activePrivateParticipant.name}`
                    : 'Concert Group Chat'}
                </p>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Close concert chat"
                  className="focus-ring rounded-lg p-1 text-cosmic-muted hover:bg-cosmic-elevated hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Switcher between Group Chat & Private Participant Chats */}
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
            </div>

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
                    Start a private chat with {activePrivateParticipant.name} without leaving the concert.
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
                        <span className="mt-0.5 text-[10px] text-cosmic-muted">{msg.time}</span>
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
                    : 'Message everyone in concert...'
                }
                aria-label="Send concert chat message"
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
          </aside>
        )}
      </div>

      {/* Bottom WhatsApp-Style Static Call Controls Bar */}
      <footer className="flex shrink-0 items-center justify-center border-t border-cosmic-border bg-[#1A112A] px-3 py-3">
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMicEnabled((prev) => !prev)}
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
            onClick={() => setCameraEnabled((prev) => !prev)}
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
            onClick={handleToggleStageAudio}
            aria-label={stageMuted ? 'Unmute concert audio' : 'Mute concert audio'}
            title={stageMuted ? 'Unmute Concert' : 'Mute Concert'}
            className={`focus-ring flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
              !stageMuted
                ? 'border-hubble-primary bg-hubble-primary/25 text-cosmic-accent'
                : 'border-cosmic-border bg-cosmic-elevated text-cosmic-muted hover:bg-cosmic-border'
            }`}
          >
            {stageMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => onManageParticipants?.(concert)}
            aria-label="Add participants"
            title="Add Participants"
            className="focus-ring flex h-11 w-11 items-center justify-center rounded-full border border-cosmic-border bg-cosmic-elevated text-white hover:bg-cosmic-border"
          >
            <Users className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setChatOpen((v) => !v)}
            aria-label={chatOpen ? 'Hide concert chat' : 'Open concert chat'}
            title="Concert Chat"
            className={`focus-ring flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
              chatOpen
                ? 'border-hubble-primary bg-hubble-primary text-white'
                : 'border-cosmic-border bg-cosmic-elevated text-white hover:bg-cosmic-border'
            }`}
          >
            <MessageSquare className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={handleLeaveConcert}
            aria-label="Leave concert"
            title="Leave Concert"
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
