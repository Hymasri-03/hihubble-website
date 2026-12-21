import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Home,
  LogIn,
  LogOut,
  MessagesSquare,
  Moon,
  Music2,
  Plus,
  Search,
  Send,
  Settings,
  Sun,
  User,
  UserCheck,
} from 'lucide-react';
import { AdaptiveModal } from './AdaptiveModal';
import { Avatar } from './Avatar';
import { Badge } from './Badge';
import { Button } from './Button';
import { HubbingIcon } from './HubbingIcon';
import { useAppStore, useToastStore } from '@/store';
import { authService } from '@/services';

export function MascotMenuModal({ open, onClose, onOpenCreate }) {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const themeMode = useAppStore((s) => s.themeMode);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const notifications = useAppStore((s) => s.notifications);
  const chats = useAppStore((s) => s.chats);
  const concerts = useAppStore((s) => s.concerts);

  const unreadAlerts = (notifications || []).filter((n) => n?.isUnread).length;
  const unreadDms = (chats || []).reduce((sum, c) => sum + (c?.unreadCount || 0), 0);
  const liveConcertCount = (concerts || []).filter((c) => c?.status === 'live').length;

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  const handleGuestSwitch = async () => {
    await authService.enterGuestMode();
    showToast('Switched to Guest Mode (read-only)', 'info');
    onClose();
  };

  const handleQuickDemoSignIn = async () => {
    await authService.login({ email: currentUser.email || 'hymasri@hihubble.app', password: 'password123' });
    showToast(`Signed in as ${currentUser.name}`, 'success');
    onClose();
  };

  const handleSignOut = async () => {
    await authService.logout();
    showToast('Signed out of HiHubble session', 'info');
    onClose();
    navigate('/auth');
  };

  const orbItems = [
    {
      key: 'home',
      label: 'Home',
      gradient: 'linear-gradient(135deg, #9B6BFF 0%, #6838E8 100%)',
      icon: <Home className="h-5 w-5 text-white" />,
      onClick: () => goTo('/'),
    },
    {
      key: 'hubbing',
      label: 'Hubbing',
      gradient: 'linear-gradient(135deg, #FF7EB3 0%, #D93678 100%)',
      badge: 1,
      icon: <HubbingIcon className="h-5 w-5" color="#FFFFFF" strokeWidth={2.2} />,
      onClick: () => goTo('/hubbing'),
    },
    {
      key: 'search',
      label: 'Search',
      gradient: 'linear-gradient(135deg, #7CC4FF 0%, #3B82F6 100%)',
      icon: <Search className="h-5 w-5 text-white" />,
      onClick: () => goTo('/search'),
    },
    {
      key: 'dms',
      label: 'DMs',
      gradient: 'linear-gradient(135deg, #6EE7B7 0%, #109A6A 100%)',
      badge: unreadDms,
      icon: <Send className="h-5 w-5 text-white" strokeWidth={2} />,
      onClick: () => goTo('/chats'),
    },
    {
      key: 'profile',
      label: 'Profile',
      gradient: 'linear-gradient(135deg, #FFB07A 0%, #E06B38 100%)',
      icon: <User className="h-5 w-5 text-white" />,
      onClick: () => goTo('/profile'),
    },
    {
      key: 'alerts',
      label: 'Alerts',
      gradient: 'linear-gradient(135deg, #FCD38D 0%, #C2842D 100%)',
      badge: unreadAlerts,
      icon: <Bell className="h-5 w-5 text-white" />,
      onClick: () => goTo('/notifications'),
    },
    {
      key: 'bubbles',
      label: 'Bubbles',
      gradient: 'linear-gradient(135deg, #9FA8FF 0%, #5E60CE 100%)',
      icon: <MessagesSquare className="h-5 w-5 text-white" strokeWidth={2} />,
      onClick: () => goTo('/bubbles'),
    },
    {
      key: 'jam',
      label: 'Jam',
      gradient: 'linear-gradient(135deg, #C084FC 0%, #EC4899 100%)',
      badge: liveConcertCount,
      icon: <Music2 className="h-5 w-5 text-white" strokeWidth={2} />,
      onClick: () => goTo('/jam'),
    },
    {
      key: 'create',
      label: 'Create',
      gradient: 'linear-gradient(135deg, #67D5C8 0%, #229B8E 100%)',
      icon: <Plus className="h-5 w-5 text-white" />,
      onClick: () => {
        onClose();
        onOpenCreate?.();
      },
    },
    {
      key: 'settings',
      label: 'Settings',
      gradient: 'linear-gradient(135deg, #A78BFA 0%, #6535EA 100%)',
      icon: <Settings className="h-5 w-5 text-white" />,
      onClick: () => goTo('/settings'),
    },
  ];

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      title="Menu & Session"
      subtitle="Quick access to every HiHubble space and your active session"
      maxWidthClass="md:max-w-md"
    >
      <div className="space-y-5">
        {/* Glossy Radial Orb Grid */}
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-3">
          {orbItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className="focus-ring group flex flex-col items-center gap-1.5 rounded-2xl p-1.5 transition-transform hover:-translate-y-0.5 active:scale-95"
            >
              <span
                className="relative flex h-12 w-12 items-center justify-center rounded-full shadow-hubble-sm ring-2 ring-white dark:ring-cosmic-elevated"
                style={{ background: item.gradient }}
              >
                {item.icon}
                {item.badge > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-hubble-accentPink px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-cosmic-surface">
                    {item.badge}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-semibold text-hubble-textPrimary dark:text-cosmic-accent">
                {item.label}
              </span>
            </button>
          ))}
        </div>

        {/* Active Session Card */}
        <div className="rounded-2xl border border-hubble-purpleBorder bg-hubble-purpleBg/70 p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar
                src={currentUser.avatarUrl}
                name={currentUser.name}
                size="md"
                shape="rounded-square"
                ring
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                    {!session
                      ? 'Signed Out'
                      : session.isGuest
                        ? 'Guest Explorer'
                        : currentUser.name}
                  </p>
                  <Badge variant={!session ? 'neutral' : session.isGuest ? 'warning' : 'success'}>
                    {!session ? 'Offline' : session.isGuest ? 'Guest' : 'Active'}
                  </Badge>
                </div>
                <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
                  {!session
                    ? 'Sign in to post, buzz & chat'
                    : session.isGuest
                      ? 'Read-only browsing session'
                      : `${currentUser.handle} · ${currentUser.email}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Mood Theme"
              className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hubble-purpleBorder bg-white text-hubble-brandDeep dark:border-cosmic-border dark:bg-cosmic-surface dark:text-amber-300"
            >
              {themeMode === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {session && !session.isGuest ? (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                onClick={handleGuestSwitch}
              >
                Explore as Guest
              </Button>
            ) : (
              <Button
                size="sm"
                variant="primary"
                leftIcon={<LogIn className="h-3.5 w-3.5" />}
                onClick={handleQuickDemoSignIn}
              >
                Sign In Demo
              </Button>
            )}

            <Button
              size="sm"
              variant="secondary"
              leftIcon={<LogIn className="h-3.5 w-3.5" />}
              onClick={() => goTo('/auth')}
            >
              Auth Screen
            </Button>
          </div>

          {session && (
            <Button
              size="sm"
              variant="ghost"
              className="mt-2 w-full text-hubble-error hover:bg-red-50 hover:text-hubble-error dark:hover:bg-red-950/40"
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
              onClick={handleSignOut}
            >
              Sign Out Session
            </Button>
          )}
        </div>
      </div>
    </AdaptiveModal>
  );
}
