import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  Ban,
  Bookmark,
  EyeOff,
  Link2,
  MessageCircleOff,
  MessageSquare,
  Trash2,
  UserMinus,
} from 'lucide-react';
import { postService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { isAuthoredByUser, resolveLiveAuthor } from '@/utils/authorProfile';

export function PostOptionsMenuModal({ post, onClose }) {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const followedAuthors = useAppStore((s) => s.followedAuthors || {});
  const savedPostIds = useAppStore((s) => s.savedPostIds || {});
  const hidePost = useAppStore((s) => s.hidePost);
  const togglePostComments = useAppStore((s) => s.togglePostComments);
  const archivePost = useAppStore((s) => s.archivePost);
  const deletePost = useAppStore((s) => s.deletePost);
  const addBlockedUser = useAppStore((s) => s.addBlockedUser);
  const ensureDirectChat = useAppStore((s) => s.ensureDirectChat);

  const [confirmAction, setConfirmAction] = useState(null); // 'block' | 'delete' | null

  useEffect(() => {
    if (!post) {
      setConfirmAction(null);
      return;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (confirmAction) {
          setConfirmAction(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [post, confirmAction, onClose]);

  if (!post) return null;

  const isGuest = !session || session.isGuest;
  const userDirectory = useAppStore.getState().userDirectory || {};
  const liveAuthor = resolveLiveAuthor(post, currentUser, userDirectory);
  const isOwnPost = isAuthoredByUser(post, currentUser);

  const authorName = liveAuthor.name;
  const authorHandle = liveAuthor.handle;
  const isHubbed = Boolean(followedAuthors[authorName]);
  const isSaved = Boolean(savedPostIds[post.id]);
  const commentsDisabled = post.allowComments === false;

  const guardGuest = () => {
    if (isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to use this action.');
      return true;
    }
    return false;
  };

  const handleUnhub = async () => {
    if (guardGuest()) return;
    await postService.toggleFollow(authorName, {
      handle: authorHandle,
      avatar: post.authorAvatar,
    });
    onClose();
  };

  const handleSave = async () => {
    if (guardGuest()) return;
    await postService.toggleBookmark(post.id);
    onClose();
  };

  const handleMessage = () => {
    if (guardGuest()) return;
    const chatId = ensureDirectChat({
      name: authorName,
      handle: authorHandle,
      avatar: post.authorAvatar,
    });
    onClose();
    navigate(`/chats?chatId=${encodeURIComponent(chatId)}`);
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`;
    try {
      await navigator.clipboard?.writeText(url);
    } catch {
      // Ignore clipboard permission errors
    }
    onClose();
  };

  const handleToggleComments = () => {
    if (guardGuest()) return;
    togglePostComments(post.id);
    onClose();
  };

  const handleArchive = () => {
    if (guardGuest()) return;
    archivePost(post.id);
    onClose();
  };

  const handleHide = () => {
    if (guardGuest()) return;
    hidePost(post.id);
    onClose();
  };

  const handleConfirmBlock = async () => {
    if (guardGuest()) return;
    addBlockedUser(authorHandle);
    if (isHubbed) {
      await postService.toggleFollow(authorName, {
        handle: authorHandle,
        avatar: post.authorAvatar,
      });
    }
    setConfirmAction(null);
    onClose();
  };

  const handleConfirmDelete = () => {
    if (guardGuest()) return;
    deletePost(post.id);
    setConfirmAction(null);
    onClose();
  };

  const menuItems = isOwnPost
    ? [
        {
          id: 'save',
          label: isSaved ? 'Unsave Post' : 'Save Post',
          icon: Bookmark,
          onClick: handleSave,
        },
        {
          id: 'copy',
          label: 'Copy Post Link',
          icon: Link2,
          onClick: handleCopyLink,
        },
        {
          id: 'comments',
          label: commentsDisabled ? 'Turn On Comments' : 'Turn Off Comments',
          icon: MessageCircleOff,
          onClick: handleToggleComments,
        },
        {
          id: 'archive',
          label: 'Archive Post',
          icon: Archive,
          onClick: handleArchive,
        },
        {
          id: 'delete',
          label: 'Delete Post',
          icon: Trash2,
          danger: true,
          onClick: () => setConfirmAction('delete'),
        },
      ]
    : [
        ...(isHubbed
          ? [
              {
                id: 'unhub',
                label: `Unhub ${authorName}`,
                icon: UserMinus,
                onClick: handleUnhub,
              },
            ]
          : []),
        {
          id: 'save',
          label: isSaved ? 'Unsave Post' : 'Save Post',
          icon: Bookmark,
          onClick: handleSave,
        },
        {
          id: 'message',
          label: `Message ${authorName}`,
          icon: MessageSquare,
          onClick: handleMessage,
        },
        {
          id: 'copy',
          label: 'Copy Post Link',
          icon: Link2,
          onClick: handleCopyLink,
        },
        {
          id: 'hide',
          label: 'Hide Post',
          icon: EyeOff,
          onClick: handleHide,
        },
        {
          id: 'block',
          label: `Block ${authorName}`,
          icon: Ban,
          danger: true,
          onClick: () => setConfirmAction('block'),
        },
      ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Post options"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-slide-up w-full max-w-sm space-y-2.5 rounded-3xl border border-hubble-purpleBorder/90 bg-[#F6F2FF] p-3 shadow-2xl dark:border-cosmic-border dark:bg-cosmic-surface"
      >
        {confirmAction === 'block' ? (
          <div className="space-y-3 rounded-2xl bg-white p-4 text-center dark:bg-cosmic-elevated">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              <Ban className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
                Block {authorName}?
              </h3>
              <p className="mt-1 text-xs text-hubble-textMuted dark:text-cosmic-muted">
                You won&apos;t see posts from {authorHandle} in your feeds.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="focus-ring rounded-xl border border-hubble-purpleBorder bg-hubble-purpleBg py-2.5 text-xs font-bold text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBlock}
                className="focus-ring rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
              >
                Block
              </button>
            </div>
          </div>
        ) : confirmAction === 'delete' ? (
          <div className="space-y-3 rounded-2xl bg-white p-4 text-center dark:bg-cosmic-elevated">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
                Delete this post?
              </h3>
              <p className="mt-1 text-xs text-hubble-textMuted dark:text-cosmic-muted">
                This action cannot be undone.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="focus-ring rounded-xl border border-hubble-purpleBorder bg-hubble-purpleBg py-2.5 text-xs font-bold text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="focus-ring rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="divide-y divide-hubble-purpleBorder/50 overflow-hidden rounded-2xl border border-hubble-purpleBorder/70 bg-white dark:divide-cosmic-border dark:border-cosmic-border dark:bg-cosmic-elevated">
              {menuItems.map((item) => {
                const ItemIcon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className={`focus-ring flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold transition-colors ${
                      item.danger
                        ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40'
                        : 'text-[#1E1B4B] hover:bg-hubble-purpleBg/70 dark:text-white dark:hover:bg-cosmic-surface/80'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        item.danger
                          ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                          : 'bg-[#F3EEFF] text-[#7C3AED] dark:bg-cosmic-surface dark:text-cosmic-accent'
                      }`}
                    >
                      <ItemIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="focus-ring w-full rounded-2xl border border-hubble-purpleBorder/70 bg-white py-3 text-center text-sm font-bold text-[#1E1B4B] transition-colors hover:bg-hubble-purpleBg dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white dark:hover:bg-cosmic-surface"
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}
