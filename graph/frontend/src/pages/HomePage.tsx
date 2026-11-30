import { Link } from 'react-router-dom';
import { BalancedGrid } from '../components/ui/BalancedGrid';
import { useRequestGuard } from '../lib/use_request_guard';
import { api } from '../lib/api';
import type { Court, SportType } from '../types';
import { CourtCard } from '../components/court/CourtCard';
import { SportFilter } from '../components/sport/SportFilter';
import { HeroSection } from '../components/ui/HeroSection';
import { Section } from '../components/ui/Section';
import { useState, useEffect } from 'react';
import { FiActivity, FiTarget } from 'react-icons/fi';

const SPORTS: { type: SportType; label: string; icon: React.ReactNode }[] = [
  { type: 'tennis', label: 'Tennis', icon: <FiActivity size={24} /> },
  { type: 'basketball', label: 'Basketball', icon: <FiActivity size={24} /> },
  { type: 'football', label: 'Football', icon: <FiActivity size={24} /> },
  { type: 'volleyball', label: 'Volleyball', icon: <FiActivity size={24} /> },
  { type: 'padel', label: 'Padel', icon: <FiActivity size={24} /> },
  { type: 'badminton', label: 'Badminton', icon: <FiActivity size={24} /> },
  { type: 'pickleball', label: 'Pickleball', icon: <FiTarget size={24} /> },
  { type: 'futsal', label: 'Futsal', icon: <FiActivity size={24} /> },
  { type: 'squash', label: 'Squash', icon: <FiActivity size={24} /> },
];

export function HomePage() {
  const [featuredCourts, setFeaturedCourts] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [selectedSport, setSelectedSport] = useState<SportType | 'all'>('all');

  useEffect(() => {
    loadFeaturedCourts();
  }, [selectedSport]);

  const guard = useRequestGuard();

  const loadFeaturedCourts = async () => {
    const is_current = guard();
    setLoading(true);
    setFailed(false);
    try {
      const params: Record<string, any> = { pageSize: 6, sort: 'rating' };
      if (selectedSport !== 'all') params.sportType = selectedSport;
      const response = await api.courts.list(params);
      if (!is_current()) return;
      setFeaturedCourts(response.data);
    } catch {
      if (is_current()) setFailed(true);
    } finally {
      if (is_current()) setLoading(false);
    }
  };

  const activeSportLabel = SPORTS.find(s => s.type === selectedSport)?.label;

  return (
    <div className="home-page">
      <HeroSection
        title="Find Your Perfect Court"
        subtitle="Discover and Book Sports Courts Near You. From Tennis to Pickleball, Basketball to Badminton. Your Next Game Starts Here."
        primaryAction={{ label: 'Explore Courts', href: '/explore' }}
        secondaryAction={{ label: 'List Your Court', href: '/court/create' }}
      />

      <div className="container">
        <Section title="Popular Sports" subtitle="Filter Courts by Your Favorite Sport">
          <SportFilter
            sports={SPORTS}
            selectedSport={selectedSport}
            onSelect={setSelectedSport}
          />
        </Section>

        <Section
          title={selectedSport === 'all' ? 'Featured Courts' : activeSportLabel || 'Courts'}
          subtitle={!loading && !failed && featuredCourts.length === 0 ? 'No Courts Found Matching Your Criteria' : undefined}
          action={
            <Link to="/explore" className="btn btn-outline">
              View All Courts
            </Link>
          }
        >
          {loading && featuredCourts.length === 0 ? (
            <BalancedGrid busy>
              {[...Array(6)].map((_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton skeleton-image" />
                  <div className="skeleton skeleton-title" />
                  <div className="skeleton skeleton-line" />
                </div>
              ))}
            </BalancedGrid>
          ) : failed ? (
            <div className="empty-state">
              <h3 className="empty-state-title">Could Not Load Featured Courts</h3>
              <p className="empty-state-message">Check Your Connection and Try Again.</p>
              <button type="button" className="btn btn-primary" onClick={loadFeaturedCourts}>
                Try Again
              </button>
            </div>
          ) : featuredCourts.length === 0 ? (
            <div className="empty-state">
              <h3 className="empty-state-title">No Courts Found</h3>
              <p className="empty-state-message">
                {selectedSport === 'all'
                  ? 'No Courts Are Available at the Moment. Check Back Soon.'
                  : `No ${activeSportLabel} Courts Were Found. Try a Different Sport.`}
              </p>
              <Link to="/explore" className="btn btn-primary">
                Browse All Courts
              </Link>
            </div>
          ) : (
            <BalancedGrid busy={loading}>
              {featuredCourts.map(court => (
                <CourtCard key={court.id} court={court} />
              ))}
            </BalancedGrid>
          )}
        </Section>

        <Section title="Why Choose Court Finder?">
          <div className="features-grid">
            <FeatureCard
              icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>}
              title="Comprehensive Search"
              description="Filter by Sport, Location, Surface, Amenities, Price, and Availability. Find Exactly What You Need."
            />
            <FeatureCard
              icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>}
              title="Real-Time Availability"
              description="See Live Court Availability and Book Instantly. No More Calling Around or Waiting for Confirmations."
            />
            <FeatureCard
              icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>}
              title="Secure Booking"
              description="Book With Confidence. Secure Payments, Instant Confirmations, and Flexible Cancellation Policies."
            />
            <FeatureCard
              icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 9 8.26 12 2" /></svg>}
              title="Verified Reviews"
              description="Read Authentic Reviews From Players Like You. Photos, Ratings, and Detailed Feedback."
            />
          </div>
        </Section>

        <Section title="Ready to Play?">
          <div className="cta-card">
            <div>
              <h3 className="cta-title">List Your Court Today</h3>
              <p className="cta-message">
                Own a Sports Court? Join Thousands of Court Owners Earning Revenue by Listing on Court Finder.
              </p>
            </div>
            <Link to="/court/create" className="btn btn-primary btn-lg">
              List Your Court
            </Link>
          </div>
        </Section>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="feature-card">
      <div className="feature-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
