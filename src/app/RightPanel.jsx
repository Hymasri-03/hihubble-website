import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Flame } from 'lucide-react';
import { postService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { Avatar, AdaptiveModal, Badge, Button, RightPanelCardSkeleton } from '@/components/ui';
import { getUserProfilePath } from '@/utils/profileNav';
import { getDynamicHubberCount } from '@/utils/hubCounts';

export function RightPanel() {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const followedAuthors = useAppStore((s) => s.followedAuthors || {});
  const hubbedByUsers = useAppStore((s) => s.hubbedByUsers || []);
  const userDirectory = useAppStore((s) => s.userDirectory || {});
  const currentUser = useAppStore((s) => s.currentUser);
  const session = useAppStore((s) => s.session);
  const relState = { currentUser, followedAuthors, hubbedByUsers };

  const [allSuggested, setAllSuggested] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [vibes, setVibes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingFollow, setPendingFollow] = useState({});
  const [seeAllOpen, setSeeAllOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([postService.getSuggestedUsers(), postService.getTrendingVibes()])
      .then(([usersData, vibesData]) => {
        if (!active) return;
        setAllSuggested(usersData);
        setSuggested(usersData.slice(0, 4));
        setVibes(vibesData.slice(0, 4));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        showToast('Could not load sidebar widgets', 'error');
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  const handleToggleFollow = async (user) => {
    if (!user?.name || pendingFollow[user.name]) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to Hub creators.');
      return;
    }
    setPendingFollow((prev) => ({ ...prev, [user.name]: true }));
    try {
      await postService.toggleFollow(user.name, {
        id: user.id,
        handle: user.handle,
        avatar: user.avatar,
        isVerified: user.isVerified,
        roleBadge: user.roleBadge,
        joinedDate: user.joinedDate,
      });
    } catch {
      showToast('Could not update connection', 'error');
    } finally {
      setPendingFollow((prev) => ({ ...prev, [user.name]: false }));
    }
  };

  if (loading) {
    return (
      <aside
        aria-label="Discovery sidebar"
        className="hidden lg:flex lg:w-[300px] xl:w-[320px] lg:shrink-0 lg:flex-col lg:gap-4"
      >
        <RightPanelCardSkeleton />
        <RightPanelCardSkeleton />
      </aside>
    );
  }

  return (
    <aside
      aria-label="Discovery sidebar"
      className="hidden lg:flex lg:w-[300px] xl:w-[320px] lg:shrink-0 lg:flex-col lg:gap-4"
    >
      {/* Suggested for You */}
      <section className="hubble-card p-4" aria-labelledby="suggested-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="suggested-heading"
            className="font-display text-base font-bold text-hubble-textPrimary dark:text-white"
          >
            Suggested for You
          </h2>
          <button
            type="button"
            onClick={() => setSeeAllOpen(true)}
            className="focus-ring rounded-md text-xs font-semibold text-hubble-primary hover:underline dark:text-cosmic-accent"
          >
            See All
          </button>
        </div>

        <ul className="space-y-3">
          {suggested.map((user) => {
            const isConnected = Boolean(followedAuthors[user.name]);
            const liveHubbedCount = getDynamicHubberCount(user.name, relState);
            const followersLabel = `${liveHubbedCount} ${liveHubbedCount === 1 ? 'Hubber' : 'Hubbers'}`;
            return (
              <li key={user.id} className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      getUserProfilePath(
                        { id: user.id, name: user.name, handle: user.handle },
                        userDirectory,
                        currentUser
                      )
                    )
                  }
                  className="focus-ring group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left"
                >
                  <Avatar src={user.avatar} name={user.name} size="sm" shape="rounded-square" ring />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="truncate text-sm font-semibold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                        {user.name}
                      </span>
                      {user.isVerified && (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-hubble-brandDeep dark:text-cosmic-accent"
                          aria-label="Verified creator"
                        />
                      )}
                    </div>
                    <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                      {followersLabel}
                    </p>
                  </div>
                </button>
                <Button
                  size="sm"
                  variant={isConnected ? 'secondary' : 'primary'}
                  loading={Boolean(pendingFollow[user.name])}
                  onClick={() => handleToggleFollow(user)}
                >
                  {isConnected ? 'Hubbers' : 'Hub'}
                </Button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Trending Vibes */}
      <section className="hubble-card p-4" aria-labelledby="vibes-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="vibes-heading"
            className="flex items-center gap-1.5 font-display text-base font-bold text-hubble-textPrimary dark:text-white"
          >
            <Flame className="h-4 w-4 text-hubble-accentPink" aria-hidden="true" />
            Trending Vibes
          </h2>
          <Badge variant="purple">Live</Badge>
        </div>

        <ul className="space-y-2">
          {vibes.map((vibe) => (
            <li key={vibe.id}>
              <button
                type="button"
                onClick={() => {
                  showToast(`Filtering vibe ${vibe.tag}`, 'info');
                  navigate('/');
                }}
                className="focus-ring flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-hubble-purpleBg dark:hover:bg-cosmic-elevated"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-hubble-textMuted dark:text-cosmic-muted">
                    {vibe.category}
                  </p>
                  <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                    {vibe.tag}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-hubble-primary dark:text-cosmic-accent">
                  {vibe.postsCountLabel}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Complete Suggested Users Modal */}
      <AdaptiveModal
        open={seeAllOpen}
        onClose={() => setSeeAllOpen(false)}
        title="Suggested for You"
        subtitle="Connect with creators and Hubbers across HiHubble"
        maxWidthClass="md:max-w-md"
      >
        <ul className="max-h-96 space-y-3 overflow-y-auto pr-1">
          {allSuggested.map((user) => {
            const isConnected = Boolean(followedAuthors[user.name]);
            const liveHubbedCount = getDynamicHubberCount(user.name, relState);
            const followersLabel = `${liveHubbedCount} ${liveHubbedCount === 1 ? 'Hubber' : 'Hubbers'}`;
            return (
              <li key={user.id} className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSeeAllOpen(false);
                    navigate(
                      getUserProfilePath(
                        { id: user.id, name: user.name, handle: user.handle },
                        userDirectory,
                        currentUser
                      )
                    );
                  }}
                  className="focus-ring group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left"
                >
                  <Avatar src={user.avatar} name={user.name} size="sm" shape="rounded-square" ring />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="truncate text-sm font-semibold text-hubble-textPrimary group-hover:text-hubble-primary group-hover:underline dark:text-white dark:group-hover:text-cosmic-accent">
                        {user.name}
                      </span>
                      {user.isVerified && (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-hubble-brandDeep dark:text-cosmic-accent"
                          aria-label="Verified creator"
                        />
                      )}
                    </div>
                    <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                      {followersLabel}
                    </p>
                  </div>
                </button>
                <Button
                  size="sm"
                  variant={isConnected ? 'secondary' : 'primary'}
                  loading={Boolean(pendingFollow[user.name])}
                  onClick={() => handleToggleFollow(user)}
                >
                  {isConnected ? 'Hubbers' : 'Hub'}
                </Button>
              </li>
            );
          })}
        </ul>
      </AdaptiveModal>
    </aside>
  );
}
