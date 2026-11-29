import { ReactNode } from 'react';

interface SectionProps {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function Section({ title, subtitle, children, action, className = '' }: SectionProps) {
  return (
    <section className={`section ${className}`}>
      {(title || action) && (
        <div className="section-header">
          <div>
            {title && <h2 className="section-title">{title}</h2>}
            {subtitle && <p className="section-subtitle">{subtitle}</p>}
          </div>
          {action && <div className="section-action">{action}</div>}
        </div>
      )}
      <div className="section-body">{children}</div>
    </section>
  );
}