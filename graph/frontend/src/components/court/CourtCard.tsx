import { Link } from 'react-router-dom';
import type { Court } from '../../types';
import { amenityLabel, courtTypeLabel, formatCurrency, sportLabel, surfaceLabel } from '../../lib/format';

interface CourtCardProps {
  court: Court;
  variant?: 'default' | 'compact';
  onFavoriteClick?: (courtId: string) => void;
  isFavorite?: boolean;
  /** Disables the favourite control while a request is in flight. */
  favoriteBusy?: boolean;
  /** Owner actions render above the card link so they stay clickable. */
  actions?: React.ReactNode;
}

export function CourtCard({
  court,
  variant = 'default',
  onFavoriteClick,
  isFavorite,
  favoriteBusy = false,
  actions,
}: CourtCardProps) {
  const primaryImage = court.images?.[0];
  const compact = variant === 'compact';

  return (
    <article className={`court-card${compact ? ' court-card-compact' : ''}`}>
      <div className="court-card-image">
        {primaryImage ? (
          <img src={primaryImage} alt={`${court.name}`} loading="lazy" />
        ) : (
          <div className="court-card-placeholder">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2" />
              <path d="M12 3v18M3 12h18" strokeWidth="1.5" />
            </svg>
          </div>
        )}

        {actions && <div className="court-owner-actions">{actions}</div>}

        {!compact && (
          <div className="court-card-badges">
            <span className="badge badge-primary">{sportLabel(court.sportType)}</span>
            <span className="badge badge-neutral">{courtTypeLabel(court.courtType)}</span>
          </div>
        )}

        {court.isVerified && (
          <span className="court-card-verified" title="Verified Court">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <span className="visually-hidden">Verified Court</span>
          </span>
        )}

        {onFavoriteClick && (
          <button
            type="button"
            className={`court-favorite-btn${isFavorite ? ' active' : ''}`}
            onClick={() => onFavoriteClick(court.id)}
            disabled={favoriteBusy}
            aria-label={isFavorite ? `Remove ${court.name} from Favorites` : `Add ${court.name} to Favorites`}
            aria-pressed={!!isFavorite}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill={isFavorite ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        )}
      </div>

      <div className="court-card-body">
        <h3 className="court-card-title">
          <Link to={`/court/${court.id}`} className="court-card-title-link">
            {court.name}
          </Link>
        </h3>

        <div className="court-card-meta">
          <span className="court-card-location">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {court.address?.city}, {court.address?.state || court.address?.country}
          </span>
          {!compact && (
            <span className="court-card-surface">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2" />
                <path d="M12 3v18M3 12h18" strokeWidth="1.5" />
              </svg>
              {surfaceLabel(court.surface)}
            </span>
          )}
        </div>

        {compact && (
          <span className="badge badge-neutral">{sportLabel(court.sportType)}</span>
        )}

        {!compact && court.amenities && court.amenities.length > 0 && (
          <div className="court-card-amenities">
            {court.amenities.slice(0, 3).map(amenity => (
              <span key={amenity} className="amenity-tag">
                {amenityLabel(amenity)}
              </span>
            ))}
            {court.amenities.length > 3 && (
              <span className="amenity-tag more">+{court.amenities.length - 3} More</span>
            )}
          </div>
        )}

        <div className="court-card-footer">
          <span className="court-card-price">
            {!compact && <span className="court-card-price-label">From</span>}
            <span className="court-card-price-value">{formatCurrency(court.hourlyRate, court.currency)}</span>
            <span className="court-card-price-period">/hr</span>
          </span>
          <span className="court-card-rating">
            {court.averageRating ? (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 9 8.26 12 2" />
                </svg>
                <span>{court.averageRating.toFixed(1)}</span>
                <span className="court-card-review-count">({court.reviewCount || 0})</span>
              </>
            ) : (
              <span className="court-card-no-rating">No Reviews Yet</span>
            )}
          </span>
        </div>
      </div>
    </article>
  );
}
