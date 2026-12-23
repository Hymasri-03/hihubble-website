import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Camera,
  Check,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Mic,
  MoreVertical,
  Play,
  Plus,
  Search,
  Send,
  Smile,
  Square,
  Sticker,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { chatService, postService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import {
  AdaptiveModal,
  Avatar,
  Badge,
  BrandLogo,
  Button,
  EmptyState,
  Input,
} from '@/components/ui';
import { createLocalMediaUrl, formatCompactCount, getExactCommentCount } from '@/utils/format';
import { getUserProfilePath } from '@/utils/profileNav';
import { resolveLiveAuthor } from '@/utils/authorProfile';
import { PostOptionsMenuModal } from '@/features/posts/PostOptionsMenuModal';
import { goBack, readSessionState, writeSessionState } from '@/utils/navigation';
import { CameraCaptureModal } from './CameraCaptureModal';
import {
  AnimatedMascotEmote,
  MascotStickerSprite,
  StickerPickerPanel,
} from './StickerPickerPanel';

const QUICK_EMOJIS = ['😀', '😂', '❤️', '🔥', '✨', '🎉', '🙌', '💜', '😍', '🚀', '🎵', '👏'];

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'direct', label: 'Direct' },
  { id: 'groups', label: 'Groups' },
];

function isChatOnline(chat) {
  if (!chat) return false;
  if (chat.isGroup) {
    return (
      Boolean(chat.members?.some((m) => m.id !== 'me' && m.isOnline)) ||
      /\b[1-9]\d*\s+online\b/i.test(chat.status || '')
    );
  }
  return (chat.status || '').toLowerCase() === 'online';
}

function formatCurrentTime() {
  return new Date()
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    .toLowerCase();
}

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

export default function ChatInboxPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const showToast = useToastStore((s) => s.showToast);

  const rawChats = useAppStore((s) => s.chats);
  const chats = rawChats || EMPTY_ARRAY;
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const rawStorePosts = useAppStore((s) => s.posts);
  const storePosts = rawStorePosts || EMPTY_ARRAY;
  const rawLikedPosts = useAppStore((s) => s.likedPosts);
  const likedPosts = rawLikedPosts || EMPTY_OBJECT;
  const rawBuzzedPosts = useAppStore((s) => s.buzzedPosts);
  const buzzedPosts = rawBuzzedPosts || EMPTY_OBJECT;
  const rawSavedPostIds = useAppStore((s) => s.savedPostIds);
  const savedPostIds = rawSavedPostIds || EMPTY_OBJECT;

  const [viewedSharedPost, setViewedSharedPost] = useState(null);
  const [sharedMenuPost, setSharedMenuPost] = useState(null);

  const initialChatId = searchParams.get('chatId');
  const [activeChatId, setActiveChatId] = useState(initialChatId || null);

  useEffect(() => {
    const paramChatId = searchParams.get('chatId');
    if (!paramChatId) {
      setActiveChatId(null);
      return;
    }
    const target = chats.find((c) => c.id === paramChatId);
    if (target) {
      setActiveChatId(target.id);
      if (target.unreadCount > 0) {
        chatService.markRead(target.id);
      }
    }
  }, [searchParams, chats]);
  const [filterTab, setFilterTab] = useState(() =>
    readSessionState('hihubble_chats_filter_tab', 'all')
  );
  const [searchQuery, setSearchQuery] = useState(() =>
    readSessionState('hihubble_chats_search_query', '')
  );

  useEffect(() => {
    writeSessionState('hihubble_chats_filter_tab', filterTab);
  }, [filterTab]);

  useEffect(() => {
    writeSessionState('hihubble_chats_search_query', searchQuery);
  }, [searchQuery]);
  const [chatDraft, setChatDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [activeSubPicker, setActiveSubPicker] = useState(null); // 'emoji' | 'sticker' | null
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState({});
  const [creatingGroup, setCreatingGroup] = useState(false);

  const messagesContainerRef = useRef(null);
  const photoInputRef = useRef(null);
  const messageInputRef = useRef(null);
  const activeChatIdRef = useRef(activeChatId);
  const currentUserRef = useRef(currentUser);
  const sessionRef = useRef(session);

  activeChatIdRef.current = activeChatId;
  currentUserRef.current = currentUser;
  sessionRef.current = session;

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || null,
    [chats, activeChatId]
  );

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (activeChat && container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [activeChat?.id, activeChat?.messages?.length]);

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = chats.filter((chat) => {
      if (filterTab === 'direct' && chat.isGroup) return false;
      if (filterTab === 'groups' && !chat.isGroup) return false;
      if (!q) return true;
      const inName = (chat.name || '').toLowerCase().includes(q);
      const inPreview = (chat.lastMessage || '').toLowerCase().includes(q);
      const inMembers = (chat.members || []).some((m) =>
        (m.name || '').toLowerCase().includes(q)
      );
      return inName || inPreview || inMembers;
    });

    return matched
      .map((chat, index) => ({
        chat,
        index,
        ts: typeof chat.lastActivityAt === 'number' ? chat.lastActivityAt : 0,
      }))
      .sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : a.index - b.index))
      .map((entry) => entry.chat);
  }, [chats, filterTab, searchQuery]);

  const availableDirectoryUsers = useMemo(
    () =>
      Object.values(userDirectory).filter(
        (u) => u?.name && u.name !== currentUser?.name
      ),
    [userDirectory, currentUser?.name]
  );

  const guardGuestWrite = () => {
    if (!session || session.isGuest) {
      showToast(
        'Guest mode is read-only',
        'error',
        'Sign in to send messages or create groups.',
        {
          actionLabel: 'Open Auth',
          onAction: () => navigate('/auth'),
        }
      );
      return true;
    }
    return false;
  };

  const handleOpenChat = async (chat) => {
    setActiveChatId(chat.id);
    if (searchParams.get('chatId') !== chat.id) {
      setSearchParams({ chatId: chat.id });
    }
    setAttachMenuOpen(false);
    setActiveSubPicker(null);
    setIsRecordingVoice(false);
    if (chat.unreadCount > 0) {
      await chatService.markRead(chat.id);
    }
  };

  const sendBuiltMessage = async (payload) => {
    if (guardGuestWrite()) return;
    if (!activeChat || sending) return;
    const msg = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      senderName: currentUser?.name || 'You',
      time: formatCurrentTime(),
      read: true,
      ...payload,
    };
    setSending(true);
    try {
      await chatService.sendMessage(activeChat.id, msg);
    } catch {
      showToast('Message failed to send', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (guardGuestWrite()) return;
    if (!activeChat || sending) return;

    const text = chatDraft.trim();
    if (!text) {
      showToast('Message cannot be empty', 'error', 'Type a message before sending.');
      return;
    }

    setChatDraft('');
    setAttachMenuOpen(false);
    setActiveSubPicker(null);
    await sendBuiltMessage({ text });
  };

  const handleMediaFileSelected = async (e, sourceLabel = 'Photo') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const mediaUri = createLocalMediaUrl(file);
    const isVideo = file.type.startsWith('video/');
    setAttachMenuOpen(false);
    setActiveSubPicker(null);
    await sendBuiltMessage({
      text: isVideo ? `🎥 Shared a video` : `📷 Shared a ${sourceLabel.toLowerCase()}`,
      mediaUri,
      isVideo,
    });
  };

  const handleOpenCamera = () => {
    if (guardGuestWrite()) return;
    setAttachMenuOpen(false);
    setActiveSubPicker(null);
    setCameraModalOpen(true);
  };

  const handleSendCapturedPhoto = async (mediaUri) => {
    await sendBuiltMessage({
      text: '📷 Shared a camera photo',
      mediaUri,
      isVideo: false,
    });
  };

  const handleSendBuzz = async () => {
    setAttachMenuOpen(false);
    setActiveSubPicker(null);
    await sendBuiltMessage({
      text: '⚡ Buzzed you!',
      isBuzz: true,
    });
    showToast(`Buzzed ${activeChat?.name || 'chat'} ⚡`, 'success');
  };

  const handleShareLocation = async () => {
    if (guardGuestWrite()) return;
    setAttachMenuOpen(false);
    setActiveSubPicker(null);

    const sendLoc = async (locationName) => {
      await sendBuiltMessage({
        text: `📍 ${locationName}`,
        location: locationName,
      });
      showToast('Location shared', 'success');
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(4);
          const lng = pos.coords.longitude.toFixed(4);
          sendLoc(`Current Location (${lat}, ${lng})`);
        },
        () => {
          sendLoc('Hitech City, Hyderabad');
        },
        { timeout: 4000 }
      );
    } else {
      await sendLoc('Hitech City, Hyderabad');
    }
  };

  const handleSendSticker = useCallback(async (sticker) => {
    const currentSession = sessionRef.current;
    if (!currentSession || currentSession.isGuest) {
      showToast(
        'Guest mode is read-only',
        'error',
        'Sign in to send messages or create groups.',
        {
          actionLabel: 'Open Auth',
          onAction: () => navigate('/auth'),
        }
      );
      return;
    }
    const targetChatId = activeChatIdRef.current;
    if (!targetChatId) return;

    const previewText =
      sticker.type === 'animated-emote'
        ? `Sent a ${sticker.label} emote`
        : sticker.type === 'mascot'
          ? `Sent a ${sticker.label} sticker`
          : `${sticker.emoji} ${sticker.label}`;

    const msg = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      senderName: currentUserRef.current?.name || 'You',
      time: formatCurrentTime(),
      read: true,
      text: previewText,
      sticker,
    };

    try {
      await chatService.sendMessage(targetChatId, msg);
    } catch {
      showToast('Message failed to send', 'error');
    }
  }, [navigate, showToast]);

  const handleCloseSubPicker = useCallback(() => {
    setActiveSubPicker(null);
  }, []);

  const handleToggleVoice = async () => {
    if (guardGuestWrite()) return;
    if (isRecordingVoice) {
      setIsRecordingVoice(false);
      await sendBuiltMessage({
        text: '🎤 Voice message (0:04)',
      });
      showToast('Voice message sent', 'success');
    } else {
      setAttachMenuOpen(false);
      setActiveSubPicker(null);
      setIsRecordingVoice(true);
      showToast('Recording voice note… tap mic again to send', 'info');
    }
  };

  const handleInsertEmoji = (emoji) => {
    setChatDraft((prev) => `${prev}${emoji}`);
    messageInputRef.current?.focus();
  };

  const handleToggleGroupMember = (name) => {
    setSelectedMembers((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (guardGuestWrite()) return;
    const cleanName = groupName.trim();
    const chosenNames = Object.keys(selectedMembers).filter((k) => selectedMembers[k]);

    if (!cleanName) {
      showToast('Group name is required', 'error');
      return;
    }
    if (chosenNames.length === 0) {
      showToast('Select at least one member', 'error');
      return;
    }

    setCreatingGroup(true);
    try {
      const members = [
        {
          id: 'me',
          name: 'You',
          avatar: currentUser?.avatarUrl || '',
          isAdmin: true,
          isOnline: true,
        },
        ...chosenNames.map((name) => {
          const u = userDirectory[name];
          return {
            id: u?.id || `mem_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
            name,
            avatar: u?.avatar || '',
            isOnline: true,
          };
        }),
      ];

      const newGroup = {
        id: `grp_${Date.now()}`,
        name: cleanName,
        shortName: cleanName.length > 14 ? `${cleanName.slice(0, 13)}...` : cleanName,
        isGroup: true,
        groupEmoji: '✨',
        avatar: members[1]?.avatar || currentUser?.avatarUrl || '',
        status: `${members.length} members · ${members.length} online`,
        time: formatCurrentTime(),
        lastMessage: 'Group created. Start chatting...',
        unreadCount: 0,
        members,
        messages: [],
      };

      await chatService.createGroup(newGroup);
      setGroupName('');
      setSelectedMembers({});
      setNewGroupOpen(false);
      setActiveChatId(newGroup.id);
      showToast(`Created group "${cleanName}"`, 'success');
    } catch {
      showToast('Could not create group', 'error');
    } finally {
      setCreatingGroup(false);
    }
  };

  // Individual / Group Conversation Screen
  if (activeChat) {
    const online = isChatOnline(activeChat);
    return (
      <section className="hubble-card flex min-h-[540px] flex-col overflow-hidden">
        {/* Conversation Header */}
        <div className="flex items-center justify-between gap-3 border-b border-hubble-purpleBorder/80 px-4 py-3 dark:border-cosmic-border">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => goBack(navigate, '/chats')}
              aria-label="Back"
              className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            {activeChat.isGroup ? (
              <>
                <div className="relative shrink-0">
                  <Avatar
                    src={activeChat.avatar}
                    name={activeChat.name}
                    size="md"
                    shape="rounded-square"
                    ring={online}
                  />
                  <span
                    aria-label={online ? 'Online' : 'Offline'}
                    className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white dark:ring-cosmic-surface ${
                      online ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-cosmic-border'
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <h1 className="truncate font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                    {activeChat.name}
                  </h1>
                  <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                    {activeChat.status || 'Offline'}
                  </p>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    getUserProfilePath(
                      { name: activeChat.name, handle: activeChat.handle },
                      userDirectory,
                      currentUser
                    )
                  )
                }
                className="focus-ring group flex min-w-0 items-center gap-3 rounded-xl text-left"
              >
                <div className="relative shrink-0">
                  <Avatar
                    src={activeChat.avatar}
                    name={activeChat.name}
                    size="md"
                    shape="rounded-square"
                    ring={online}
                  />
                  <span
                    aria-label={online ? 'Online' : 'Offline'}
                    className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white dark:ring-cosmic-surface ${
                      online ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-cosmic-border'
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <h1 className="truncate font-display text-base font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                    {activeChat.name}
                  </h1>
                  <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                    {activeChat.status || 'Offline'}
                  </p>
                </div>
              </button>
            )}
          </div>

          <Badge variant="purple">{activeChat.isGroup ? 'Group' : 'DM'}</Badge>
        </div>

        {/* Messages Thread */}
        <div
          ref={messagesContainerRef}
          className="min-h-[260px] max-h-[420px] flex-1 space-y-3 overflow-y-auto px-4 py-4"
        >
          {activeChat.messages.length === 0 ? (
            <div className="py-10">
              <EmptyState
                icon={<MessageCircle className="h-6 w-6" />}
                title="Start chatting..."
                description={`Send a hello message to ${activeChat.name}!`}
              />
            </div>
          ) : (
            activeChat.messages.map((m) => {
              const isMe = m.sender === 'user';
              return (
                <div
                  key={m.id}
                  className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMe && (
                    <Avatar
                      src={m.senderAvatar || activeChat.avatar}
                      name={m.senderName || activeChat.name}
                      size="xs"
                      shape="rounded-square"
                    />
                  )}
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${
                      isMe
                        ? 'rounded-br-md bg-hubble-gradient text-white shadow-hubble-sm'
                        : 'rounded-bl-md bg-hubble-purpleBg text-hubble-textPrimary dark:bg-cosmic-elevated dark:text-white'
                    }`}
                  >
                    {!isMe && activeChat.isGroup && m.senderName && (
                      <p className="mb-0.5 text-[11px] font-bold text-hubble-primary dark:text-cosmic-accent">
                        {m.senderName}
                      </p>
                    )}
                    {m.sharedPost ? (
                      (() => {
                        const liveOriginal =
                          storePosts.find((p) => p.id === m.sharedPost.id) || m.sharedPost;
                        const spAuthor = resolveLiveAuthor(
                          liveOriginal,
                          currentUser,
                          userDirectory
                        );
                        const hasVideo = Boolean(
                          liveOriginal.isVideo && (liveOriginal.videoUrl || liveOriginal.mediaUri)
                        );
                        const previewImage = !hasVideo ? liveOriginal.mediaUri : '';
                        return (
                          <div className="space-y-2">
                            <button
                              type="button"
                              onClick={() => setViewedSharedPost(m.sharedPost)}
                              className={`focus-ring block w-full overflow-hidden rounded-xl border text-left transition-transform hover:scale-[1.01] ${
                                isMe
                                  ? 'border-white/25 bg-white/15 text-white'
                                  : 'border-hubble-purpleBorder/80 bg-white text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white'
                              }`}
                            >
                              <div className="flex items-center gap-2 px-2.5 py-2">
                                <Avatar
                                  src={spAuthor.avatar}
                                  name={spAuthor.name}
                                  size="xs"
                                  shape="rounded-square"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold leading-tight">
                                    {spAuthor.name}
                                  </p>
                                  <p className="truncate text-[10px] opacity-75">
                                    {spAuthor.handle}
                                  </p>
                                </div>
                                {liveOriginal.isTrendingBuzz && (
                                  <Badge variant="pink">Buzz</Badge>
                                )}
                              </div>

                              {hasVideo ? (
                                <div className="relative bg-black">
                                  <video
                                    src={liveOriginal.videoUrl || liveOriginal.mediaUri}
                                    poster={
                                      liveOriginal.mediaUri && liveOriginal.videoUrl
                                        ? liveOriginal.mediaUri
                                        : undefined
                                    }
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="max-h-48 w-full object-cover"
                                  />
                                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">
                                    <Play className="h-2.5 w-2.5" fill="currentColor" />
                                    Video
                                  </span>
                                </div>
                              ) : previewImage ? (
                                <img
                                  src={previewImage}
                                  alt={liveOriginal.caption || `Post by ${spAuthor.name}`}
                                  loading="lazy"
                                  className="max-h-48 w-full object-cover"
                                />
                              ) : null}

                              <div className="space-y-1 px-2.5 py-2">
                                {liveOriginal.caption && (
                                  <p className="line-clamp-3 text-xs leading-relaxed opacity-95">
                                    {liveOriginal.caption}
                                  </p>
                                )}
                                <p className="text-[10px] font-semibold opacity-75">
                                  Tap to view post
                                </p>
                              </div>
                            </button>

                            {m.text && (
                              <p className="whitespace-pre-wrap break-words">{m.text}</p>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <>
                        {m.mediaUri &&
                          (m.isVideo ? (
                            <video
                              src={m.mediaUri}
                              controls
                              playsInline
                              className="mb-1.5 max-h-56 w-full rounded-xl object-cover"
                            />
                          ) : (
                            <img
                              src={m.mediaUri}
                              alt={m.text || 'Shared photo'}
                              className="mb-1.5 max-h-56 w-full rounded-xl object-cover"
                            />
                          ))}
                        {m.sticker ? (
                          m.sticker.type === 'animated-emote' ? (
                            <div className="flex flex-col items-center py-0.5">
                              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-[#F3EEFF] p-1.5">
                                <AnimatedMascotEmote sticker={m.sticker} className="h-full w-full" />
                              </div>
                            </div>
                          ) : m.sticker.type === 'mascot' ? (
                            <div className="flex flex-col items-center py-0.5">
                              <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#F3EEFF] p-1.5">
                                <MascotStickerSprite sticker={m.sticker} className="h-full w-full" />
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center py-1">
                              <span className="text-4xl leading-none">{m.sticker.emoji}</span>
                              <span className="mt-1 text-[11px] font-semibold opacity-85">
                                {m.sticker.label}
                              </span>
                            </div>
                          )
                        ) : m.location ? (
                          <div className="flex items-center gap-1.5 font-medium">
                            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{m.location}</span>
                          </div>
                        ) : m.isBuzz ? (
                          <div className="flex items-center gap-1.5 font-bold">
                            <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{m.text}</span>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        )}
                      </>
                    )}
                    <p className="mt-1 text-right text-[10px] opacity-70">{m.time}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Hidden File Input for Gallery */}
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={(e) => handleMediaFileSelected(e, 'Photo')}
          className="hidden"
          aria-label="Select photo or video from gallery"
        />

        {/* Live Camera Capture Modal */}
        <CameraCaptureModal
          open={cameraModalOpen}
          onClose={() => setCameraModalOpen(false)}
          onSendPhoto={handleSendCapturedPhoto}
        />

        {/* Bottom Composer Wrapper (Attachment Panels sit above the input bar) */}
        <div className="border-t border-hubble-purpleBorder/80 bg-white/90 dark:border-cosmic-border dark:bg-cosmic-surface/90">
          {/* Inline Emoji Picker */}
          {activeSubPicker === 'emoji' && (
            <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-hubble-purpleBorder/60 px-3 py-2.5 dark:border-cosmic-border">
              <div className="flex flex-wrap items-center gap-1">
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleInsertEmoji(emoji)}
                    className="focus-ring flex h-8 w-8 items-center justify-center rounded-lg text-lg transition-transform hover:scale-110 hover:bg-hubble-purpleBg dark:hover:bg-cosmic-elevated"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label="Close emoji picker"
                onClick={() => setActiveSubPicker(null)}
                className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-hubble-textMuted hover:bg-hubble-purpleBg dark:text-cosmic-muted dark:hover:bg-cosmic-elevated"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Sticker Picker Panel (Mascot stickers + Emotes) */}
          {activeSubPicker === 'sticker' && (
            <StickerPickerPanel
              onSelectSticker={handleSendSticker}
              onClose={handleCloseSubPicker}
            />
          )}

          {/* Expanded Plus (+) Attachment Panel */}
          {attachMenuOpen && (
            <div
              role="region"
              aria-label="Attachment options"
              className="grid grid-cols-4 gap-2 border-b border-hubble-purpleBorder/60 px-3 py-3.5 dark:border-cosmic-border"
            >
              <button
                type="button"
                onClick={() => {
                  if (guardGuestWrite()) return;
                  photoInputRef.current?.click();
                }}
                className="focus-ring flex flex-col items-center gap-1.5 rounded-xl py-1 transition-transform hover:scale-105"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#8B5CF6] text-white shadow-sm">
                  <ImageIcon className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-semibold text-hubble-textPrimary dark:text-white">
                  Photo
                </span>
              </button>

              <button
                type="button"
                onClick={handleOpenCamera}
                className="focus-ring flex flex-col items-center gap-1.5 rounded-xl py-1 transition-transform hover:scale-105"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EC4899] text-white shadow-sm">
                  <Camera className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-semibold text-hubble-textPrimary dark:text-white">
                  Camera
                </span>
              </button>

              <button
                type="button"
                onClick={handleShareLocation}
                className="focus-ring flex flex-col items-center gap-1.5 rounded-xl py-1 transition-transform hover:scale-105"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#10B981] text-white shadow-sm">
                  <MapPin className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-semibold text-hubble-textPrimary dark:text-white">
                  Location
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (guardGuestWrite()) return;
                  setAttachMenuOpen(false);
                  setActiveSubPicker((prev) => (prev === 'sticker' ? null : 'sticker'));
                }}
                className="focus-ring flex flex-col items-center gap-1.5 rounded-xl py-1 transition-transform hover:scale-105"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-sm">
                  <Sticker className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-semibold text-hubble-textPrimary dark:text-white">
                  Sticker
                </span>
              </button>
            </div>
          )}

          {/* Default Message Input Bar */}
          <form onSubmit={handleSendChat} className="flex items-center gap-2 p-3">
            {/* Circular (+) / (X) Toggle Button */}
            <button
              type="button"
              onClick={() => {
                setActiveSubPicker(null);
                setAttachMenuOpen((prev) => !prev);
              }}
              aria-label={attachMenuOpen ? 'Close attachment options' : 'Open attachment options'}
              aria-expanded={attachMenuOpen}
              className={`focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
                attachMenuOpen
                  ? 'border-hubble-primary bg-hubble-purpleSoft text-hubble-primary dark:border-cosmic-accent dark:bg-cosmic-elevated dark:text-cosmic-accent'
                  : 'border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
              }`}
            >
              {attachMenuOpen ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            </button>

            {/* Long Rounded Message Input with Inline Right Icons */}
            <div className="flex min-w-0 flex-1 items-center gap-1 rounded-full border border-hubble-purpleBorder bg-white px-3.5 py-1.5 focus-within:border-hubble-primary dark:border-cosmic-border dark:bg-cosmic-elevated dark:focus-within:border-cosmic-accent">
              <input
                ref={messageInputRef}
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={isRecordingVoice ? 'Recording voice note...' : 'Message...'}
                aria-label="Message"
                className="min-w-0 flex-1 bg-transparent py-1 text-sm text-hubble-textPrimary placeholder:text-hubble-textMuted focus:outline-none dark:text-white dark:placeholder:text-cosmic-muted"
              />

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Emoji"
                  onClick={() => {
                    setAttachMenuOpen(false);
                    setActiveSubPicker((prev) => (prev === 'emoji' ? null : 'emoji'));
                  }}
                  className={`focus-ring flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                    activeSubPicker === 'emoji'
                      ? 'bg-hubble-purpleSoft text-hubble-primary dark:bg-cosmic-surface dark:text-cosmic-accent'
                      : 'text-hubble-textMuted hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-surface dark:hover:text-white'
                  }`}
                >
                  <Smile className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  aria-label="Camera"
                  onClick={handleOpenCamera}
                  className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-surface dark:hover:text-white"
                >
                  <Camera className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  aria-label="Gallery"
                  onClick={() => {
                    if (guardGuestWrite()) return;
                    photoInputRef.current?.click();
                  }}
                  className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-surface dark:hover:text-white"
                >
                  <ImageIcon className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  aria-label={isRecordingVoice ? 'Stop and send voice message' : 'Voice message'}
                  onClick={handleToggleVoice}
                  className={`focus-ring flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                    isRecordingVoice
                      ? 'bg-red-500 text-white'
                      : 'text-hubble-textMuted hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-surface dark:hover:text-white'
                  }`}
                >
                  {isRecordingVoice ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Circular Purple Send Button with White Arrow */}
            <button
              type="submit"
              disabled={sending}
              aria-label="Send message"
              className="focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-hubble-gradient text-white shadow-hubble-sm transition-transform hover:brightness-105 active:scale-95 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Original Shared Post Detail Modal */}
        <AdaptiveModal
          open={Boolean(viewedSharedPost)}
          onClose={() => setViewedSharedPost(null)}
          title="Shared Post"
          maxWidthClass="md:max-w-lg"
        >
          {viewedSharedPost && (() => {
            const livePost =
              storePosts.find((p) => p.id === viewedSharedPost.id) || viewedSharedPost;
            const liveExistsInFeed = storePosts.some((p) => p.id === viewedSharedPost.id);
            const author = resolveLiveAuthor(livePost, currentUser, userDirectory);
            const isLiked = Boolean(likedPosts[livePost.id]);
            const isBuzzed = Boolean(buzzedPosts[livePost.id]);
            const isSaved = Boolean(savedPostIds[livePost.id]);
            return (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setViewedSharedPost(null);
                      navigate(
                        getUserProfilePath(
                          {
                            id: author.id || livePost.authorId,
                            name: author.name,
                            handle: author.handle,
                            isUserCreated: livePost.isUserCreated,
                          },
                          userDirectory,
                          currentUser
                        )
                      );
                    }}
                    className="focus-ring group flex min-w-0 items-center gap-2.5 rounded-xl text-left"
                  >
                    <Avatar
                      src={author.avatar}
                      name={author.name}
                      size="md"
                      shape="rounded-square"
                      ring
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                          {author.name}
                        </p>
                        {livePost.isTrendingBuzz && <Badge variant="pink">Trending Buzz</Badge>}
                      </div>
                      <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {author.handle}
                        {livePost.timeAgo ? ` · ${livePost.timeAgo}` : ''}
                      </p>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {liveExistsInFeed && (
                      <Button
                        size="sm"
                        variant={isSaved ? 'secondary' : 'primary'}
                        onClick={() => {
                          if (guardGuestWrite()) return;
                          postService.toggleSave(livePost.id);
                        }}
                      >
                        <Bookmark
                          className="mr-1 h-3.5 w-3.5"
                          fill={isSaved ? 'currentColor' : 'none'}
                        />
                        {isSaved ? 'Saved' : 'Save'}
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSharedMenuPost(livePost)}
                      aria-label="Post options"
                      className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-cosmic-accent"
                    >
                      <MoreVertical className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {livePost.caption && (
                  <p className="text-sm leading-relaxed text-hubble-textPrimary dark:text-white">
                    {livePost.caption}
                  </p>
                )}

                {Array.isArray(livePost.tags) && livePost.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {livePost.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs font-semibold text-hubble-primary dark:text-cosmic-accent"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {livePost.isVideo && (livePost.videoUrl || livePost.mediaUri) ? (
                  <video
                    src={livePost.videoUrl || livePost.mediaUri}
                    poster={
                      livePost.mediaUri && livePost.videoUrl ? livePost.mediaUri : undefined
                    }
                    controls
                    playsInline
                    className="max-h-96 w-full rounded-2xl bg-black object-contain"
                  />
                ) : livePost.mediaUri ? (
                  <img
                    src={livePost.mediaUri}
                    alt={livePost.caption || `Post by ${author.name}`}
                    className="max-h-96 w-full rounded-2xl object-cover"
                  />
                ) : null}

                {liveExistsInFeed && (
                  <div className="flex items-center gap-4 border-t border-hubble-purpleBorder/60 pt-3 text-xs font-semibold text-hubble-textMuted dark:border-cosmic-border dark:text-cosmic-muted">
                    <button
                      type="button"
                      onClick={() => {
                        if (guardGuestWrite()) return;
                        postService.toggleLike(livePost.id);
                      }}
                      className={`focus-ring inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors ${
                        isLiked ? 'text-hubble-accentPink' : 'hover:text-hubble-accentPink'
                      }`}
                    >
                      <Heart className="h-4 w-4" fill={isLiked ? 'currentColor' : 'none'} />
                      {formatCompactCount(livePost.likesCount || 0)}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (guardGuestWrite()) return;
                        postService.toggleBuzz(livePost.id);
                      }}
                      className={`focus-ring inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors ${
                        isBuzzed ? 'text-amber-500' : 'hover:text-amber-500'
                      }`}
                    >
                      <Zap className="h-4 w-4" fill={isBuzzed ? 'currentColor' : 'none'} />
                      {formatCompactCount(livePost.buzzesCount || 0)}
                    </button>
                    <span className="inline-flex items-center gap-1.5 px-2 py-1">
                      <MessageCircle className="h-4 w-4 text-hubble-primary dark:text-cosmic-accent" />
                      {getExactCommentCount(livePost)}
                    </span>
                  </div>
                )}
              </div>
            );
          })()}
        </AdaptiveModal>
        <PostOptionsMenuModal post={sharedMenuPost} onClose={() => setSharedMenuPost(null)} />
      </section>
    );
  }

  // Initial Chat Inbox Screen
  return (
    <div className="space-y-4">
      <section className="hubble-card overflow-hidden p-4 sm:p-5 space-y-4">
        {/* Top Centered HiHubble Logo */}
        <div className="flex justify-center pt-0.5">
          <BrandLogo />
        </div>

        {/* Chat Inbox Heading + New Group Button */}
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold text-hubble-textPrimary dark:text-white">
            Chat Inbox
          </h1>
          <Button
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => {
              if (guardGuestWrite()) return;
              setNewGroupOpen(true);
            }}
          >
            New Group
          </Button>
        </div>

        {/* Search Bar */}
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search chats, people or groups..."
          leftIcon={<Search className="h-4 w-4" />}
          aria-label="Search chats, people or groups"
        />

        {/* All / Direct / Groups Filter Tabs */}
        <div
          role="tablist"
          aria-label="Chat inbox filters"
          className="grid grid-cols-3 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/70 p-1 dark:border-cosmic-border dark:bg-cosmic-elevated/80"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilterTab(tab.id)}
                className={`focus-ring rounded-xl py-2 text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                    : 'text-hubble-textPrimary hover:text-hubble-primary dark:text-cosmic-accent dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Vertical Chat List */}
        {filteredChats.length === 0 ? (
          <div className="py-4">
            <EmptyState
              icon={<MessageCircle className="h-7 w-7" />}
              title={searchQuery.trim() ? 'No matching chats found.' : 'No conversations yet.'}
              description={
                searchQuery.trim()
                  ? 'Try searching for a different person or group name.'
                  : 'Start a direct message or create a new group to begin chatting.'
              }
              actionLabel={searchQuery.trim() ? 'Clear Search' : 'New Group'}
              onAction={() => {
                if (searchQuery.trim()) {
                  setSearchQuery('');
                } else if (!guardGuestWrite()) {
                  setNewGroupOpen(true);
                }
              }}
            />
          </div>
        ) : (
          <ul className="divide-y divide-hubble-purpleBorder/60 dark:divide-cosmic-border">
            {filteredChats.map((chat) => {
              const online = isChatOnline(chat);
              return (
                <li key={chat.id}>
                  <button
                    type="button"
                    onClick={() => handleOpenChat(chat)}
                    className="focus-ring flex w-full items-center gap-3 rounded-2xl px-2.5 py-3 text-left transition-colors hover:bg-hubble-purpleBg/65 dark:hover:bg-cosmic-elevated/70"
                  >
                    {/* Avatar + Online Indicator */}
                    <div className="relative shrink-0">
                      <Avatar
                        src={chat.avatar}
                        name={chat.name}
                        size="md"
                        shape="rounded-square"
                        ring={chat.unreadCount > 0}
                      />
                      <span
                        aria-label={online ? 'Online' : 'Offline'}
                        className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white dark:ring-cosmic-surface ${
                          online ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-cosmic-border'
                        }`}
                      />
                    </div>

                    {/* Name + Latest Message Preview */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                            {chat.name}
                          </span>
                          {chat.isGroup && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-hubble-purpleSoft px-1.5 py-0.5 text-[10px] font-bold text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
                              <Users className="h-2.5 w-2.5" aria-hidden="true" />
                              Group
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 text-[11px] font-medium text-hubble-textMuted dark:text-cosmic-muted">
                          {chat.time}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-xs ${
                            chat.unreadCount > 0
                              ? 'font-semibold text-hubble-textPrimary dark:text-white'
                              : 'text-hubble-textMuted dark:text-cosmic-muted'
                          }`}
                        >
                          {chat.lastMessage || 'Start chatting...'}
                        </p>
                        {chat.unreadCount > 0 && (
                          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-hubble-gradient px-1.5 text-[10px] font-bold text-white shadow-hubble-sm">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* New Group Modal */}
      <AdaptiveModal
        open={newGroupOpen}
        onClose={() => setNewGroupOpen(false)}
        title="New Group"
        subtitle="Create a group chat with your HiHubble connections"
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="new-group-name"
              className="text-xs font-bold text-hubble-textPrimary dark:text-white"
            >
              Group Name
            </label>
            <Input
              id="new-group-name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="e.g. Weekend Creators"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-hubble-textPrimary dark:text-white">
              Add Members
            </p>
            <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {availableDirectoryUsers.map((user) => {
                const isSelected = Boolean(selectedMembers[user.name]);
                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() => handleToggleGroupMember(user.name)}
                      className={`focus-ring flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                        isSelected
                          ? 'border-hubble-primary bg-hubble-purpleSoft/70 dark:border-cosmic-accent dark:bg-cosmic-elevated'
                          : 'border-hubble-purpleBorder/70 bg-white hover:bg-hubble-purpleBg/40 dark:border-cosmic-border dark:bg-cosmic-surfaceAlt'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          src={user.avatar}
                          name={user.name}
                          size="xs"
                          shape="rounded-square"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
                            {user.name}
                          </p>
                          <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                            {user.handle}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-transparent bg-hubble-gradient text-white'
                            : 'border-hubble-purpleBorder dark:border-cosmic-border'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setNewGroupOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={creatingGroup}>
              Create Group
            </Button>
          </div>
        </form>
      </AdaptiveModal>
    </div>
  );
}
