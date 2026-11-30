import { useState, useEffect, useCallback } from 'react';
import { BalancedGrid } from '../components/ui/BalancedGrid';
import { PageLoading } from '../components/ui/PageLoading';
import { Link } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { api } from '../lib/api';
import type { Court } from '../types';
import { CourtCard } from '../components/court/CourtCard';
import { useToast } from '../state/toast';

export function FavoritesPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [favorites, setFavorites] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await api.favorites.list();
      setFavorites(response.data || []);
    } catch {
      setFailed(true);
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) loadFavorites();
  }, [isAuthenticated, loadFavorites]);

  const removeFavorite = async (courtId: string) => {
    setRemovingId(courtId);
    try {
      await api.favorites.remove(courtId);
      setFavorites(prev => prev.filter(court => court.id !== courtId));
      showToast('success', 'Removed From Favorites', 'The Court Was Removed From Your List.');
    } catch (error: any) {
      showToast('error', 'Removal Failed', error?.message || 'The Court Could Not Be Removed.');
    } finally {
      setRemovingId(null);
    }
  };

  if (authLoading) return <PageLoading />;

  return (
    <div className="favorites-page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Favorites</h1>
            <p className="page-subtitle">Courts You Have Saved for Later.</p>
          </div>
        </div>

        {loading ? (
          <BalancedGrid busy>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton-card">
                <div className="skeleton skeleton-image" />
                <div className="skeleton skeleton-title" />
              </div>
            ))}
          </BalancedGrid>
        ) : failed ? (
          <div className="empty-state">
            <h3 className="empty-state-title">Could Not Load Your Favorites</h3>
            <p className="empty-state-message">Check Your Connection and Try Again.</p>
            <button type="button" className="btn btn-primary" onClick={loadFavorites}>
              Try Again
            </button>
          </div>
        ) : favorites.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            <h3 className="empty-state-title">No Favorites Yet</h3>
            <p className="empty-state-message">
              Start Exploring Courts and Save the Ones You Like With the Heart Icon.
            </p>
            <Link to="/explore" className="btn btn-primary">
              Explore Courts
            </Link>
          </div>
        ) : (
          <BalancedGrid>
            {favorites.map(court => (
              <CourtCard
                key={court.id}
                court={court}
                variant="compact"
                isFavorite={true}
                favoriteBusy={removingId === court.id}
                onFavoriteClick={removeFavorite}
              />
            ))}
          </BalancedGrid>
        )}
      </div>
    </div>
  );
}
