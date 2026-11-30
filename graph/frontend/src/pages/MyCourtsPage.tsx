import { useState, useEffect, useCallback } from 'react';
import { BalancedGrid } from '../components/ui/BalancedGrid';
import { PageLoading } from '../components/ui/PageLoading';
import { Link } from 'react-router-dom';
import { useAuth } from '../state/auth';
import { api } from '../lib/api';
import type { Court } from '../types';
import { OwnerCourtCard } from '../components/court/OwnerCourtCard';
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

  if (authLoading) return <PageLoading />;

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
          <>
            <p className="my-courts-summary" role="status">
              {courts.length} {courts.length === 1 ? 'Court' : 'Courts'} Listed
            </p>
            <BalancedGrid>
              {courts.map(court => (
                <OwnerCourtCard key={court.id} court={court} onDelete={setDeleteTarget} />
              ))}
            </BalancedGrid>
          </>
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
