export interface RateCard {
  base_minutes: number;
  base_fee_cents: number;
  extra_hour_fee_cents: number;
  daily_max_cents: number;
  grace_minutes: number;
  lost_ticket_fee_cents: number;
}

const MINUTES_PER_DAY = 1440;

export function duration_minutes(entry_iso: string, exit_iso: string): number {
  const diff = new Date(exit_iso).getTime() - new Date(entry_iso).getTime();
  return Math.max(1, Math.ceil(diff / 60000));
}

function fee_for_span(minutes: number, rate: RateCard): number {
  if (minutes <= rate.base_minutes) return rate.base_fee_cents;
  const extra_hours = Math.ceil((minutes - rate.base_minutes) / 60);
  return rate.base_fee_cents + extra_hours * rate.extra_hour_fee_cents;
}

export function parking_fee(minutes: number, rate: RateCard): number {
  if (minutes <= rate.grace_minutes) return 0;
  const full_days = Math.floor(minutes / MINUTES_PER_DAY);
  const rest = minutes - full_days * MINUTES_PER_DAY;
  const rest_fee = rest > 0 ? Math.min(fee_for_span(rest, rate), rate.daily_max_cents) : 0;
  return full_days * rate.daily_max_cents + rest_fee;
}
