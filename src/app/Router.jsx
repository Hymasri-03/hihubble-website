import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { FeedCardSkeleton } from '@/components/ui';

const PhaseRouteView = lazy(() => import('@/features/shell/PhaseRouteView'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));

function RouteLoadingFallback() {
  return (
    <div className="space-y-4">
      <FeedCardSkeleton />
      <FeedCardSkeleton />
    </div>
  );
}

export function AppRouter() {
  return (
    <AppShell>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<PhaseRouteView section="home" />} />
          <Route path="/auth" element={<PhaseRouteView section="auth" />} />
          <Route path="/hubbing" element={<PhaseRouteView section="hubbing" />} />
          <Route path="/bubbles" element={<PhaseRouteView section="bubbles" />} />
          <Route path="/chats" element={<PhaseRouteView section="chats" />} />
          <Route path="/search" element={<PhaseRouteView section="search" />} />
          <Route path="/notifications" element={<PhaseRouteView section="notifications" />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}
