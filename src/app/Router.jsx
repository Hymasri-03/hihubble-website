import { lazy, Suspense, useEffect } from 'react';
import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { AppShell } from './AppShell';
import { FeedCardSkeleton } from '@/components/ui';
import { readSessionState, writeSessionState } from '@/utils/navigation';

const PhaseRouteView = lazy(() => import('@/features/shell/PhaseRouteView'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const UserProfilePage = lazy(() => import('@/features/profile/UserProfilePage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const ChatInboxPage = lazy(() => import('@/features/chats/ChatInboxPage'));
const BubblesPage = lazy(() => import('@/features/bubbles/BubblesPage'));
const HubbingFeedPage = lazy(() => import('@/features/hubbing/HubbingFeedPage'));
const ShareHubbsPage = lazy(() => import('@/features/stories/ShareHubbsPage'));

function RouteLoadingFallback() {
  return (
    <div className="space-y-4">
      <FeedCardSkeleton />
    </div>
  );
}

function FullPageLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#F8F6FF] p-6 dark:bg-cosmic-bg">
      <div className="mx-auto max-w-[1440px] space-y-4">
        <FeedCardSkeleton />
      </div>
    </div>
  );
}

function AppShellLayout() {
  return (
    <AppShell>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Outlet />
      </Suspense>
    </AppShell>
  );
}

function RouteScrollRestorer() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const routeKey = `hihubble_scroll:${location.pathname}${location.search}`;

  useEffect(() => {
    const saveScroll = () => {
      writeSessionState(routeKey, window.scrollY || 0);
    };
    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => {
      saveScroll();
      window.removeEventListener('scroll', saveScroll);
    };
  }, [routeKey]);

  useEffect(() => {
    if (navigationType === 'POP') {
      const savedY = readSessionState(routeKey, 0);
      if (typeof savedY === 'number' && savedY > 0) {
        const restore = () => window.scrollTo(0, savedY);
        const raf1 = window.requestAnimationFrame(restore);
        const timer = window.setTimeout(restore, 140);
        return () => {
          window.cancelAnimationFrame(raf1);
          window.clearTimeout(timer);
        };
      }
      return undefined;
    }

    if (navigationType === 'PUSH') {
      window.scrollTo(0, 0);
    }
    return undefined;
  }, [routeKey, navigationType]);

  return null;
}

export function AppRouter() {
  return (
    <>
      <RouteScrollRestorer />
      <Routes>
      <Route
        path="/share-hubbs"
        element={
          <Suspense fallback={<FullPageLoadingFallback />}>
            <ShareHubbsPage />
          </Suspense>
        }
      />
      <Route element={<AppShellLayout />}>
        <Route path="/" element={<PhaseRouteView section="home" />} />
        <Route path="/auth" element={<PhaseRouteView section="auth" />} />
        <Route path="/hubbing" element={<HubbingFeedPage />} />
        <Route path="/bubbles" element={<BubblesPage />} />
        <Route path="/bubbles/group/:groupChatId" element={<BubblesPage />} />
        <Route path="/bubbles/post/:postId" element={<BubblesPage />} />
        <Route path="/bubbles/:communityId" element={<BubblesPage />} />
        <Route path="/chats" element={<ChatInboxPage />} />
        <Route path="/search" element={<PhaseRouteView section="search" />} />
        <Route path="/notifications" element={<PhaseRouteView section="notifications" />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:userId" element={<UserProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      </Routes>
    </>
  );
}
