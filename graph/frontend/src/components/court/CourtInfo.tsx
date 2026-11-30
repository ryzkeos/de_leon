import type { Court } from '../../types';
import { BalancedGrid } from '../ui/BalancedGrid';
import { Section } from '../ui/Section';
import { courtTypeLabel, formatCurrency, sportLabel, surfaceLabel } from '../../lib/format';

interface CourtInfoProps {
  court: Court;
}

export function CourtInfo({ court }: CourtInfoProps) {
  return (
    <Section title="Court Details">
      <BalancedGrid className="court-info-grid" minRem={12} gapRem={0.75}>
        <InfoItem label="Sport" value={sportLabel(court.sportType)} />
        <InfoItem label="Court Type" value={courtTypeLabel(court.courtType)} />
        <InfoItem label="Surface" value={surfaceLabel(court.surface)} />
        <InfoItem label="Hourly Rate" value={`${formatCurrency(court.hourlyRate, court.currency)} / Hour`} />
        <InfoItem label="Verification" value={court.isVerified ? 'Verified Court' : 'Not Verified'} />
      </BalancedGrid>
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
