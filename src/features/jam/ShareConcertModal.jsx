import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Search, Send } from 'lucide-react';
import { concertService, podcastService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Avatar, Button, Input } from '@/components/ui';

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

export function ShareConcertModal({ concert, podcast, onClose }) {
  const showToast = useToastStore((s) => s.showToast);

  const rawChats = useAppStore((s) => s.chats);
  const rawFollowedAuthors = useAppStore((s) => s.followedAuthors);
  const rawUserDirectory = useAppStore((s) => s.userDirectory);
  const chats = rawChats || EMPTY_ARRAY;
  const followedAuthors = rawFollowedAuthors || EMPTY_OBJECT;
  const userDirectory = rawUserDirectory || EMPTY_OBJECT;
  const session = useAppStore((s) => s.session);

  const [query, setQuery] = useState('');
  const [sendingMap, setSendingMap] = useState({});
  const [sentMap, setSentMap] = useState({});

  const targetItem = concert || podcast || null;
  const isPodcast = Boolean(podcast && !concert);

  useEffect(() => {
    setQuery('');
    setSendingMap({});
    setSentMap({});
  }, [targetItem?.id]);

  const hubberTargets = useMemo(() => {
    const map = new Map();

    Object.keys(followedAuthors)
      .filter((name) => Boolean(followedAuthors[name]))
      .forEach((name) => {
        const dir = userDirectory[name];
        const matchingChat = chats.find(
          (c) => !c.isGroup && c.name?.toLowerCase() === name.toLowerCase()
        );
        map.set(name.toLowerCase(), {
          key: `hubber_${name}`,
          name,
          handle: dir?.handle || `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
          avatar: matchingChat?.avatar || dir?.avatar || '',
          chatId: matchingChat?.id || null,
          subtitle: matchingChat ? 'Hubber · Direct Message' : 'Hubber',
        });
      });

    chats.forEach((chat) => {
      if (!chat?.name) return;
      const lower = chat.name.toLowerCase();
      if (!map.has(lower)) {
        map.set(lower, {
          key: `chat_${chat.id}`,
          name: chat.name,
          handle: chat.isGroup ? `${chat.members?.length || 3} members` : chat.status || 'Active',
          avatar: chat.avatar || '',
          chatId: chat.id,
          subtitle: chat.isGroup ? 'Group Chat' : 'Direct Message',
        });
      }
    });

    const list = Array.from(map.values());
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.handle.toLowerCase().includes(q)
    );
  }, [chats, followedAuthors, userDirectory, query]);

  if (!targetItem) return null;

  const shareUrl = isPodcast
    ? `${window.location.origin}/jam?tab=podcasts&podcast=${podcast.id}`
    : `${window.location.origin}/jam?concert=${concert.id}`;

  const handleShareToHubber = async (target) => {
    if (sendingMap[target.key] || sentMap[target.key]) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to share with Hubbers.');
      return;
    }

    setSendingMap((prev) => ({ ...prev, [target.key]: true }));
    try {
      if (isPodcast) {
        await podcastService.sharePodcastWithHubber({
          podcast,
          recipientName: target.name,
          chatId: target.chatId,
        });
      } else {
        await concertService.shareConcertWithHubber({
          concert,
          recipientName: target.name,
          chatId: target.chatId,
        });
      }
      setSentMap((prev) => ({ ...prev, [target.key]: true }));
      showToast(`Shared "${targetItem.title}" with ${target.name}!`, 'success');
    } catch {
      showToast('Could not share item', 'error');
    } finally {
      setSendingMap((prev) => ({ ...prev, [target.key]: false }));
    }
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      showToast(isPodcast ? 'Podcast link copied!' : 'Concert link copied!', 'success');
    } catch {
      showToast('Could not copy link', 'error');
    }
  };

  return (
    <AdaptiveModal
      open={Boolean(targetItem)}
      onClose={onClose}
      staticMode={!isPodcast}
      zIndexClass="z-[60]"
      title={isPodcast ? 'Share Podcast with Hubbers' : 'Share Concert with Hubbers'}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/50 p-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
          <img
            src={isPodcast ? podcast.coverUrl : concert.poster}
            alt={targetItem.title}
            className="h-14 w-14 shrink-0 rounded-xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-bold text-hubble-textPrimary dark:text-white">
              {targetItem.title}
            </p>
            <p className="truncate text-xs font-semibold text-hubble-primary dark:text-cosmic-accent">
              {isPodcast ? podcast.host : concert.artist}
            </p>
            <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
              {isPodcast
                ? `${podcast.category} · ${podcast.duration}`
                : `${concert.date} · ${concert.time} · Online Only`}
            </p>
          </div>
        </div>

        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Hubbers..."
          leftIcon={<Search className="h-4 w-4" />}
          aria-label="Search Hubbers"
        />

        {hubberTargets.length === 0 ? (
          <p className="py-6 text-center text-xs text-hubble-textMuted dark:text-cosmic-muted">
            No matching Hubbers found.
          </p>
        ) : (
          <ul className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
            {hubberTargets.map((target) => {
              const isSent = Boolean(sentMap[target.key]);
              const isSending = Boolean(sendingMap[target.key]);
              return (
                <li
                  key={target.key}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-hubble-purpleBorder/60 bg-white px-3 py-2 dark:border-cosmic-border dark:bg-cosmic-surfaceAlt"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar
                      src={target.avatar}
                      name={target.name}
                      size="sm"
                      shape="rounded-square"
                      ring
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                        {target.name}
                      </p>
                      <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                        {target.subtitle}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={isSent ? 'secondary' : 'primary'}
                    loading={isSending}
                    leftIcon={
                      isSent ? <Check className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />
                    }
                    onClick={() => handleShareToHubber(target)}
                  >
                    {isSent ? 'Sent' : 'Send'}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-hubble-purpleBorder/60 pt-3 dark:border-cosmic-border">
          <span className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
            Share outside HiHubble too
          </span>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Copy className="h-3.5 w-3.5" />}
            onClick={handleCopyLink}
          >
            Copy Link
          </Button>
        </div>
      </div>
    </AdaptiveModal>
  );
}
