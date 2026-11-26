import { db } from "@/db";
import { activities, employees, settings, shifts, stations } from "@/db/schema";
import { asc, desc, eq, sql } from "drizzle-orm";
import { addDays, DEFAULT_WEEK, type Area, type Workspace } from "@/lib/types";

// Crea le tabelle se mancano, così l'app funziona anche su un database vuoto (es. Vercel + Neon)
// senza dover lanciare manualmente `drizzle-kit push`.
const SCHEMA_STATEMENTS = [
  `create table if not exists employees (
    id serial primary key,
    name text not null,
    role text not null,
    area text not null,
    email text not null default '',
    phone text not null default '',
    active boolean not null default true
  )`,
  `create table if not exists stations (
    id serial primary key,
    name text not null,
    area text not null
  )`,
  `create table if not exists shifts (
    id serial primary key,
    employee_id integer not null references employees(id) on delete cascade,
    date date not null,
    area text not null,
    station text not null,
    start_time text not null,
    end_time text not null,
    break_minutes integer not null default 30,
    status text not null default 'published',
    note text not null default ''
  )`,
  `create table if not exists park_settings (
    id integer primary key default 1,
    park_name text not null default 'NataleLandia',
    season text not null default '2025 / 2026',
    opening_time text not null default '10:00',
    closing_time text not null default '22:00',
    notifications boolean not null default true
  )`,
  `create table if not exists activities (
    id serial primary key,
    message text not null,
    created_at timestamptz not null default now()
  )`,
];

const globalForSeed = globalThis as typeof globalThis & { __natalelandiaReady?: Promise<void> };

export function ensureSeed(): Promise<void> {
  if (!globalForSeed.__natalelandiaReady) {
    globalForSeed.__natalelandiaReady = seedDatabase().catch(error => {
      globalForSeed.__natalelandiaReady = undefined;
      throw error;
    });
  }
  return globalForSeed.__natalelandiaReady;
}

async function seedDatabase() {
  await db.transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(428197)`);
    for (const statement of SCHEMA_STATEMENTS) await tx.execute(sql.raw(statement));
    const [existing] = await tx.select().from(settings).where(eq(settings.id, 1));
    if (existing) return;
    await tx.insert(settings).values({ id: 1 });
    await tx.insert(stations).values([
      { name: "Noleggio pattini", area: "pista" },
      { name: "Ingresso pista", area: "pista" },
      { name: "Assistenza pista", area: "pista" },
      { name: "Accoglienza", area: "casa" },
      { name: "Casa di Babbo Natale", area: "casa" },
      { name: "Laboratorio elfi", area: "casa" },
      { name: "Chiosco dolci", area: "food" },
      { name: "Cassa food", area: "food" },
      { name: "Street food", area: "food" },
    ]);
    const people: { name: string; role: string; area: Area; station: string; start: string }[] = [
      { name: "Marco Rossi", role: "Addetto pista", area: "pista", station: "Noleggio pattini", start: "10:00" },
      { name: "Giulia Bianchi", role: "Addetta pista", area: "pista", station: "Ingresso pista", start: "14:00" },
      { name: "Luca Moretti", role: "Animatore", area: "casa", station: "Casa di Babbo Natale", start: "12:00" },
      { name: "Sofia Conti", role: "Addetta accoglienza", area: "casa", station: "Accoglienza", start: "14:00" },
      { name: "Andrea Ricci", role: "Operatore food", area: "food", station: "Chiosco dolci", start: "10:00" },
      { name: "Chiara Ferrari", role: "Cassiera", area: "food", station: "Cassa food", start: "15:00" },
      { name: "Matteo Romano", role: "Addetto pista", area: "pista", station: "Assistenza pista", start: "10:00" },
      { name: "Elena Gallo", role: "Addetta pista", area: "pista", station: "Noleggio pattini", start: "14:00" },
      { name: "Davide Costa", role: "Babbo Natale", area: "casa", station: "Casa di Babbo Natale", start: "12:00" },
      { name: "Alice Fontana", role: "Animatrice", area: "casa", station: "Laboratorio elfi", start: "14:00" },
      { name: "Francesco Greco", role: "Operatore food", area: "food", station: "Street food", start: "10:00" },
      { name: "Martina Rizzo", role: "Operatrice food", area: "food", station: "Chiosco dolci", start: "15:00" },
    ];
    const created = await tx.insert(employees).values(people.map(person => ({
      name: person.name, role: person.role, area: person.area,
      email: `${person.name.toLowerCase().replace(" ", ".")}@natalelandia.it`,
      phone: "",
    }))).returning();
    const workingDays = [
      [0, 1, 2, 4, 5], [0, 2, 3, 5, 6], [0, 1, 3, 4, 5],
      [1, 2, 3, 5, 6], [0, 1, 2, 4, 6], [0, 2, 3, 4, 5],
      [1, 2, 3, 4, 6], [0, 1, 3, 5, 6], [0, 2, 3, 4, 6],
      [0, 1, 2, 5, 6], [1, 2, 3, 4, 5], [0, 1, 3, 5, 6],
    ];
    await tx.insert(shifts).values(created.flatMap((employee, index) => workingDays[index].map((day, shiftIndex) => ({
      employeeId: employee.id,
      area: employee.area,
      date: addDays(DEFAULT_WEEK, day),
      station: people[index].station,
      startTime: people[index].start,
      endTime: `${String(Number(people[index].start.slice(0, 2)) + 6).padStart(2, "0")}:00`,
      breakMinutes: 30,
      status: (index % 3 === 0 && shiftIndex === 4 ? "draft" : "published") as "draft" | "published",
      note: "",
    }))));
    await tx.insert(activities).values([
      { message: "Benvenuta nel workspace di NataleLandia. La stagione può iniziare!" },
      { message: "Il calendario del 15–21 dicembre è pronto: 60 turni in 3 aree." },
    ]);
  });
}

export async function getWorkspace(): Promise<Workspace> {
  await ensureSeed();
  const [allEmployees, allShifts, allStations, allSettings, allActivities] = await Promise.all([
    db.select().from(employees).orderBy(asc(employees.id)),
    db.select().from(shifts).orderBy(asc(shifts.date), asc(shifts.startTime)),
    db.select().from(stations).orderBy(asc(stations.id)),
    db.select().from(settings).where(eq(settings.id, 1)),
    db.select().from(activities).orderBy(desc(activities.id)).limit(15),
  ]);
  return { employees: allEmployees, shifts: allShifts, stations: allStations, settings: allSettings[0], activities: allActivities };
}
