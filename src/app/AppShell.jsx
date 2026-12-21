import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Grid2x2,
  Home,
  MessagesSquare,
  Moon,
  Music2,
  Plus,
  Search,
  Send,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { useAppStore, useUploadStore } from '@/store';
import {
  Avatar,
  BackgroundDecorations,
  Badge,
  BrandLogo,
  Button,
  HubbingIcon,
  MascotMenuModal,
} from '@/components/ui';
import { CreateHubModal } from '@/features/create/CreateHubModal';
import { RightPanel } from './RightPanel';
import { cn } from '@/utils/cn';

export function AppShell({ children }) {
  const navigate = useNavigate();
  const location = useLocation();

  const themeMode = useAppStore((s) => s.themeMode);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const currentUser = useAppStore((s) => s.currentUser);
  const avatarPreviewUrl = useUploadStore((s) => s.avatarUpload.previewUrl);
  const effectiveAvatarUrl = avatarPreviewUrl || currentUser.avatarUrl;
  const session = useAppStore((s) => s.session);
  const notifications = useAppStore((s) => s.notifications);
  const chats = useAppStore((s) => s.chats);
  const concerts = useAppStore((s) => s.concerts);

  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [createMode, setCreateMode] = useState('post');
  const [menuSessionOpen, setMenuSessionOpen] = useState(false);

  const unreadAlerts = (notifications || []).filter((n) => n?.isUnread).length;
  const unreadDms = (chats || []).reduce((sum, c) => sum + (c?.unreadCount || 0), 0);
  const liveConcertCount = (concerts || []).filter((c) => c?.status === 'live').length;

  const sidebarItems = [
    {
      to: '/',
      label: 'Home',
      icon: Home,
      gradient: 'linear-gradient(135deg, #9B6BFF 0%, #6838E8 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(104,56,232,0.32)]',
    },
    {
      to: '/hubbing',
      label: 'Hubbing',
      isHubbing: true,
      badgeCount: 1,
      gradient: 'linear-gradient(135deg, #FF7EB3 0%, #D93678 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(217,54,120,0.32)]',
    },
    {
      to: '/bubbles',
      label: 'Bubbles',
      isBubbles: true,
      icon: MessagesSquare,
      gradient: 'linear-gradient(135deg, #9FA8FF 0%, #5E60CE 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(94,96,206,0.35)]',
    },
    {
      to: '/jam',
      label: 'Jam',
      icon: Music2,
      badgeCount: liveConcertCount,
      gradient: 'linear-gradient(135deg, #C084FC 0%, #EC4899 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(236,72,153,0.32)]',
    },
    {
      to: '/chats',
      label: 'DMs',
      isDms: true,
      icon: Send,
      badgeCount: unreadDms,
      gradient: 'linear-gradient(135deg, #6EE7B7 0%, #109A6A 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(16,154,106,0.35)]',
    },
    {
      to: '/search',
      label: 'Search',
      icon: Search,
      gradient: 'linear-gradient(135deg, #7CC4FF 0%, #3B82F6 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(59,130,246,0.32)]',
    },
    {
      to: '/notifications',
      label: 'Alerts',
      icon: Bell,
      badgeCount: unreadAlerts,
      gradient: 'linear-gradient(135deg, #FCD38D 0%, #C2842D 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(194,132,45,0.32)]',
    },
    {
      to: '/profile',
      label: 'Profile',
      icon: User,
      gradient: 'linear-gradient(135deg, #FFB07A 0%, #E06B38 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(224,107,56,0.32)]',
    },
    {
      to: '/settings',
      label: 'Settings',
      icon: Settings,
      gradient: 'linear-gradient(135deg, #A78BFA 0%, #6535EA 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(101,53,234,0.32)]',
    },
  ];

  const leftMobileTabs = [
    {
      to: '/',
      label: 'Home',
      icon: Home,
      gradient: 'linear-gradient(135deg, #9B6BFF 0%, #6838E8 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(104,56,232,0.32)]',
    },
    {
      to: '/hubbing',
      label: 'Hubbing',
      isHubbing: true,
      badge: 1,
      gradient: 'linear-gradient(135deg, #FF7EB3 0%, #D93678 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(217,54,120,0.32)]',
    },
  ];

  const rightMobileTabs = [
    {
      to: '/jam',
      label: 'Jam',
      icon: Music2,
      badge: liveConcertCount,
      gradient: 'linear-gradient(135deg, #C084FC 0%, #EC4899 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(236,72,153,0.32)]',
    },
    {
      to: '/chats',
      label: 'DMs',
      isDms: true,
      icon: Send,
      badge: unreadDms,
      gradient: 'linear-gradient(135deg, #6EE7B7 0%, #109A6A 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(16,154,106,0.35)]',
    },
    {
      to: '/profile',
      label: 'Profile',
      icon: User,
      isProfile: true,
      gradient: 'linear-gradient(135deg, #FFB07A 0%, #E06B38 100%)',
      shadow: 'shadow-[0_3px_10px_rgba(224,107,56,0.32)]',
    },
  ];

  const openComposer = (mode = 'post') => {
    setCreateMode(mode);
    setCreateSheetOpen(true);
  };

  return (
    <div className="relative min-h-screen text-hubble-textBody dark:text-cosmic-muted">
      <BackgroundDecorations staticMode={location.pathname === '/jam'} />

      {/* Mobile Top Header (<768px) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-hubble-purpleBorder/80 bg-white/95 px-4 backdrop-blur-md dark:border-cosmic-border dark:bg-cosmic-bg/90 md:hidden">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle Mood Theme"
          className="focus-ring relative z-10 flex h-9 w-9 items-center justify-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-brandDeep dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-amber-300"
        >
          {themeMode === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>

        <NavLink
          to="/"
          aria-label="HiHubble Home"
          className="focus-ring absolute left-1/2 -translate-x-1/2 rounded-lg"
        >
          <BrandLogo />
        </NavLink>

        <div className="relative z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/search')}
            aria-label="Search"
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-brandDeep dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/notifications')}
            aria-label="Notifications"
            className="focus-ring relative flex h-9 w-9 items-center justify-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-brandDeep dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
          >
            <Bell className="h-4 w-4" />
            {unreadAlerts > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-hubble-accentPink" />
            )}
          </button>
        </div>
      </header>

      {/* Main Responsive 3-Column Container */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1320px] items-start justify-center gap-5 px-3 pb-24 pt-3 md:px-5 md:pb-8 md:pt-5">
        {/* Left Sidebar */}
        <aside
          aria-label="Primary navigation"
          className="sticky top-5 hidden h-[calc(100vh-2.5rem)] shrink-0 flex-col justify-between overflow-y-auto rounded-3xl border border-hubble-purpleBorder/80 bg-white p-3 shadow-hubble scrollbar-none dark:border-cosmic-border dark:bg-cosmic-surface/95 dark:shadow-cosmic md:flex md:w-[76px] lg:w-[244px]"
        >
          <div className="flex flex-col gap-1">
            <div className="mb-2 flex items-center justify-center px-1 py-1 lg:justify-between lg:px-2">
              <NavLink to="/" aria-label="HiHubble Home" className="focus-ring rounded-xl">
                <span className="hidden lg:inline-flex">
                  <BrandLogo />
                </span>
                <span className="inline-flex lg:hidden">
                  <BrandLogo compact />
                </span>
              </NavLink>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Mood Theme"
                title={themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Cosmic Dark Mode'}
                className="focus-ring hidden h-9 w-9 items-center justify-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-brandDeep transition-colors hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-amber-300 lg:flex"
              >
                {themeMode === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>
            </div>

            <nav aria-label="Main sections" className="flex flex-col gap-1">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    aria-label={item.label}
                    title={item.label}
                    className={({ isActive }) =>
                      cn(
                        'focus-ring group relative flex items-center justify-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-all lg:justify-start',
                        isActive
                          ? 'bg-hubble-gradient text-white shadow-hubble-sm'
                          : 'text-hubble-textPrimary hover:bg-hubble-purpleBg dark:text-cosmic-muted dark:hover:bg-cosmic-elevated dark:hover:text-white'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                            item.shadow,
                            isActive ? 'ring-2 ring-white/80' : ''
                          )}
                          style={{ background: item.gradient }}
                        >
                          {item.isHubbing ? (
                            <HubbingIcon
                              className="h-4 w-4 shrink-0"
                              color="#FFFFFF"
                              strokeWidth={2.2}
                            />
                          ) : (
                            <Icon
                              className="h-3.5 w-3.5 shrink-0 text-white"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          )}
                        </span>
                        <span className="hidden truncate lg:inline">{item.label}</span>
                        {item.badgeCount !== undefined && item.badgeCount > 0 && (
                          <span className="absolute right-2 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-hubble-accentPink px-1 text-[10px] font-bold text-white lg:static lg:ml-auto">
                            {item.badgeCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            <div className="mt-2.5 flex flex-col gap-2">
              <Button
                className="w-full"
                onClick={() => openComposer('post')}
                aria-label="Create Hub"
                leftIcon={<Plus className="h-4 w-4" />}
              >
                <span className="hidden lg:inline">Create Hub</span>
              </Button>
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => setMenuSessionOpen(true)}
                aria-label="Menu & Session"
                leftIcon={<Grid2x2 className="h-4 w-4" />}
              >
                <span className="hidden lg:inline">Menu &amp; Session</span>
              </Button>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 border-t border-hubble-purpleBorder/70 pt-3 dark:border-cosmic-border">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Mood Theme"
              className="focus-ring mx-auto flex h-9 w-9 items-center justify-center rounded-full border border-hubble-purpleBorder bg-hubble-purpleBg text-hubble-brandDeep dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-amber-300 lg:hidden"
            >
              {themeMode === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <NavLink
              to="/profile"
              aria-label="Go to your Profile"
              className={({ isActive }) =>
                cn(
                  'focus-ring flex items-center justify-center gap-2.5 rounded-2xl p-1.5 text-left transition-colors lg:justify-start',
                  isActive
                    ? 'bg-hubble-purpleSoft/90 ring-1 ring-hubble-primary/40 dark:bg-cosmic-elevated dark:ring-cosmic-accent/50'
                    : 'hover:bg-hubble-purpleBg dark:hover:bg-cosmic-elevated'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Avatar
                    src={effectiveAvatarUrl}
                    name={currentUser.name}
                    size="sm"
                    shape="rounded-square"
                    ring={isActive || true}
                  />
                  <div className="hidden min-w-0 flex-1 lg:block">
                    <p
                      className={cn(
                        'truncate text-sm font-bold',
                        isActive
                          ? 'text-hubble-primary dark:text-cosmic-accent'
                          : 'text-hubble-textPrimary dark:text-white'
                      )}
                    >
                      {!session
                        ? 'Signed Out'
                        : session.isGuest
                          ? 'Guest Explorer'
                          : currentUser.name}
                    </p>
                    <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                      {!session
                        ? 'Tap for Profile'
                        : session.isGuest
                          ? 'Read-only mode'
                          : currentUser.handle}
                    </p>
                  </div>
                  {session?.isGuest && (
                    <Badge variant="warning" className="hidden lg:inline-flex">
                      Guest
                    </Badge>
                  )}
                </>
              )}
            </NavLink>
          </div>
        </aside>

        {/* Center Column (max 640px) */}
        <main
          id="main-content"
          className="w-full max-w-feed flex-1 space-y-4"
          aria-label="Main feed content"
        >
          {children}
        </main>

        {/* Right Panel (Desktop only) */}
        <div className="sticky top-5">
          <RightPanel />
        </div>
      </div>

      {/* Mobile Bottom Tab Bar (<768px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-hubble-purpleBorder bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-hubble backdrop-blur-md dark:border-cosmic-border dark:bg-cosmic-surface/95 md:hidden"
      >
        {leftMobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.to;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className="focus-ring relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1"
            >
              <span
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full transition-transform',
                  tab.shadow,
                  isActive ? 'scale-105 ring-2 ring-hubble-primary/60 dark:ring-cosmic-accent' : ''
                )}
                style={{ background: tab.gradient }}
              >
                {tab.isHubbing ? (
                  <HubbingIcon className="h-4 w-4" color="#FFFFFF" strokeWidth={2.2} />
                ) : (
                  <Icon className="h-3.5 w-3.5 text-white" strokeWidth={2} aria-hidden="true" />
                )}
              </span>
              <span
                className={cn(
                  'text-[10px] font-semibold',
                  isActive
                    ? 'text-hubble-primary dark:text-cosmic-accent'
                    : 'text-hubble-textMuted dark:text-cosmic-muted'
                )}
              >
                {tab.label}
              </span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute right-1 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-hubble-accentPink px-1 text-[9px] font-bold text-white">
                  {tab.badge}
                </span>
              )}
            </NavLink>
          );
        })}

        {rightMobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.to;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              aria-label={tab.label}
              className="focus-ring relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1"
            >
              {tab.isProfile ? (
                <Avatar
                  src={effectiveAvatarUrl}
                  name={currentUser.name}
                  size="xs"
                  shape="circle"
                  ring={isActive}
                  className={
                    isActive
                      ? 'scale-105'
                      : 'ring-1 ring-hubble-purpleBorder dark:ring-cosmic-border'
                  }
                />
              ) : (
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full transition-transform',
                    tab.shadow,
                    isActive ? 'scale-105 ring-2 ring-hubble-primary/60 dark:ring-cosmic-accent' : ''
                  )}
                  style={{ background: tab.gradient }}
                >
                  <Icon className="h-3.5 w-3.5 text-white" strokeWidth={2} aria-hidden="true" />
                </span>
              )}
              <span
                className={cn(
                  'text-[10px] font-semibold',
                  isActive
                    ? 'text-hubble-primary dark:text-cosmic-accent'
                    : 'text-hubble-textMuted dark:text-cosmic-muted'
                )}
              >
                {tab.label}
              </span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute right-1 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-hubble-accentPink px-1 text-[9px] font-bold text-white">
                  {tab.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Mascot Menu & Session Sheet */}
      <MascotMenuModal
        open={menuSessionOpen}
        onClose={() => setMenuSessionOpen(false)}
        onOpenCreate={() => openComposer('post')}
      />

      {/* Integrated Create Post / Create Story Modal with Add Music */}
      <CreateHubModal
        open={createSheetOpen}
        onClose={() => setCreateSheetOpen(false)}
        initialMode={createMode}
        onPublished={() => {
          if (location.pathname !== '/') {
            navigate('/');
          }
        }}
      />
    </div>
  );
}
