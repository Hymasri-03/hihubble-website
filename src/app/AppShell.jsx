import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Grid2x2,
  Home,
  MessageCircle,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import mascotImg from '@/assets/mascot.png';
import { useAppStore } from '@/store';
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
  const session = useAppStore((s) => s.session);
  const notifications = useAppStore((s) => s.notifications);
  const chats = useAppStore((s) => s.chats);

  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [createMode, setCreateMode] = useState('post');
  const [menuSessionOpen, setMenuSessionOpen] = useState(false);

  const unreadAlerts = (notifications || []).filter((n) => n?.isUnread).length;
  const unreadDms = (chats || []).reduce((sum, c) => sum + (c?.unreadCount || 0), 0);
  const totalNotifications = 1 + unreadDms + unreadAlerts;

  const sidebarItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/hubbing', label: 'Hubbing', isHubbing: true, badgeCount: 1 },
    { to: '/bubbles', label: 'Bubbles', icon: MessageSquare },
    { to: '/chats', label: 'DMs', icon: MessageCircle, badgeCount: unreadDms },
    { to: '/search', label: 'Search', icon: Search },
    { to: '/notifications', label: 'Alerts', icon: Bell, badgeCount: unreadAlerts },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const leftMobileTabs = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/hubbing', label: 'Hubbing', isHubbing: true, badge: 1 },
  ];

  const rightMobileTabs = [
    { to: '/chats', label: 'DMs', icon: MessageCircle, badge: unreadDms },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const openComposer = (mode = 'post') => {
    setCreateMode(mode);
    setCreateSheetOpen(true);
  };

  return (
    <div className="relative min-h-screen text-hubble-textBody transition-colors duration-200 dark:text-cosmic-muted">
      <BackgroundDecorations />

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
                        {item.isHubbing ? (
                          <HubbingIcon
                            className="h-4 w-6 shrink-0"
                            color={isActive ? '#FFFFFF' : 'currentColor'}
                          />
                        ) : (
                          <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                        )}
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

            <button
              type="button"
              onClick={() => setMenuSessionOpen(true)}
              aria-label="Open Account and Session menu"
              className="focus-ring flex items-center justify-center gap-2.5 rounded-2xl p-1.5 text-left hover:bg-hubble-purpleBg dark:hover:bg-cosmic-elevated lg:justify-start"
            >
              <Avatar src={currentUser.avatarUrl} name={currentUser.name} size="sm" ring />
              <div className="hidden min-w-0 flex-1 lg:block">
                <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                  {!session
                    ? 'Signed Out'
                    : session.isGuest
                      ? 'Guest Explorer'
                      : currentUser.name}
                </p>
                <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  {!session
                    ? 'Tap for Session'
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
            </button>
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

      {/* Mobile Bottom Tab Bar (<768px) with Center Mascot Menu & Session Button */}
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
              {tab.isHubbing ? (
                <HubbingIcon
                  className="h-5 w-7"
                  color={isActive ? '#7C3AED' : '#8B7FB8'}
                />
              ) : (
                <Icon
                  className={cn(
                    'h-5 w-5',
                    isActive
                      ? 'text-hubble-primary dark:text-cosmic-accent'
                      : 'text-hubble-textMuted dark:text-cosmic-muted'
                  )}
                />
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

        {/* Center Mascot Menu & Session Launcher */}
        <button
          type="button"
          onClick={() => setMenuSessionOpen(true)}
          aria-label="Open Mascot Menu and Session"
          className="focus-ring relative -mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-hubble ring-4 ring-hubble-purpleSoft transition-transform active:scale-95 dark:bg-cosmic-elevated dark:ring-cosmic-border"
        >
          <img src={mascotImg} alt="HiHubble Menu" className="h-11 w-11 object-contain" />
          {totalNotifications > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-hubble-accentPink px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-cosmic-surface">
              {totalNotifications > 99 ? '99+' : totalNotifications}
            </span>
          )}
        </button>

        {rightMobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.to;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className="focus-ring relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1"
            >
              <Icon
                className={cn(
                  'h-5 w-5',
                  isActive
                    ? 'text-hubble-primary dark:text-cosmic-accent'
                    : 'text-hubble-textMuted dark:text-cosmic-muted'
                )}
              />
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
