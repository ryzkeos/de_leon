import { useParams, Link } from 'react-router-dom';
import { BalancedGrid } from '../components/ui/BalancedGrid';
import { PageLoading } from '../components/ui/PageLoading';
import { useRequestGuard } from '../lib/use_request_guard';
import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import type { SportInfo, Court } from '../types';
import { CourtCard } from '../components/court/CourtCard';
import { Section } from '../components/ui/Section';
import { sportLabel } from '../lib/format';

const SPORT_ICONS: Record<string, React.ReactNode> = {
  tennis: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M5 7c4 2 6 6 6 10M19 7c-4 2-6 6-6 10M3 12h18" />
    </svg>
  ),
  basketball: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v18M3 12h18M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8" />
    </svg>
  ),
  football: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m12 7 4 3-1.5 4.5h-5L8 10z" />
      <path d="M12 7V4M16 10l3-1M14.5 14.5 16 18M9.5 14.5 8 18M8 10 5 9" />
    </svg>
  ),
  volleyball: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3c3 3 3 15 0 18M3 12h18M5.6 5.6c4 3 8.8 3 12.8 0" />
    </svg>
  ),
  default: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 4 9 15 15 0 0 1-4 9 15 15 0 0 1-4-9 15 15 0 0 1 4-9z" />
    </svg>
  ),
};

export function SportInfoPage() {
  const { sportType } = useParams<{ sportType: string }>();
  const [sport, setSport] = useState<SportInfo | null>(null);
  const [courts, setCourts] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [courtsLoading, setCourtsLoading] = useState(true);

  const guard = useRequestGuard();

  const loadSport = useCallback(async () => {
    const is_current = guard();
    setLoading(true);
    setFailed(false);
    try {
      const data = await api.sports.get(sportType!);
      if (!is_current()) return;
      setSport(data);
    } catch {
      if (!is_current()) return;
      setFailed(true);
      setSport(null);
    } finally {
      if (is_current()) setLoading(false);
    }
  }, [sportType, guard]);

  useEffect(() => {
    loadSport();
  }, [loadSport]);

  const courts_guard = useRequestGuard();

  const loadCourts = useCallback(async () => {
    const is_current = courts_guard();
    setCourtsLoading(true);
    try {
      const response = await api.courts.list({ sportType, pageSize: 8, sort: 'rating' });
      if (is_current()) setCourts(response.data || []);
    } catch {
      if (is_current()) setCourts([]);
    } finally {
      if (is_current()) setCourtsLoading(false);
    }
  }, [sportType, courts_guard]);

  useEffect(() => {
    loadCourts();
  }, [loadCourts]);

  if (loading) {
    return <PageLoading className="sport-info-loading" />;
  }

  if (failed || !sport) {
    return (
      <div className="sport-info-not-found">
        <h1 className="not-found-code">404</h1>
        <h2 className="page-title">Sport Not Found</h2>
        <p>That Sport Is Not Available on Court Finder.</p>
        <Link to="/explore" className="btn btn-primary">
          Explore Courts
        </Link>
      </div>
    );
  }

  const icon = SPORT_ICONS[sportType!] || SPORT_ICONS.default;
  const label = sportLabel(sportType!);

  return (
    <div className="sport-info-page">
      <div className="container">
        <header className="sport-header">
          <Link to="/explore" className="back-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back to Explore
          </Link>
          <div className="sport-header-content">
            <div className="sport-icon-large">{icon}</div>
            <div>
              <h1>{label}</h1>
              <p className="sport-description">{sport.description}</p>
            </div>
          </div>
        </header>

        <Section title="About This Sport" subtitle="The Basics at a Glance">
          <div className="sport-info-grid">
            {sport.playersPerTeam !== undefined && sport.playersPerTeam !== null && (
              <InfoCard
                title="Players per Team"
                value={String(sport.playersPerTeam)}
                icon={
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-4-4h-3.5" />
                    <circle cx="15" cy="7" r="4" />
                  </svg>
                }
              />
            )}
            <InfoCard
              title="Court Dimensions"
              value={`${sport.courtDimensions.length} × ${sport.courtDimensions.width} ${sport.courtDimensions.unit}`}
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                </svg>
              }
            />
            <InfoCard
              title="Governing Body"
              value={sport.governingBody}
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              }
            />
            {sport.olympicSince && (
              <InfoCard
                title="Olympic Since"
                value={String(sport.olympicSince)}
                icon={
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 12l2 2 4-4" />
                  </svg>
                }
              />
            )}
          </div>
        </Section>

        {sport.equipment.length > 0 && (
          <Section title="Equipment Needed">
            <ul className="equipment-list">
              {sport.equipment.map(item => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Section>
        )}

        {sport.rules && (
          <Section title="Basic Rules">
            <div className="rules-content">{sport.rules}</div>
          </Section>
        )}

        {sport.popularCountries.length > 0 && (
          <Section title="Popular Countries" subtitle="Where This Sport Is Most Played">
            <div className="countries-tags">
              {sport.popularCountries.map(country => (
                <span key={country} className="country-tag">{country}</span>
              ))}
            </div>
          </Section>
        )}

        <Section
          title={`Find ${label} Courts Near You`}
          action={<Link to="/explore" className="btn btn-outline">View All Courts</Link>}
        >
          {courtsLoading ? (
            <BalancedGrid busy>
              {[...Array(4)].map((_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton skeleton-image" />
                  <div className="skeleton skeleton-title" />
                </div>
              ))}
            </BalancedGrid>
          ) : courts.length === 0 ? (
            <div className="empty-state">
              <h3 className="empty-state-title">No {label} Courts Found</h3>
              <p className="empty-state-message">
                No {label} Courts Are Listed Yet. Browse All Courts to Find Another Sport.
              </p>
              <Link to="/explore" className="btn btn-primary">
                Browse All Courts
              </Link>
            </div>
          ) : (
            <BalancedGrid>
              {courts.map(court => (
                <CourtCard key={court.id} court={court} />
              ))}
            </BalancedGrid>
          )}
        </Section>
      </div>
    </div>
  );
}

function InfoCard({ title, value, icon }: { title: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="info-card">
      <div className="info-card-icon">{icon}</div>
      <div className="info-card-value">{value}</div>
      <div className="info-card-title">{title}</div>
    </div>
  );
}
