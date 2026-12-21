import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { FeedCardSkeleton } from '@/components/ui';

const PhaseRouteView = lazy(() => import('@/features/shell/PhaseRouteView'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const UserProfilePage = lazy(() => import('@/features/profile/UserProfilePage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const ChatInboxPage = lazy(() => import('@/features/chats/ChatInboxPage'));
const BubblesPage = lazy(() => import('@/features/bubbles/BubblesPage'));
const HubbingFeedPage = lazy(() => import('@/features/hubbing/HubbingFeedPage'));
const ShareHubbsPage = lazy(() => import('@/features/stories/ShareHubbsPage'));
const JamPage = lazy(() => import('@/features/jam/JamPage'));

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
      <Route element={<AppShellLayout />}>
        <Route path="/" element={<PhaseRouteView section="home" />} />
        <Route path="/auth" element={<PhaseRouteView section="auth" />} />
        <Route path="/hubbing" element={<HubbingFeedPage />} />
        <Route path="/bubbles" element={<BubblesPage />} />
        <Route path="/bubbles/post/:postId" element={<BubblesPage />} />
        <Route path="/bubbles/:communityId" element={<BubblesPage />} />
        <Route path="/jam" element={<JamPage />} />
        <Route path="/chats" element={<ChatInboxPage />} />
        <Route path="/search" element={<PhaseRouteView section="search" />} />
        <Route path="/notifications" element={<PhaseRouteView section="notifications" />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:userId" element={<UserProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
