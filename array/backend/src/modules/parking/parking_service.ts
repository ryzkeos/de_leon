import { query_all } from "../../infrastructure/database/database_connection";

interface AreaRow {
  level_id: number;
  level_name: string;
  level_number: number;
  level_active: number;
  area_id: number | null;
  area_name: string | null;
  vehicle_type_id: number | null;
  vehicle_type_name: string | null;
  total: number;
  available: number;
  occupied: number;
  inaccessible: number;
}

export function parking_overview() {
  const rows = query_all<AreaRow>(
    `SELECT l.id level_id, l.name level_name, l.level_number, l.is_active level_active,
            a.id area_id, a.name area_name, vt.id vehicle_type_id, vt.name vehicle_type_name,
            COUNT(s.id) total,
            COALESCE(SUM(s.status = 'available'), 0) available,
            COALESCE(SUM(s.status = 'occupied'), 0) occupied,
            COALESCE(SUM(s.status = 'inaccessible'), 0) inaccessible
     FROM levels l
     LEFT JOIN areas a ON a.level_id = l.id
     LEFT JOIN vehicle_types vt ON vt.id = a.vehicle_type_id
     LEFT JOIN slots s ON s.area_id = a.id
     GROUP BY l.id, a.id
     ORDER BY l.level_number, a.name`,
  );
  const levels = new Map<number, any>();
  for (const r of rows) {
    if (!levels.has(r.level_id)) {
      levels.set(r.level_id, {
        id: r.level_id, name: r.level_name, level_number: r.level_number, is_active: r.level_active === 1,
        total: 0, available: 0, occupied: 0, inaccessible: 0, areas: [],
      });
    }
    const level = levels.get(r.level_id);
    if (r.area_id === null) continue;
    level.areas.push({
      id: r.area_id, name: r.area_name, vehicle_type_id: r.vehicle_type_id, vehicle_type_name: r.vehicle_type_name,
      total: r.total, available: r.available, occupied: r.occupied, inaccessible: r.inaccessible,
    });
    for (const key of ["total", "available", "occupied", "inaccessible"] as const) level[key] += r[key];
  }
  const list = [...levels.values()];
  const totals = { total: 0, available: 0, occupied: 0, inaccessible: 0 };
  for (const l of list) for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += l[key];
  return { totals, levels: list };
}

interface BoardRow {
  level_id: number; level_name: string; level_number: number; level_active: number;
  area_id: number | null; area_name: string | null; vehicle_type_id: number | null; vehicle_type_name: string | null;
  slot_id: number | null; code: string | null; status: string | null; inaccessible_reason: string | null;
  ticket_id: number | null; ticket_no: string | null; plate_number: string | null; entry_at: string | null;
}

export function parking_board() {
  const rows = query_all<BoardRow>(
    `SELECT l.id level_id, l.name level_name, l.level_number, l.is_active level_active,
            a.id area_id, a.name area_name, a.vehicle_type_id, vt.name vehicle_type_name,
            s.id slot_id, s.code, s.status, s.inaccessible_reason,
            t.id ticket_id, t.ticket_no, t.plate_number, t.entry_at
     FROM levels l
     LEFT JOIN areas a ON a.level_id = l.id
     LEFT JOIN vehicle_types vt ON vt.id = a.vehicle_type_id
     LEFT JOIN slots s ON s.area_id = a.id
     LEFT JOIN tickets t ON t.slot_id = s.id AND t.status = 'active'
     ORDER BY l.level_number, a.name, s.code`,
  );
  const levels = new Map<number, any>();
  const areas = new Map<number, any>();
  for (const r of rows) {
    if (!levels.has(r.level_id)) {
      levels.set(r.level_id, { id: r.level_id, name: r.level_name, level_number: r.level_number, is_active: r.level_active === 1, areas: [] });
    }
    if (r.area_id === null) continue;
    if (!areas.has(r.area_id)) {
      const area = { id: r.area_id, name: r.area_name, vehicle_type_id: r.vehicle_type_id, vehicle_type_name: r.vehicle_type_name, slots: [] as unknown[] };
      areas.set(r.area_id, area);
      levels.get(r.level_id).areas.push(area);
    }
    if (r.slot_id === null) continue;
    areas.get(r.area_id).slots.push({
      id: r.slot_id, code: r.code, status: r.status, inaccessible_reason: r.inaccessible_reason,
      ticket_id: r.ticket_id, ticket_no: r.ticket_no, plate_number: r.plate_number, entry_at: r.entry_at,
    });
  }
  return { levels: [...levels.values()] };
}
