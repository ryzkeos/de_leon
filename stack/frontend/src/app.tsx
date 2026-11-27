import { Navigate, Route, Routes } from 'react-router-dom';
import { BrowseLayout } from './components/browse_layout';
import { AuthPage } from './pages/auth_page';
import { CoverPage } from './pages/cover_page';
import { NotFoundPage } from './pages/not_found_page';
import { SearchPage } from './pages/search_page';
import { PlayerPage } from './pages/player_page';
import { SportPage } from './pages/sport_page';
import { SportsPage } from './pages/sports_page';
import { TeamPage } from './pages/team_page';
import { UsersPage } from './pages/users_page';
import { ProfilePage } from './pages/profile_page';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<CoverPage />} />
      <Route element={<BrowseLayout />}>
        <Route path="browse" element={<SportsPage />} />
        <Route path="sports/:sport_id" element={<SportPage />} />
        <Route path="teams/:team_id" element={<TeamPage />} />
        <Route path="players/:player_id" element={<PlayerPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="signup" element={<AuthPage mode="signup" />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="admin" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
