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
              <rect className="court-field" x="20" y="30" width="360" height="240" rx="8"/>
              <line className="court-line court-dash" x1="200" y1="30" x2="200" y2="270"/>
              <rect className="court-zone" x="80" y="100" width="240" height="100" rx="4"/>
              <circle className="court-line" cx="200" cy="150" r="20"/>
              <line className="court-line court-line-thin court-dash-thin" x1="80" y1="150" x2="320" y2="150"/>
              <ellipse className="court-ball" cx="200" cy="150" rx="15" ry="8"/>
              <rect className="court-post" x="50" y="100" width="10" height="100" rx="2"/>
              <rect className="court-post" x="340" y="100" width="10" height="100" rx="2"/>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}