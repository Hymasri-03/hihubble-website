import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Image as ImageIcon,
  MessageCircle,
  Send,
  Smile,
  Sticker,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AdaptiveModal, Avatar, Badge, Button, EmptyState } from '@/components/ui';
import { bubbleService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { createLocalMediaUrl } from '@/utils/format';
import { getUserProfilePath } from '@/utils/profileNav';
import { resolveLiveAuthor } from '@/utils/authorProfile';
import { goBack } from '@/utils/navigation';
import {
  AnimatedMascotEmote,
  MascotStickerSprite,
  StickerPickerPanel,
} from '@/features/chats/StickerPickerPanel';

const QUICK_EMOJIS = ['😀', '😂', '❤️', '🔥', '✨', '🎉', '🙌', '💜', '😍', '🚀', '🎵', '👏'];
const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

function formatCurrentTime() {
  return new Date()
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    .toLowerCase();
}

export function BubblesGroupChatView({ groupChatId }) {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const rawBubbleGroupChats = useAppStore((s) => s.bubbleGroupChats);
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const bubbleGroupChats = rawBubbleGroupChats || EMPTY_ARRAY;

  const group = useMemo(
    () => bubbleGroupChats.find((g) => g.id === groupChatId) || null,
    [bubbleGroupChats, groupChatId]
  );

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [activePicker, setActivePicker] = useState(null); // 'emoji' | 'sticker' | null
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [addMemberSearch, setAddMemberSearch] = useState('');

  const messagesRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (group && group.unreadCount > 0) {
      bubbleService.markGroupRead(group.id);
    }
  }, [group?.id, group?.unreadCount]);

  useEffect(() => {
    const el = messagesRef.current;
    if (group && el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [group?.id, group?.messages?.length]);

  const guardGuest = () => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to participate in Bubble group chats.');
      return true;
    }
    return false;
  };

  if (!group) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/bubbles?tab=group-chats', { replace: true })}
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-hubble-purpleBorder bg-white px-3.5 py-2 text-xs font-bold text-hubble-textPrimary shadow-2xs hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Group chats
        </button>
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title="Group chat not found"
          description="This Bubbles group conversation may have been removed."
          actionLabel="Back to Group chats"
          onAction={() => navigate('/bubbles?tab=group-chats', { replace: true })}
        />
      </div>
    );
  }

  const members = Array.isArray(group.members) ? group.members : EMPTY_ARRAY;
  const messages = Array.isArray(group.messages) ? group.messages : EMPTY_ARRAY;

  const isCreator = Boolean(
    (group.creatorId &&
      currentUser?.id &&
      group.creatorId.toLowerCase() === currentUser.id.toLowerCase()) ||
      (group.creatorName &&
        currentUser?.name &&
        group.creatorName.toLowerCase() === currentUser.name.toLowerCase())
  );

  const memberKeys = new Set(
    members.flatMap((m) => [
      (m.id || '').toLowerCase(),
      (m.name || '').toLowerCase(),
    ]).filter(Boolean)
  );

  const candidateUsers = Object.values(userDirectory).filter((u) => {
    if (!u?.name) return false;
    const idLower = (u.id || '').toLowerCase();
    const nameLower = u.name.toLowerCase();
    if (memberKeys.has(idLower) || memberKeys.has(nameLower)) return false;
    const q = addMemberSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      nameLower.includes(q) || (u.handle || '').toLowerCase().includes(q)
    );
  });

  const dispatchMessage = async (payload) => {
    if (guardGuest() || sending) return;
    setSending(true);
    try {
      await bubbleService.sendGroupMessage(group.id, {
        id: `bgmsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sender: 'user',
        senderId: currentUser?.id || '',
        senderName: currentUser?.name || 'You',
        senderHandle: currentUser?.handle || '@you',
        senderAvatar: currentUser?.avatarUrl || '',
        time: formatCurrentTime(),
        createdAt: Date.now(),
        ...payload,
      });
    } catch {
      showToast('Could not send message', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSendText = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    setActivePicker(null);
    await dispatchMessage({ text });
  };

  const handleSelectMedia = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (guardGuest()) return;
    const isVideo = file.type.startsWith('video/');
    const mediaUri = createLocalMediaUrl(file);
    await dispatchMessage({
      text: '',
      mediaUri,
      isVideo,
    });
  };

  const handleSelectSticker = async (sticker) => {
    setActivePicker(null);
    await dispatchMessage({
      text: '',
      sticker,
    });
  };

  const handleInsertEmoji = (emoji) => {
    setDraft((prev) => `${prev}${emoji}`);
    inputRef.current?.focus();
  };

  const handleAddMember = async (user) => {
    if (guardGuest()) return;
    await bubbleService.addGroupMember(group.id, {
      id: user.id,
      name: user.name,
      handle: user.handle,
      avatar: user.avatar || '',
    });
  };

  const handleRemoveMember = async (member) => {
    if (guardGuest() || !isCreator || member.role === 'creator') return;
    await bubbleService.removeGroupMember(group.id, member.id);
  };

  return (
    <section className="hubble-card flex min-h-[540px] flex-col overflow-hidden rounded-3xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-hubble-purpleBorder/80 px-4 py-3 dark:border-cosmic-border">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => goBack(navigate, '/bubbles?tab=group-chats')}
            aria-label="Back to Bubbles Group chats"
            className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <Avatar
            src={group.avatar}
            name={group.name}
            size="md"
            shape="rounded-square"
            ring
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="truncate font-display text-base font-bold text-hubble-brandDeep dark:text-white">
                {group.name}
              </h1>
              {group.communityName && <Badge variant="purple">{group.communityName}</Badge>}
            </div>
            <button
              type="button"
              onClick={() => setMembersModalOpen(true)}
              className="focus-ring inline-flex items-center gap-1 rounded text-xs font-semibold text-hubble-primary hover:underline dark:text-cosmic-accent"
            >
              <Users className="h-3 w-3" aria-hidden="true" />
              {members.length} {members.length === 1 ? 'member' : 'members'} · View all
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMembersModalOpen(true)}
          aria-label="View group members"
          className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg px-3 py-1.5 text-xs font-bold text-hubble-primary transition hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
        >
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          Members
        </button>
      </div>

      {/* Messages Thread */}
      <div
        ref={messagesRef}
        className="min-h-[280px] max-h-[440px] flex-1 space-y-3 overflow-y-auto px-4 py-4"
      >
        {messages.length === 0 ? (
          <div className="py-10">
            <EmptyState
              icon={<MessageCircle className="h-6 w-6" />}
              title="Start the Bubble group conversation"
              description={`Send a message, photo, or sticker to ${group.name}.`}
            />
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.sender === 'user';
            const liveSender = resolveLiveAuthor(
              {
                authorId: m.senderId,
                authorName: m.senderName,
                authorHandle: m.senderHandle,
                authorAvatar: m.senderAvatar,
                isCurrentUser: isMe,
              },
              currentUser,
              userDirectory
            );
            return (
              <div
                key={m.id}
                className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                {!isMe && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        getUserProfilePath(
                          { id: liveSender.id, name: liveSender.name, handle: liveSender.handle },
                          userDirectory,
                          currentUser
                        )
                      )
                    }
                    className="focus-ring shrink-0 rounded-lg"
                  >
                    <Avatar
                      src={liveSender.avatar}
                      name={liveSender.name}
                      size="xs"
                      shape="rounded-square"
                    />
                  </button>
                )}

                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm ${
                    isMe
                      ? 'rounded-br-md bg-hubble-gradient text-white shadow-hubble-sm'
                      : 'rounded-bl-md bg-hubble-purpleBg text-hubble-textPrimary dark:bg-cosmic-elevated dark:text-white'
                  }`}
                >
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          getUserProfilePath(
                            { id: liveSender.id, name: liveSender.name, handle: liveSender.handle },
                            userDirectory,
                            currentUser
                          )
                        )
                      }
                      className="focus-ring mb-0.5 block rounded text-[11px] font-bold text-hubble-primary hover:underline dark:text-cosmic-accent"
                    >
                      {liveSender.name}
                    </button>
                  )}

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
                  ) : m.text ? (
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  ) : null}

                  <p className="mt-1 text-right text-[10px] opacity-70">{m.time}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Hidden Media Picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleSelectMedia}
        className="hidden"
        aria-label="Attach photo or video"
      />

      {/* Emoji / Sticker Picker Drawer */}
      {activePicker === 'emoji' && (
        <div className="border-t border-hubble-purpleBorder/70 bg-hubble-purpleBg/50 px-4 py-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleInsertEmoji(emoji)}
                className="focus-ring flex h-8 w-8 items-center justify-center rounded-xl text-lg transition hover:bg-white dark:hover:bg-cosmic-surface"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {activePicker === 'sticker' && (
        <div className="border-t border-hubble-purpleBorder/70 bg-white px-3 py-2 dark:border-cosmic-border dark:bg-cosmic-surface">
          <StickerPickerPanel
            onSelectSticker={handleSelectSticker}
            onClose={() => setActivePicker(null)}
          />
        </div>
      )}

      {/* Composer Bar */}
      <div className="border-t border-hubble-purpleBorder/80 bg-[#FBF9FF] px-3 py-2.5 dark:border-cosmic-border dark:bg-cosmic-surface">
        <form onSubmit={handleSendText} className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1 rounded-full border border-hubble-purpleBorder bg-white px-3.5 py-1.5 focus-within:border-hubble-primary dark:border-cosmic-border dark:bg-cosmic-elevated dark:focus-within:border-cosmic-accent">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Message ${group.name}...`}
              aria-label="Message"
              className="min-w-0 flex-1 bg-transparent py-1 text-sm text-hubble-textPrimary placeholder:text-hubble-textMuted focus:outline-none dark:text-white dark:placeholder:text-cosmic-muted"
            />
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                aria-label="Emoji"
                onClick={() => setActivePicker((p) => (p === 'emoji' ? null : 'emoji'))}
                className={`focus-ring flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  activePicker === 'emoji'
                    ? 'bg-hubble-purpleSoft text-hubble-primary dark:bg-cosmic-surface dark:text-cosmic-accent'
                    : 'text-hubble-textMuted hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted'
                }`}
              >
                <Smile className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Stickers"
                onClick={() => setActivePicker((p) => (p === 'sticker' ? null : 'sticker'))}
                className={`focus-ring flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  activePicker === 'sticker'
                    ? 'bg-hubble-purpleSoft text-hubble-primary dark:bg-cosmic-surface dark:text-cosmic-accent'
                    : 'text-hubble-textMuted hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted'
                }`}
              >
                <Sticker className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Attach photo or video"
                onClick={() => {
                  if (guardGuest()) return;
                  fileInputRef.current?.click();
                }}
                className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-hubble-textMuted transition-colors hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted"
              >
                <ImageIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-hubble-gradient text-white shadow-hubble-sm transition hover:brightness-105 active:scale-95 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Group Members & Add/Remove Members Modal */}
      <AdaptiveModal
        open={membersModalOpen}
        onClose={() => {
          setMembersModalOpen(false);
          setAddMemberSearch('');
        }}
        title={`${group.name} Members (${members.length})`}
        subtitle="Manage and view all members in this Bubbles group chat"
        maxWidthClass="md:max-w-md"
      >
        <div className="space-y-4">
          {/* Current Members */}
          <ul className="max-h-60 divide-y divide-hubble-purpleBorder/50 overflow-y-auto pr-1 dark:divide-cosmic-border">
            {members.map((member) => {
              const live = resolveLiveAuthor(member, currentUser, userDirectory);
              const isMe = Boolean(
                currentUser?.name && live.name.toLowerCase() === currentUser.name.toLowerCase()
              );
              return (
                <li
                  key={member.id}
                  className="flex items-center justify-between gap-2.5 py-2 first:pt-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMembersModalOpen(false);
                      navigate(
                        getUserProfilePath(
                          {
                            id: live.id || member.id,
                            name: live.name,
                            handle: live.handle,
                            isUserCreated: isMe,
                          },
                          userDirectory,
                          currentUser
                        )
                      );
                    }}
                    className="focus-ring group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1 text-left hover:bg-hubble-purpleBg/60 dark:hover:bg-cosmic-elevated"
                  >
                    <Avatar
                      src={live.avatar}
                      name={live.name}
                      size="sm"
                      shape="rounded-square"
                      ring
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                          {live.name}
                        </p>
                        {member.role === 'creator' && <Badge variant="purple">Creator</Badge>}
                        {isMe && <Badge variant="pink">You</Badge>}
                      </div>
                      <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                        {live.handle}
                      </p>
                    </div>
                  </button>

                  {isCreator && member.role !== 'creator' && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(member)}
                      aria-label={`Remove ${live.name}`}
                      title={`Remove ${live.name}`}
                      className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 transition hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Add Members Section */}
          <div className="space-y-2 border-t border-hubble-purpleBorder/70 pt-3 dark:border-cosmic-border">
            <p className="flex items-center gap-1.5 text-xs font-bold text-hubble-brandDeep dark:text-white">
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Members
            </p>
            <div className="relative">
              <input
                type="text"
                value={addMemberSearch}
                onChange={(e) => setAddMemberSearch(e.target.value)}
                placeholder="Search users to add..."
                className="focus-ring w-full rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg px-3 py-2 text-xs text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
              />
              {addMemberSearch && (
                <button
                  type="button"
                  onClick={() => setAddMemberSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-hubble-textMuted"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {candidateUsers.length === 0 ? (
              <p className="py-2 text-center text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                No additional users available to add.
              </p>
            ) : (
              <ul className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {candidateUsers.map((user) => (
                  <li
                    key={user.id || user.name}
                    className="flex items-center justify-between gap-2 rounded-xl px-1.5 py-1 hover:bg-hubble-purpleBg/50 dark:hover:bg-cosmic-elevated/50"
                  >
                    <div className="flex min-w-0 items-center gap-2">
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
                        <p className="truncate text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                          {user.handle}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleAddMember(user)}
                    >
                      Add
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </AdaptiveModal>
    </section>
  );
}
