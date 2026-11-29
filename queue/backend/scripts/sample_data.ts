import { hash_password } from "../src/core/security/password.js";
import { db } from "../src/infrastructure/database/database_client.js";
import { pad_number } from "../src/shared/utils/time_utils.js";

export const SAMPLE_DOMAIN = "sample.local";
export const SAMPLE_PASSWORD = "Sample1234";
export const SAMPLE_EVENT_CODES = ["SMPMAR", "SMPRUN", "SMPWLK", "SMPTRL"];

const FIRST_NAMES = ["Alex", "Bianca", "Carlo", "Dana", "Elena", "Felix", "Grace", "Hugo", "Isla", "Jon", "Kira", "Liam", "Mina", "Noel", "Olive", "Paolo", "Queenie", "Rafael", "Sofia", "Tomas", "Uma", "Victor", "Wendy", "Yuri"];
const LAST_NAMES = ["Reyes", "Santos", "Cruz", "Garcia", "Mendoza", "Torres", "Flores", "Ramos", "Aquino", "Castro", "Bautista", "Villanueva", "Navarro", "Salazar", "Domingo", "Pascual", "Lim", "Tan", "Delos Santos", "Rivera", "Soriano", "Padilla", "Gonzales", "Fernandez"];
const SEX_CYCLE = ["female", "male", "other", "undisclosed"];

type EntryState = "claimed" | "expired" | "skipped" | "serving" | "waiting";
type TicketState = "issued" | "registered" | "joined" | "cancelled" | EntryState;

interface EventSpec {
  code: string;
  title: string;
  category: string;
  description: string;
  venue: string;
  day_offset: number;
  start: string;
  end: string;
  max_tickets: number;
  booth_count: number;
  claim_window: number;
  status: string;
  waiver: boolean;
  closed_booths: number[];
  staffed_booths: number;
  booth_names: string[];
}

const iso = (minutes_from_now: number) => new Date(Date.now() + minutes_from_now * 60_000).toISOString();
const date_only = (day_offset: number) => new Date(Date.now() + day_offset * 86_400_000).toISOString().slice(0, 10);

export function clear_samples(): void {
  const like = `%@${SAMPLE_DOMAIN}`;
  const marks = SAMPLE_EVENT_CODES.map(() => "?").join(",");
  const run = db.transaction(() => {
    const event_ids = (db.prepare(`SELECT id FROM events WHERE code IN (${marks})`).all(...SAMPLE_EVENT_CODES) as { id: number }[]).map((row) => row.id);
    const user_ids = (db.prepare("SELECT id FROM users WHERE email LIKE ?").all(like) as { id: number }[]).map((row) => row.id);
    const id_list = (ids: number[]) => (ids.length ? ids.join(",") : "NULL");
    const events = id_list(event_ids);
    const users = id_list(user_ids);
    db.exec(`DELETE FROM activity_log WHERE event_id IN (${events}) OR actor_user_id IN (${users}) OR ticket_id IN (SELECT id FROM tickets WHERE user_id IN (${users}))`);
    db.exec(`DELETE FROM queue_entries WHERE event_id IN (${events}) OR ticket_id IN (SELECT id FROM tickets WHERE user_id IN (${users}))`);
    db.exec(`DELETE FROM tickets WHERE event_id IN (${events}) OR user_id IN (${users})`);
    db.exec(`DELETE FROM booths WHERE event_id IN (${events}) OR staff_user_id IN (${users})`);
    db.exec(`DELETE FROM events WHERE id IN (${events})`);
    db.exec(`DELETE FROM sessions WHERE user_id IN (${users})`);
    db.exec(`DELETE FROM participant_profiles WHERE user_id IN (${users})`);
    db.exec(`DELETE FROM users WHERE id IN (${users})`);
    return { events: event_ids.length, users: user_ids.length };
  });
  const removed = run();
  console.log(`mockup data removed: ${removed.events} events, ${removed.users} users`);
}

export function load_samples(admin_id: number | null): { staff: string[]; participants: string[] } {
  const password_hash = hash_password(SAMPLE_PASSWORD);

  const insert_user = (first_name: string, last_name: string, email: string, role: string, phone: string): number => {
    const stamp = iso(-60 * 24 * 14);
    const result = db
      .prepare(
        `INSERT INTO users (first_name, last_name, email, phone, password_hash, role, active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .run(first_name, last_name, email, phone, password_hash, role, stamp, stamp);
    return Number(result.lastInsertRowid);
  };

  const log = (event_id: number, ticket_id: number | null, actor: number | null, action: string, detail: string | null, at: string) => {
    db.prepare("INSERT INTO activity_log (event_id, ticket_id, actor_user_id, action, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(event_id, ticket_id, actor, action, detail, at);
  };

  const staff_emails: string[] = [];
  const participant_emails: string[] = [];

  const run = db.transaction(() => {
    const staff_ids: number[] = [];
    ["Marco", "Lena", "Paulo"].forEach((first, index) => {
      const email = `staff${index + 1}@${SAMPLE_DOMAIN}`;
      staff_ids.push(insert_user(first, ["Dizon", "Evangelista", "Ocampo"][index] ?? "Staff", email, "staff", `0917000010${index}`));
      staff_emails.push(email);
    });

    const participant_ids: number[] = [];
    for (let index = 0; index < 40; index += 1) {
      const first = FIRST_NAMES[index % FIRST_NAMES.length] ?? "Sample";
      const last = LAST_NAMES[(index * 7) % LAST_NAMES.length] ?? "Person";
      const email = `p${pad_number(index + 1, 2)}@${SAMPLE_DOMAIN}`;
      const id = insert_user(first, last, email, "participant", `09171${pad_number(1000 + index, 6)}`);
      db.prepare(
        `INSERT INTO participant_profiles (user_id, birth_date, sex, address, emergency_contact_name, emergency_contact_phone, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, `${1975 + (index * 3) % 30}-${pad_number((index % 12) + 1, 2)}-${pad_number((index % 27) + 1, 2)}`, SEX_CYCLE[index % 4], `${10 + index} Sample Street, Sample City`, `${FIRST_NAMES[(index + 5) % FIRST_NAMES.length]} ${last}`, `09189${pad_number(2000 + index, 6)}`, iso(-60 * 24 * 10));
      participant_ids.push(id);
      participant_emails.push(email);
    }

    const create_event = (spec: EventSpec) => {
      const stamp = iso(-60 * 24 * 5);
      const result = db
        .prepare(
          `INSERT INTO events (code, title, category, description, venue, event_date, start_time, end_time, registration_opens_at,
             registration_closes_at, max_tickets, booth_count, claim_window_minutes, requires_waiver, waiver_text, status, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          spec.code, spec.title, spec.category, spec.description, spec.venue, date_only(spec.day_offset), spec.start, spec.end,
          iso(-60 * 24 * 5), spec.day_offset > 0 ? iso(60 * 24 * (spec.day_offset - 1)) : iso(-60 * 24),
          spec.max_tickets, spec.booth_count, spec.claim_window, spec.waiver ? 1 : 0,
          spec.waiver ? "I understand the risks of joining this event and I accept responsibility for my own safety." : null,
          spec.status, admin_id, stamp, stamp,
        );
      const event_id = Number(result.lastInsertRowid);
      const booth_ids: number[] = [];
      for (let number = 1; number <= spec.booth_count; number += 1) {
        const closed = spec.closed_booths.includes(number);
        const staff = number <= spec.staffed_booths ? staff_ids[(number - 1) % staff_ids.length] ?? null : null;
        const booth = db
          .prepare("INSERT INTO booths (event_id, number, name, status, staff_user_id) VALUES (?, ?, ?, ?, ?)")
          .run(event_id, number, spec.booth_names[number - 1] ?? `Booth ${number}`, closed ? "closed" : "open", staff);
        booth_ids.push(Number(booth.lastInsertRowid));
      }
      log(event_id, null, admin_id, "event_created", spec.title, stamp);
      return { id: event_id, booth_ids, spec };
    };

    const add_tickets = (event: ReturnType<typeof create_event>, first_participant: number, plan: TicketState[]) => {
      const open_booths = event.booth_ids.filter((_, index) => !event.spec.closed_booths.includes(index + 1));
      let booth_slot = 0;
      const queue_order: TicketState[] = ["claimed", "expired", "skipped", "serving", "waiting"];
      const finishing = plan.filter((state) => queue_order.includes(state));
      const finish_minutes = new Map<TicketState, number>([["claimed", -180], ["expired", -230], ["skipped", -60], ["serving", -12], ["waiting", -9]]);
      let queue_number = 0;
      let serving_slot = 0;
      const staff = staff_ids[0] ?? null;

      const tickets = plan.map((state, index) => ({ state, user_id: participant_ids[first_participant + index] as number, seq: index + 1 }));
      const ordered = [...tickets].sort((a, b) => queue_order.indexOf(a.state as EntryState) - queue_order.indexOf(b.state as EntryState));
      const queue_numbers = new Map<number, number>();
      for (const item of ordered) {
        if (queue_order.includes(item.state)) {
          queue_number += 1;
          queue_numbers.set(item.seq, queue_number);
        }
      }

      for (const item of tickets) {
        const created = iso(-60 * 24 * 3 + item.seq * 7);
        const registered = ["issued"].includes(item.state) ? null : iso(-60 * 24 * 2 + item.seq * 5);
        const is_finishing = queue_order.includes(item.state);
        const joined = is_finishing || item.state === "joined" ? iso(-300 + item.seq) : null;
        const base = finish_minutes.get(item.state) ?? 0;
        const finished = is_finishing ? iso(base + (queue_numbers.get(item.seq) ?? 0) * 0.5) : null;
        const ticket_status = item.state === "serving" || item.state === "waiting" || item.state === "skipped" ? "finished" : item.state === "claimed" ? "claimed" : item.state === "expired" ? "expired" : item.state;
        const number = `${event.spec.code}-${pad_number(item.seq, 4)}`;
        const result = db
          .prepare(
            `INSERT INTO tickets (event_id, user_id, number, seq, status, waiver_accepted_at, registered_at, joined_at, finished_at, claimed_at, expired_at, cancelled_at, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            event.id, item.user_id, number, item.seq, ticket_status,
            registered && event.spec.waiver ? registered : null, registered, joined, finished,
            item.state === "claimed" ? iso(base + 25) : null,
            item.state === "expired" ? iso(base + event.spec.claim_window) : null,
            item.state === "cancelled" ? iso(-60 * 24) : null, created,
          );
        const ticket_id = Number(result.lastInsertRowid);
        log(event.id, ticket_id, item.user_id, "ticket_issued", null, created);
        if (registered) log(event.id, ticket_id, item.user_id, "registration_finished", null, registered);
        if (joined) log(event.id, ticket_id, staff, "ticket_joined", null, joined);
        if (finished) log(event.id, ticket_id, staff, "ticket_finished", null, finished);
        if (item.state === "cancelled") log(event.id, ticket_id, item.user_id, "ticket_cancelled", null, iso(-60 * 24));

        if (is_finishing && finished) {
          const entry_state = item.state as EntryState;
          let booth_id: number | null = null;
          if (entry_state === "serving") {
            booth_id = open_booths[serving_slot % open_booths.length] ?? null;
            serving_slot += 1;
          } else if (entry_state === "claimed" || entry_state === "skipped") {
            booth_id = open_booths[booth_slot % open_booths.length] ?? null;
            booth_slot += 1;
          }
          const expires = iso(base + event.spec.claim_window);
          const called = entry_state === "waiting" ? null : entry_state === "serving" ? iso(-2) : iso(base + 15);
          const completed = entry_state === "claimed" ? iso(base + 25) : entry_state === "expired" ? expires : entry_state === "skipped" ? iso(base + 20) : null;
          db.prepare(
            `INSERT INTO queue_entries (event_id, ticket_id, booth_id, queue_number, status, queued_at, called_at, completed_at, expires_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          ).run(event.id, ticket_id, booth_id, queue_numbers.get(item.seq), entry_state, finished, called, completed, expires);
          log(event.id, ticket_id, staff, "ticket_queued", `queue number ${queue_numbers.get(item.seq)}`, finished);
          if (called) log(event.id, ticket_id, staff, "ticket_called", booth_id ? "booth" : null, called);
          if (entry_state === "claimed" && completed) log(event.id, ticket_id, staff, "ticket_claimed", null, completed);
          if (entry_state === "expired" && completed) log(event.id, ticket_id, null, "ticket_expired", null, completed);
          if (entry_state === "skipped" && completed) log(event.id, ticket_id, staff, "ticket_skipped", null, completed);
        }
      }
      return finishing.length;
    };

    const repeat = (state: TicketState, count: number): TicketState[] => Array.from({ length: count }, () => state);

    const marathon = create_event({
      code: "SMPMAR", title: "City Marathon 10K", category: "Marathon", description: "A 10 kilometer run through the city center with a finisher kit for everyone.",
      venue: "Riverside Park", day_offset: 0, start: "05:00", end: "12:00", max_tickets: 300, booth_count: 4, claim_window: 90,
      status: "running", waiver: true, closed_booths: [4], staffed_booths: 3,
      booth_names: ["Medal Booth", "Photo Booth", "Finisher Kit Booth", "Refreshment Booth"],
    });
    add_tickets(marathon, 0, [
      ...repeat("claimed", 6), ...repeat("serving", 2), ...repeat("waiting", 8), ...repeat("expired", 2), ...repeat("skipped", 1),
      ...repeat("joined", 5), ...repeat("registered", 4), ...repeat("issued", 2), ...repeat("cancelled", 1),
    ]);

    const night = create_event({
      code: "SMPRUN", title: "Night Fun Run", category: "Fun Run", description: "A relaxed 5 kilometer night run with glow gear at the finish.",
      venue: "Harbor Boulevard", day_offset: 7, start: "19:00", end: "22:00", max_tickets: 150, booth_count: 2, claim_window: 60,
      status: "open", waiver: false, closed_booths: [], staffed_booths: 1,
      booth_names: ["Glow Gear Booth", "Photo Booth"],
    });
    add_tickets(night, 19, [...repeat("registered", 6), ...repeat("issued", 3), ...repeat("cancelled", 1)]);

    const walk = create_event({
      code: "SMPWLK", title: "Charity Walk", category: "Walk", description: "A family walk that raises funds for the local library.",
      venue: "Town Plaza", day_offset: -1, start: "07:00", end: "11:00", max_tickets: 120, booth_count: 3, claim_window: 120,
      status: "finished", waiver: false, closed_booths: [], staffed_booths: 1,
      booth_names: ["Certificate Booth", "Photo Booth", "Souvenir Booth"],
    });
    add_tickets(walk, 4, [...repeat("claimed", 17), ...repeat("expired", 1), ...repeat("cancelled", 2)]);

    create_event({
      code: "SMPTRL", title: "Trail Challenge", category: "Trail Run", description: "A hilly trail run planned for next month.",
      venue: "Pine Ridge", day_offset: 30, start: "06:00", end: "13:00", max_tickets: 80, booth_count: 2, claim_window: 60,
      status: "draft", waiver: true, closed_booths: [], staffed_booths: 0,
      booth_names: ["Medal Booth", "Photo Booth"],
    });
  });
  run();
  return { staff: staff_emails, participants: participant_emails };
}
