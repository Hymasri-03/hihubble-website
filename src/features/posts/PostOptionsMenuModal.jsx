import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  Ban,
  Bookmark,
  EyeOff,
  Flag,
  Link2,
  MessageCircleOff,
  MessageSquare,
  Trash2,
  UserMinus,
} from 'lucide-react';
import { postService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { isAuthoredByUser, resolveLiveAuthor } from '@/utils/authorProfile';

const REPORT_REASONS = [
  'Spam',
  'Harassment or bullying',
  'Hate speech',
  'False information',
  'Inappropriate content',
  'Violence',
  'Other',
];

const EMPTY_ARRAY = Object.freeze([]);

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
  const reportPost = useAppStore((s) => s.reportPost);
  const rawPostReports = useAppStore((s) => s.postReports);
  const postReports = rawPostReports || EMPTY_ARRAY;

  const [confirmAction, setConfirmAction] = useState(null); // 'block' | 'delete' | 'report' | null
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    if (!post) {
      setConfirmAction(null);
      setReportReason('');
      setReportDescription('');
      setReportError('');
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
  const reporterId = session?.userId || currentUser?.id || '';
  const postOwnerId = liveAuthor.id || post.authorId || authorHandle || authorName;
  const alreadyReported = Boolean(
    reporterId &&
      postReports.some((r) => r.reporterId === reporterId && r.postId === post.id)
  );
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

  const handleOpenReport = () => {
    if (guardGuest()) return;
    setReportReason('');
    setReportDescription('');
    setReportError('');
    setConfirmAction('report');
  };

  const handleSubmitReport = (e) => {
    e.preventDefault();
    if (guardGuest()) return;
    if (alreadyReported) {
      setReportError('You have already reported this post.');
      return;
    }
    if (!reportReason) {
      setReportError('Please select a reason for reporting this post.');
      return;
    }

    const result = reportPost({
      reporterId,
      postId: post.id,
      postOwnerId,
      reason: reportReason,
      description: reportDescription,
    });

    if (result?.duplicate) {
      setReportError('You have already reported this post.');
      return;
    }
    if (!result?.ok) {
      setReportError(result?.error || 'Could not submit report. Please try again.');
      return;
    }

    setConfirmAction(null);
    setReportReason('');
    setReportDescription('');
    setReportError('');
    showToast('Report submitted for review', 'info');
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
          id: 'report',
          label: alreadyReported ? 'Reported' : 'Report',
          icon: Flag,
          danger: true,
          onClick: handleOpenReport,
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
        ) : confirmAction === 'report' ? (
          <form
            onSubmit={handleSubmitReport}
            className="space-y-3 rounded-2xl bg-white p-4 dark:bg-cosmic-elevated"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                <Flag className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
                  Report Post
                </h3>
                <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  Why are you reporting {authorName}&apos;s post?
                </p>
              </div>
            </div>

            {alreadyReported ? (
              <div className="space-y-3 pt-1">
                <p className="rounded-xl border border-hubble-purpleBorder bg-hubble-purpleBg/60 px-3 py-2.5 text-xs font-medium text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-muted">
                  You have already reported this post. It is queued for admin review.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAction(null);
                    onClose();
                  }}
                  className="focus-ring w-full rounded-xl border border-hubble-purpleBorder bg-hubble-purpleBg py-2.5 text-xs font-bold text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <div
                  role="radiogroup"
                  aria-label="Report reason"
                  className="max-h-52 space-y-1.5 overflow-y-auto pr-0.5"
                >
                  {REPORT_REASONS.map((reason) => {
                    const selected = reportReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setReportReason(reason);
                          if (reportError) setReportError('');
                        }}
                        className={`focus-ring flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-hubble-primary bg-hubble-purpleBg text-hubble-primary dark:border-cosmic-accent dark:bg-cosmic-surface dark:text-cosmic-accent'
                            : 'border-hubble-purpleBorder/70 bg-white text-[#1E1B4B] hover:bg-hubble-purpleBg/50 dark:border-cosmic-border dark:bg-cosmic-surface/60 dark:text-white'
                        }`}
                      >
                        <span>{reason}</span>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-hubble-primary bg-hubble-primary dark:border-cosmic-accent dark:bg-cosmic-accent'
                              : 'border-hubble-purpleBorder dark:border-cosmic-border'
                          }`}
                        >
                          {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="post-report-description"
                    className="block text-[11px] font-semibold text-hubble-textMuted dark:text-cosmic-muted"
                  >
                    Additional details (optional)
                  </label>
                  <textarea
                    id="post-report-description"
                    rows={2}
                    maxLength={500}
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    placeholder="Provide any extra context..."
                    className="w-full resize-none rounded-xl border border-hubble-purpleBorder bg-hubble-inputBg px-3 py-2 text-xs text-hubble-textPrimary placeholder:text-hubble-textMuted focus:border-hubble-primary focus:outline-none focus:ring-2 focus:ring-hubble-primary/20 dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white dark:placeholder:text-cosmic-muted"
                  />
                </div>

                {reportError && (
                  <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {reportError}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmAction(null);
                      setReportError('');
                    }}
                    className="focus-ring rounded-xl border border-hubble-purpleBorder bg-hubble-purpleBg py-2.5 text-xs font-bold text-hubble-textPrimary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-surface dark:text-cosmic-accent"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="focus-ring rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
                  >
                    Submit Report
                  </button>
                </div>
              </>
            )}
          </form>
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
