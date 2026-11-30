import { lazy } from 'react';
import { PageLoading } from './components/ui/PageLoading';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './state/auth';
import { ToastProvider } from './state/toast';
import { ThemeProvider } from './state/theme';
import { Layout } from './components/ui/Layout';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { CourtDetailPage } from './pages/CourtDetailPage';
import { SportInfoPage } from './pages/SportInfoPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { MyCourtsPage } from './pages/MyCourtsPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { NotFoundPage } from './pages/NotFoundPage';

import type { UserRole } from './types';

// The map library is large, so only the pages that show a map load it.
const FinderPage = lazy(() => import('./pages/FinderPage').then(m => ({ default: m.FinderPage })));
const CreateCourtPage = lazy(() => import('./pages/CreateCourtPage').then(m => ({ default: m.CreateCourtPage })));
const EditCourtPage = lazy(() => import('./pages/EditCourtPage').then(m => ({ default: m.EditCourtPage })));

function RouteFallback() {
  return (
    <PageLoading />
  );
}

function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: UserRole[];
}) {
  const { isAuthenticated, isLoading, hasRole } = useAuth();
  const location = useLocation();

  if (isLoading) return <RouteFallback />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (requiredRole && !hasRole(requiredRole)) {
    return <Navigate to="/explore" replace />;
  }

  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <RouteFallback />;

  if (isAuthenticated) {
    const state = location.state as { from?: string | { pathname?: string } } | null;
    const from = typeof state?.from === 'string' ? state.from : state?.from?.pathname;
    return <Navigate to={from || '/explore'} replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Every route renders inside the application shell. */}
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="finder" element={<FinderPage />} />
        <Route path="sport/:sportType" element={<SportInfoPage />} />
        <Route path="court/:id" element={<CourtDetailPage />} />
        <Route path="login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
        <Route path="register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />

        {/* Protected routes */}
        <Route
          path="profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="bookings"
          element={
            <ProtectedRoute>
              <MyBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="favorites"
          element={
            <ProtectedRoute>
              <FavoritesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="my-courts"
          element={
            <ProtectedRoute requiredRole={['court_owner', 'admin']}>
              <MyCourtsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="court/create"
          element={
            <ProtectedRoute requiredRole={['court_owner', 'admin']}>
              <CreateCourtPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="court/:id/edit"
          element={
            <ProtectedRoute requiredRole={['court_owner', 'admin']}>
              <EditCourtPage />
            </ProtectedRoute>
          }
        />

        {/* 404 keeps the header, navigation, and footer. */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
