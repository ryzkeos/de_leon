import { Link } from 'react-router-dom';

interface HeroSectionProps {
  title: string;
  subtitle: string;
  primaryAction: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
}

export function HeroSection({ title, subtitle, primaryAction, secondaryAction }: HeroSectionProps) {
  return (
    <section className="hero-section">
      <div className="container">
        <div className="hero-content">
          <h1 className="hero-title">{title}</h1>
          <p className="hero-subtitle">{subtitle}</p>
          <div className="hero-actions">
            <Link to={primaryAction.href} className="btn btn-primary btn-lg">
              {primaryAction.label}
            </Link>
            {secondaryAction && (
              <Link to={secondaryAction.href} className="btn btn-outline btn-lg">
                {secondaryAction.label}
              </Link>
            )}
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-court-illustration">
            <svg viewBox="0 0 400 300" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="20" y="30" width="360" height="240" rx="8" fill="var(--color-success-soft)" stroke="var(--color-success)" strokeWidth="3"/>
              <line x1="200" y1="30" x2="200" y2="270" stroke="var(--color-success)" strokeWidth="2" strokeDasharray="10,10"/>
              <rect x="80" y="100" width="240" height="100" rx="4" fill="var(--color-success)" fillOpacity="0.1" stroke="var(--color-success)" strokeWidth="2"/>
              <circle cx="200" cy="150" r="20" stroke="var(--color-success)" strokeWidth="2" fill="none"/>
              <line x1="80" y1="150" x2="320" y2="150" stroke="var(--color-success)" strokeWidth="1" strokeDasharray="5,5"/>
              <ellipse cx="200" cy="150" rx="15" ry="8" fill="var(--color-surface)" stroke="var(--color-success)" strokeWidth="2"/>
              <rect x="50" y="100" width="10" height="100" rx="2" fill="var(--color-surface)" fillOpacity="0.3" stroke="var(--color-surface)" strokeWidth="1"/>
              <rect x="340" y="100" width="10" height="100" rx="2" fill="var(--color-surface)" fillOpacity="0.3" stroke="var(--color-surface)" strokeWidth="1"/>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}