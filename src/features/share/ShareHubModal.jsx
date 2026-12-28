import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Link2,
  MoreHorizontal,
  PlusCircle,
  Send,
  X,
} from 'lucide-react';
import { chatService, hubclipService, postService, storyService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { Avatar } from '@/components/ui';
import { resolveLiveAuthor } from '@/utils/authorProfile';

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

export function ShareHubModal({ post, onClose }) {
  const showToast = useToastStore((s) => s.showToast);

  const rawChats = useAppStore((s) => s.chats);
  const chats = rawChats || EMPTY_ARRAY;
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const rawSavedPostIds = useAppStore((s) => s.savedPostIds);
  const rawSavedClipIds = useAppStore((s) => s.savedClipIds);
  const savedPostIds = rawSavedPostIds || EMPTY_OBJECT;
  const savedClipIds = rawSavedClipIds || EMPTY_OBJECT;

  const [sentChatIds, setSentChatIds] = useState({});
  const [selectedChatIds, setSelectedChatIds] = useState({});
  const [messageText, setMessageText] = useState('');
  const [sendingBatch, setSendingBatch] = useState(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const sendingChatIdsRef = useRef(new Set());
  const dragStartYRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setSentChatIds({});
    setSelectedChatIds({});
    setMessageText('');
    setSendingBatch(false);
    sendingChatIdsRef.current.clear();
    setDragOffsetY(0);
    setIsDragging(false);
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [post?.id]);

  if (!post) return null;

  const userDirectory = useAppStore.getState().userDirectory || {};
  const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
  const postAuthorName = liveAuthor.name;

  const isSaved = post.isHubClip
    ? Boolean(savedClipIds[post.id])
    : Boolean(savedPostIds[post.id]);
  const shareUrl = `${window.location.origin}/?post=${post.id}`;
  const shareText = `${postAuthorName}: ${post.caption || 'Check out this Hub on HiHubble!'}`;

  const guardGuestWrite = () => {
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to share or save Hubs.');
      return true;
    }
    return false;
  };

  const buildSharedMessage = (chatId, personalNote = '') => {
    const cleanNote = typeof personalNote === 'string' ? personalNote.trim() : '';
    return {
      id: `msg_share_${post.id}_${chatId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      senderId: currentUser?.id || '',
      senderName: currentUser?.name || 'You',
      senderAvatar: currentUser?.avatarUrl || '',
      text: cleanNote,
      sharedPost: {
        id: post.id,
        authorId: liveAuthor.id || post.authorId || '',
        authorName: liveAuthor.name,
        authorHandle: liveAuthor.handle,
        authorAvatar: liveAuthor.avatar,
        caption: post.caption || '',
        mediaUri: post.mediaUri || '',
        videoUrl: post.videoUrl || '',
        isVideo: Boolean(post.isVideo),
        timeAgo: post.timeAgo || '',
        isTrendingBuzz: Boolean(post.isTrendingBuzz),
        tags: Array.isArray(post.tags) ? post.tags : [],
      },
      time: formatCurrentTime(),
      read: true,
    };
  };

  const toggleSelectChat = (chatId) => {
    if (sentChatIds[chatId]) return;
    setSelectedChatIds((prev) => {
      const next = { ...prev };
      if (next[chatId]) {
        delete next[chatId];
      } else {
        next[chatId] = true;
      }
      return next;
    });
  };

  const handleSendToFriend = async (chat) => {
    if (guardGuestWrite()) return;
    if (sendingBatch || sentChatIds[chat.id] || sendingChatIdsRef.current.has(chat.id)) return;

    setSendingBatch(true);
    sendingChatIdsRef.current.add(chat.id);
    const msg = buildSharedMessage(chat.id, messageText);

    const shareEventId = `share_dm_${post.id}_${chat.id}_${Date.now()}`;
    try {
      await chatService.sendMessage(chat.id, msg);
      if (post.isHubClip) {
        await hubclipService.shareClip(post.id, shareEventId);
      } else {
        await postService.sharePost(post.id, shareEventId);
      }
      setSentChatIds((prev) => ({ ...prev, [chat.id]: true }));
      onCloseRef.current?.();
    } catch {
      showToast('Could not send to friend', 'error');
    } finally {
      sendingChatIdsRef.current.delete(chat.id);
      setSendingBatch(false);
    }
  };

  const selectedChats = chats.filter(
    (c) => Boolean(selectedChatIds[c.id]) && !sentChatIds[c.id]
  );

  const handleSendToSelected = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (guardGuestWrite()) return;
    if (sendingBatch || selectedChats.length === 0) return;

    setSendingBatch(true);
    const noteToSend = messageText;
    let sentCount = 0;

    try {
      for (const chat of selectedChats) {
        if (sentChatIds[chat.id] || sendingChatIdsRef.current.has(chat.id)) continue;
        sendingChatIdsRef.current.add(chat.id);
        try {
          const msg = buildSharedMessage(chat.id, noteToSend);
          await chatService.sendMessage(chat.id, msg);
          sentCount += 1;
          setSentChatIds((prev) => ({ ...prev, [chat.id]: true }));
        } finally {
          sendingChatIdsRef.current.delete(chat.id);
        }
      }

      if (sentCount > 0) {
        const shareEventId = `share_batch_${post.id}_${Date.now()}`;
        if (post.isHubClip) {
          await hubclipService.shareClip(post.id, shareEventId);
        } else {
          await postService.sharePost(post.id, shareEventId);
        }
        setSelectedChatIds({});
        setMessageText('');
        onCloseRef.current?.();
      }
    } catch {
      showToast('Could not send to selected recipients', 'error');
    } finally {
      setSendingBatch(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      const shareEventId = `share_copy_${post.id}_${Date.now()}`;
      if (post.isHubClip) {
        await hubclipService.shareClip(post.id, shareEventId);
      } else {
        await postService.sharePost(post.id, shareEventId);
      }
      showToast('Link copied to clipboard', 'success');
    } catch {
      showToast('Could not copy link', 'error');
    }
  };

  const handleShareExternal = async (platform) => {
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(shareText);

    try {
      if (platform === 'whatsapp') {
        window.open(
          `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
          '_blank',
          'noopener,noreferrer'
        );
      } else if (platform === 'instagram') {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareUrl);
        }
        window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
        showToast('Link copied for Instagram', 'info');
      } else if (platform === 'facebook') {
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
          '_blank',
          'noopener,noreferrer'
        );
      } else if (platform === 'telegram') {
        window.open(
          `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
          '_blank',
          'noopener,noreferrer'
        );
      } else if (platform === 'more') {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          await navigator.share({
            title: `${postAuthorName} on HiHubble`,
            text: post.caption || 'Check out this Hub on HiHubble!',
            url: shareUrl,
          });
        } else {
          await handleCopyLink();
          return;
        }
      }
      const shareEventId = `share_ext_${platform}_${post.id}_${Date.now()}`;
      if (post.isHubClip) {
        await hubclipService.shareClip(post.id, shareEventId);
      } else {
        await postService.sharePost(post.id, shareEventId);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast('Could not share right now', 'error');
      }
    }
  };

  const handleAddToStory = async () => {
    if (guardGuestWrite()) return;
    const now = Date.now();
    const storyMedia = post.mediaUri || currentUser?.avatarUrl || '';
    try {
      await storyService.addStory({
        id: `story_share_${now}`,
        authorId: currentUser?.id,
        authorName: currentUser?.name || 'You',
        authorAvatar: currentUser?.avatarUrl || '',
        mediaUri: storyMedia,
        isVideo: Boolean(post.isVideo && post.videoUrl),
        caption: post.caption
          ? `Shared from ${postAuthorName}: ${post.caption}`
          : `Shared ${postAuthorName}'s Hub`,
        timeAgo: 'Just now',
        createdAt: now,
        expiresAt: now + 24 * 60 * 60 * 1000,
        music: post.music || null,
        location: post.location || null,
      });
      const shareEventId = `share_story_${post.id}_${now}`;
      if (post.isHubClip) {
        await hubclipService.shareClip(post.id, shareEventId);
      } else {
        await postService.sharePost(post.id, shareEventId);
      }
      showToast('Added to Your Story!', 'success');
      onClose();
    } catch {
      showToast('Could not add to Story', 'error');
    }
  };

  const handleToggleSave = async () => {
    if (guardGuestWrite()) return;
    try {
      if (post.isHubClip) {
        await hubclipService.toggleSave(post.id);
      } else {
        await postService.toggleBookmark(post.id);
      }
    } catch {
      showToast('Could not update bookmark', 'error');
    }
  };

  // Swipe-down to dismiss handlers on the drag handle / header
  const handleDragStart = (clientY) => {
    dragStartYRef.current = clientY;
    setIsDragging(true);
  };

  const handleDragMove = (clientY) => {
    if (dragStartYRef.current === null) return;
    const delta = Math.max(0, clientY - dragStartYRef.current);
    setDragOffsetY(delta);
  };

  const handleDragEnd = () => {
    if (dragOffsetY > 90) {
      onClose();
    } else {
      setDragOffsetY(0);
    }
    dragStartYRef.current = null;
    setIsDragging(false);
  };

  const appOptions = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      bg: '#25D366',
      onClick: () => handleShareExternal('whatsapp'),
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.77 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.66-.61-2.92-1.26-4.82-4.2-4.96-4.39-.14-.2-1.18-1.57-1.18-3s.75-2.13 1.02-2.42c.27-.29.58-.36.78-.36h.56c.18 0 .42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.35 1.46.29.15.46.12.63-.07.17-.2.73-.85.93-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.14.49.22.56.34.07.12.07.7-.17 1.38z" />
        </svg>
      ),
    },
    {
      id: 'copy-link',
      label: 'Copy Link',
      bg: 'linear-gradient(135deg, #8B5CF6 0%, #6535EA 100%)',
      onClick: handleCopyLink,
      icon: <Link2 className="h-5 w-5 text-white" strokeWidth={2} />,
    },
    {
      id: 'instagram',
      label: 'Instagram',
      bg: 'linear-gradient(135deg, #F58529 0%, #DD2A7B 55%, #8134AF 100%)',
      onClick: () => handleShareExternal('instagram'),
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5 stroke-white fill-none" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="white" stroke="none" />
        </svg>
      ),
    },
    {
      id: 'facebook',
      label: 'Facebook',
      bg: '#1877F2',
      onClick: () => handleShareExternal('facebook'),
      icon: (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden="true">
          <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.87.24-1.46 1.49-1.46h1.6V4.45c-.28-.04-1.23-.12-2.34-.12-2.31 0-3.9 1.41-3.9 4v2.17H7.75v3h2.6V21h3.15z" />
        </svg>
      ),
    },
    {
      id: 'telegram',
      label: 'Telegram',
      bg: '#229ED9',
      onClick: () => handleShareExternal('telegram'),
      icon: <Send className="h-5 w-5 text-white" strokeWidth={2} />,
    },
    {
      id: 'more',
      label: 'More',
      bg: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
      onClick: () => handleShareExternal('more'),
      icon: <MoreHorizontal className="h-5 w-5 text-white" strokeWidth={2} />,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share Hub"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-cosmic-bg/70 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: dragOffsetY > 0 ? `translateY(${dragOffsetY}px)` : undefined,
          transition: isDragging ? 'none' : 'transform 0.2s ease-out',
        }}
        className="animate-sheet-slide-up flex max-h-[86vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-hubble-purpleBorder bg-white shadow-2xl dark:border-cosmic-border dark:bg-cosmic-surface sm:rounded-3xl"
      >
        {/* Draggable Handle + Header */}
        <div
          onTouchStart={(e) => handleDragStart(e.touches[0].clientY)}
          onTouchMove={(e) => handleDragMove(e.touches[0].clientY)}
          onTouchEnd={handleDragEnd}
          onMouseDown={(e) => handleDragStart(e.clientY)}
          onMouseMove={(e) => {
            if (isDragging) handleDragMove(e.clientY);
          }}
          onMouseUp={handleDragEnd}
          onMouseLeave={() => {
            if (isDragging) handleDragEnd();
          }}
          className="cursor-grab select-none border-b border-hubble-purpleBorder/70 px-5 pb-3.5 pt-2.5 active:cursor-grabbing dark:border-cosmic-border"
        >
          <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-hubble-purpleBorder dark:bg-cosmic-border" />
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-hubble-textPrimary dark:text-white">
              Share Hub
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Share Hub"
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-hubble-purpleBg text-hubble-textPrimary transition-colors hover:bg-hubble-purpleSoft dark:bg-cosmic-elevated dark:text-cosmic-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="space-y-5 overflow-y-auto px-5 py-4">
          {/* SEND TO FRIENDS Section (Real DM Users & Group Chats) */}
          <section aria-label="Send to friends">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-hubble-textMuted dark:text-cosmic-muted">
                SEND TO FRIENDS
              </p>
              {selectedChats.length > 0 && (
                <span className="rounded-full bg-hubble-purpleSoft px-2 py-0.5 text-[11px] font-bold text-hubble-primary dark:bg-cosmic-elevated dark:text-cosmic-accent">
                  {selectedChats.length} selected
                </span>
              )}
            </div>
            {chats.length === 0 ? (
              <p className="rounded-2xl bg-hubble-purpleBg/60 px-3 py-4 text-center text-xs text-hubble-textMuted dark:bg-cosmic-elevated dark:text-cosmic-muted">
                No conversations available yet.
              </p>
            ) : (
              <ul className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {chats.map((chat) => {
                  const online = isChatOnline(chat);
                  const isSent = Boolean(sentChatIds[chat.id]);
                  const isSelected = Boolean(selectedChatIds[chat.id]) && !isSent;
                  return (
                    <li
                      key={chat.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl px-2 py-1.5 transition-colors ${
                        isSelected
                          ? 'bg-hubble-purpleBg/85 ring-1 ring-hubble-primary/40 dark:bg-cosmic-elevated dark:ring-cosmic-accent/40'
                          : 'hover:bg-hubble-purpleBg/45 dark:hover:bg-cosmic-elevated/50'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={isSent}
                        onClick={() => toggleSelectChat(chat.id)}
                        className="focus-ring flex min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left disabled:cursor-default"
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSent || isSelected
                              ? 'border-hubble-primary bg-hubble-primary text-white dark:border-cosmic-accent dark:bg-cosmic-accent'
                              : 'border-hubble-purpleBorder bg-white dark:border-cosmic-border dark:bg-cosmic-surface'
                          }`}
                        >
                          {(isSent || isSelected) && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        <div className="relative shrink-0">
                          <Avatar
                            src={chat.avatar}
                            name={chat.name}
                            size="sm"
                            shape="rounded-square"
                            ring={online}
                          />
                          {online && (
                            <span
                              aria-label="Online"
                              className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-cosmic-surface"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                            {chat.name}
                          </p>
                          <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                            {chat.status || (chat.isGroup ? 'Group chat' : 'Offline')}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={isSent || sendingBatch}
                        onClick={() => handleSendToFriend(chat)}
                        className={`focus-ring inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                          isSent
                            ? 'border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-primary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent'
                            : 'bg-hubble-gradient text-white shadow-hubble-sm hover:brightness-105'
                        }`}
                      >
                        {isSent ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Sent
                          </>
                        ) : (
                          'Send'
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Optional Personal Message Input + Multi-Recipient Send */}
            {chats.length > 0 && (
              <form
                onSubmit={handleSendToSelected}
                className="mt-3 flex items-center gap-2 rounded-2xl border border-hubble-purpleBorder bg-hubble-inputBg px-3 py-2 focus-within:border-hubble-primary focus-within:ring-2 focus-within:ring-hubble-primary/20 dark:border-cosmic-border dark:bg-cosmic-elevated"
              >
                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Write a message..."
                  aria-label="Write a message"
                  className="min-w-0 flex-1 bg-transparent text-sm text-hubble-textPrimary placeholder:text-hubble-textMuted focus:outline-none dark:text-white dark:placeholder:text-cosmic-muted"
                />
                {selectedChats.length > 0 && (
                  <button
                    type="submit"
                    disabled={sendingBatch}
                    className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-full bg-hubble-gradient px-3.5 py-1.5 text-xs font-bold text-white shadow-hubble-sm transition-all hover:brightness-105 active:scale-95 disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {selectedChats.length === 1 ? 'Send' : `Send (${selectedChats.length})`}
                  </button>
                )}
              </form>
            )}
          </section>

          {/* Share to Apps (Horizontal Row) */}
          <section
            aria-label="Share to apps"
            className="border-t border-hubble-purpleBorder/60 pt-4 dark:border-cosmic-border"
          >
            <div className="flex items-start justify-between gap-3 overflow-x-auto pb-1 scrollbar-none">
              {appOptions.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={app.onClick}
                  className="focus-ring flex w-14 shrink-0 flex-col items-center gap-1.5 rounded-xl py-1 transition-transform hover:scale-105 active:scale-95"
                >
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-full shadow-sm"
                    style={{ background: app.bg }}
                  >
                    {app.icon}
                  </span>
                  <span className="truncate text-[11px] font-semibold text-hubble-textPrimary dark:text-white">
                    {app.label}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Bottom Actions: Copy Link | Add to Story | Save Post */}
          <section
            aria-label="Quick share actions"
            className="grid grid-cols-3 gap-2 border-t border-hubble-purpleBorder/60 pt-4 dark:border-cosmic-border"
          >
            <button
              type="button"
              onClick={handleCopyLink}
              className="focus-ring flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/60 px-2 py-3 text-xs font-bold text-hubble-textPrimary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
            >
              <Copy className="h-4 w-4 text-hubble-primary dark:text-cosmic-accent" />
              <span>Copy Link</span>
            </button>

            <button
              type="button"
              onClick={handleAddToStory}
              className="focus-ring flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/60 px-2 py-3 text-xs font-bold text-hubble-textPrimary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
            >
              <PlusCircle className="h-4 w-4 text-hubble-primary dark:text-cosmic-accent" />
              <span>Add to Story</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSave}
              className="focus-ring flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/60 px-2 py-3 text-xs font-bold text-hubble-textPrimary transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
            >
              <Bookmark
                className={
                  isSaved
                    ? 'h-4 w-4 fill-hubble-primary text-hubble-primary dark:fill-cosmic-accent dark:text-cosmic-accent'
                    : 'h-4 w-4 text-hubble-primary dark:text-cosmic-accent'
                }
              />
              <span>{isSaved ? 'Saved' : 'Save Hubb'}</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
