export const now_iso = () => new Date().toISOString();

export function add_minutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

export function pad_number(value: number, size: number): string {
  return String(value).padStart(size, "0");
}
