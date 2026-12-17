import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { FeedCardSkeleton } from '@/components/ui';

const PhaseRouteView = lazy(() => import('@/features/shell/PhaseRouteView'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const ChatInboxPage = lazy(() => import('@/features/chats/ChatInboxPage'));
const ShareHubbsPage = lazy(() => import('@/features/stories/ShareHubbsPage'));

function RouteLoadingFallback() {
  return (
    <div className="space-y-4">
      <FeedCardSkeleton />
      <FeedCardSkeleton />
    </div>
  );
}

function FullPageLoadingFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EBE8FD] via-[#F2F0FF] to-[#E8E4FC] p-6 dark:from-cosmic-bg dark:via-cosmic-bgAlt dark:to-cosmic-bg">
      <div className="mx-auto max-w-[1440px] space-y-4">
        <FeedCardSkeleton />
        <FeedCardSkeleton />
      </div>
    </div>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route
        path="/share-hubbs"
        element={
          <Suspense fallback={<FullPageLoadingFallback />}>
            <ShareHubbsPage />
          </Suspense>
        }
      />
      <Route
        path="*"
        element={
          <AppShell>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                <Route path="/" element={<PhaseRouteView section="home" />} />
                <Route path="/auth" element={<PhaseRouteView section="auth" />} />
                <Route path="/hubbing" element={<PhaseRouteView section="hubbing" />} />
                <Route path="/bubbles" element={<PhaseRouteView section="bubbles" />} />
                <Route path="/chats" element={<ChatInboxPage />} />
                <Route path="/search" element={<PhaseRouteView section="search" />} />
                <Route path="/notifications" element={<PhaseRouteView section="notifications" />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </AppShell>
        }
      />
    </Routes>
  );
}
