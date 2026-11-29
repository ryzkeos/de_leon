import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { api } from '../lib/api';
import type { Court } from '../types';
import { CourtCard } from '../components/court/CourtCard';
import { useToast } from '../state/toast';
import { Modal } from '../components/ui/Modal';

export function MyCourtsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [courts, setCourts] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Court | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCourts = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const courtsData = await api.courts.getMyCourts();
      setCourts(courtsData || []);
    } catch {
      setFailed(true);
      setCourts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) loadCourts();
  }, [isAuthenticated, loadCourts]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.courts.delete(deleteTarget.id);
      showToast('success', 'Court Deleted', 'The Court Has Been Removed From Court Finder.');
      setDeleteTarget(null);
      loadCourts();
    } catch (error: any) {
      showToast('error', 'Deletion Failed', error?.message || 'The Court Could Not Be Deleted.');
    } finally {
      setDeleting(false);
    }
  };

  if (authLoading) return <div className="page-loading">Loading...</div>;

  return (
    <div className="my-courts-page">
      <div className="container">
        <div className="my-courts-header">
          <div>
            <h1 className="page-title">My Courts</h1>
            <p className="page-subtitle">Every Court You Have Listed.</p>
          </div>
          <Link to="/court/create" className="btn btn-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Court
          </Link>
        </div>

        {loading ? (
          <div className="court-grid" aria-busy="true">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton-card">
                <div className="skeleton skeleton-image" />
                <div className="skeleton skeleton-title" />
              </div>
            ))}
          </div>
        ) : failed ? (
          <div className="empty-state">
            <h3 className="empty-state-title">Could Not Load Your Courts</h3>
            <p className="empty-state-message">Check Your Connection and Try Again.</p>
            <button type="button" className="btn btn-primary" onClick={loadCourts}>
              Try Again
            </button>
          </div>
        ) : courts.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2" />
              <path d="M9 9h6v6H9z" />
            </svg>
            <h3 className="empty-state-title">No Courts Yet</h3>
            <p className="empty-state-message">
              You Have Not Listed Any Courts Yet. Add Your First Court and Start Taking Bookings.
            </p>
            <Link to="/court/create" className="btn btn-primary">
              Add Your First Court
            </Link>
          </div>
        ) : (
          <div className="court-grid">
            {courts.map(court => (
              <CourtCard
                key={court.id}
                court={court}
                variant="compact"
                actions={
                  <>
                    <Link
                      to={`/court/${court.id}/edit`}
                      className="btn btn-sm btn-secondary btn-icon"
                      aria-label={`Edit ${court.name}`}
                      title="Edit Court"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z" />
                      </svg>
                    </Link>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger btn-icon"
                      onClick={() => setDeleteTarget(court)}
                      aria-label={`Delete ${court.name}`}
                      title="Delete Court"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </>
                }
              />
            ))}
          </div>
        )}
      </div>

      <Modal
        open={!!deleteTarget}
        title="Delete Court"
        busy={deleting}
        onClose={() => {
          if (deleting) return;
          setDeleteTarget(null);
        }}
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Keep Court
            </button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete Court'}
            </button>
          </>
        }
      >
        <p>
          Are You Sure You Want to Delete This Court? All of Its Photos and Bookings
          Will Be Removed and This Action Cannot Be Undone.
        </p>
        {deleteTarget && (
          <div className="booking-summary">
            <h3>{deleteTarget.name}</h3>
            <p className="booking-detail">
              <strong>Location</strong>
              <span>{deleteTarget.address?.city}, {deleteTarget.address?.state || deleteTarget.address?.country}</span>
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
