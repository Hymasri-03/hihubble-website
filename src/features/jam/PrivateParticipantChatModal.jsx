import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Send } from 'lucide-react';
import { chatService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Avatar, Badge } from '@/components/ui';

const EMPTY_ARRAY = Object.freeze([]);

function formatNowTime() {
  return new Date()
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    .toLowerCase();
}

export function PrivateParticipantChatModal({ participant, contextTitle, onClose }) {
  const showToast = useToastStore((s) => s.showToast);
  const chatsRaw = useAppStore((s) => s.chats);
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);

  const chats = chatsRaw || EMPTY_ARRAY;

  const [chatId, setChatId] = useState(null);
  const [input, setInput] = useState('');
  const listEndRef = useRef(null);

  const participantKey = participant ? `${participant.id || participant.name}` : '';

  useEffect(() => {
    if (!participant) {
      setChatId(null);
      return;
    }
    const id = chatService.ensureDirectChat(participant);
    setChatId(id);
    setInput('');
    if (id) {
      chatService.markRead(id);
    }
  }, [participantKey]);

  const activeChat = useMemo(
    () => (chatId ? chats.find((c) => c.id === chatId) || null : null),
    [chatId, chats]
  );

  const messages = activeChat?.messages || EMPTY_ARRAY;

  useEffect(() => {
    if (participant && messages.length > 0) {
      listEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [participant, messages.length]);

  if (!participant) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to send private messages.');
      return;
    }

    const targetChatId = chatId || chatService.ensureDirectChat(participant);
    if (!targetChatId) return;
    if (!chatId) setChatId(targetChatId);

    const msg = {
      id: `msg_priv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      senderName: currentUser?.name || 'You',
      text,
      time: formatNowTime(),
      read: true,
    };

    try {
      await chatService.sendMessage(targetChatId, msg);
      setInput('');
    } catch {
      showToast('Could not send message', 'error');
    }
  };

  return (
    <AdaptiveModal
      open={Boolean(participant)}
      onClose={onClose}
      staticMode
      zIndexClass="z-[70]"
      title={`Chat with ${participant.name}`}
      subtitle={contextTitle ? `Private chat · ${contextTitle}` : 'Private direct message'}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col space-y-3">
        {/* Participant Info Header */}
        <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/50 p-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar src={participant.avatar} name={participant.name} size="sm" ring />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                {participant.name}
              </p>
              <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                {participant.handle || '@hubber'}
              </p>
            </div>
          </div>
          <Badge variant="purple">
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3" />
              Private
            </span>
          </Badge>
        </div>

        {/* Messages Thread */}
        <div className="flex h-64 flex-col space-y-2 overflow-y-auto overscroll-contain rounded-2xl border border-hubble-purpleBorder/70 bg-hubble-inputBg p-3 dark:border-cosmic-border dark:bg-cosmic-bg/70">
          {messages.length === 0 ? (
            <div className="my-auto text-center">
              <p className="text-xs font-semibold text-hubble-textPrimary dark:text-white">
                Start a private chat with {participant.name}
              </p>
              <p className="mt-1 text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                Messages stay private and sync with your HiHubble DMs.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender === 'user' || msg.sender === 'me';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      isMine
                        ? 'bg-hubble-primary text-white'
                        : 'border border-hubble-purpleBorder/70 bg-white text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white'
                    }`}
                  >
                    <p>{msg.text}</p>
                  </div>
                  <span className="mt-0.5 px-1 text-[10px] text-hubble-textMuted dark:text-cosmic-muted">
                    {msg.time}
                  </span>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {/* Message Input */}
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${participant.name}...`}
            aria-label={`Private message to ${participant.name}`}
            className="focus-ring h-10 min-w-0 flex-1 rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg px-3 text-sm text-hubble-textPrimary placeholder:text-hubble-placeholder dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white dark:placeholder:text-cosmic-muted"
          />
          <button
            type="submit"
            aria-label="Send private message"
            className="focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hubble-primary text-white hover:brightness-110"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </AdaptiveModal>
  );
}
