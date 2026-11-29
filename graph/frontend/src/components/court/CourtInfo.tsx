import type { Court } from '../../types';
import { Section } from '../ui/Section';
import { courtTypeLabel, formatCurrency, sportLabel, surfaceLabel } from '../../lib/format';

interface CourtInfoProps {
  court: Court;
}

export function CourtInfo({ court }: CourtInfoProps) {
  return (
    <Section title="Court Details">
      <div className="court-info-grid">
        <InfoItem label="Sport" value={sportLabel(court.sportType)} />
        <InfoItem label="Court Type" value={courtTypeLabel(court.courtType)} />
        <InfoItem label="Surface" value={surfaceLabel(court.surface)} />
        <InfoItem label="Hourly Rate" value={`${formatCurrency(court.hourlyRate, court.currency)} / Hour`} />
        <InfoItem label="Verification" value={court.isVerified ? 'Verified Court' : 'Not Verified'} />
      </div>
    </Section>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="info-item">
      <span className="info-label">{label}</span>
      <span className="info-value">{value}</span>
    </div>
  );
}
