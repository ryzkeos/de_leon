import { Link } from 'react-router-dom';
import { FiEdit2, FiExternalLink, FiMapPin, FiTrash2 } from 'react-icons/fi';
import type { Court } from '../../types';
import { courtTypeLabel, formatCurrency, sportLabel, surfaceLabel } from '../../lib/format';

interface OwnerCourtCardProps {
  court: Court;
  onDelete: (court: Court) => void;
}

export function OwnerCourtCard({ court, onDelete }: OwnerCourtCardProps) {
  const image = court.images?.[0];
  const location = [court.address?.city, court.address?.state || court.address?.country].filter(Boolean).join(', ');
  const rating = court.averageRating ? court.averageRating.toFixed(1) : 'Not Rated';

  return (
    <article className="owner-card">
      <div className="owner-card-media">
        {image ? (
          <img src={image} alt={court.name} loading="lazy" />
        ) : (
          <div className="owner-card-placeholder" aria-hidden="true">{court.name.charAt(0).toUpperCase()}</div>
        )}
        <span className={`badge ${court.isVerified ? 'badge-success' : 'badge-warning'}`}>
          {court.isVerified ? 'Verified' : 'Pending Review'}
        </span>
      </div>

      <div className="owner-card-body">
        <div className="owner-card-heading">
          <h2 className="owner-card-title" title={court.name}>{court.name}</h2>
          <p className="owner-card-location" title={location}>
            <FiMapPin size={14} aria-hidden="true" />
            <span>{location || 'Not Set'}</span>
          </p>
        </div>

        <div className="owner-card-tags">
          <span className="badge badge-primary">{sportLabel(court.sportType)}</span>
          <span className="badge badge-neutral">{courtTypeLabel(court.courtType)}</span>
          <span className="badge badge-neutral">{surfaceLabel(court.surface)}</span>
        </div>

        <dl className="owner-card-stats">
          <div>
            <dt>Rate</dt>
            <dd>{formatCurrency(court.hourlyRate, court.currency)}<small>/hr</small></dd>
          </div>
          <div>
            <dt>Rating</dt>
            <dd>{rating}</dd>
          </div>
          <div>
            <dt>Reviews</dt>
            <dd>{court.reviewCount || 0}</dd>
          </div>
        </dl>

        <div className="owner-card-actions">
          <Link to={`/court/${court.id}`} className="btn btn-outline" aria-label={`View ${court.name}`}>
            <FiExternalLink size={16} aria-hidden="true" />
            <span>View</span>
          </Link>
          <Link to={`/court/${court.id}/edit`} className="btn btn-primary" aria-label={`Edit ${court.name}`}>
            <FiEdit2 size={16} aria-hidden="true" />
            <span>Edit</span>
          </Link>
          <button type="button" className="btn btn-danger" onClick={() => onDelete(court)} aria-label={`Delete ${court.name}`}>
            <FiTrash2 size={16} aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </article>
  );
}
