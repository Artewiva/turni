import { db } from "@/db";
import { activities, employees, settings, shifts, stations } from "@/db/schema";
import { AREA_KEYS, AREAS, minutes, type Area } from "@/lib/types";
import { ensureSeed, getWorkspace } from "@/lib/workspace";
import { and, eq, gte, lt, lte, ne, sql } from "drizzle-orm";

type Context = { params: Promise<{ entity: string }> };
type Body = Record<string, unknown>;
class InputError extends Error {
  constructor(message: string, public status = 422) { super(message); }
}
function text(body: Body, key: string, required = true, max = 200): string {
  const value = body[key];
  if (value == null && !required) return "";
  if (typeof value !== "string" || value.trim().length > max || (required && !value.trim())) {
    throw new InputError(`Il campo ${key} non è valido.`);
  }
  return value.trim();
}
function areaOf(body: Body): Area {
  if (!AREA_KEYS.includes(body.area as Area)) throw new InputError("Seleziona un’area valida.");
  return body.area as Area;
}
function idOf(value: unknown): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new InputError("Identificativo non valido.");
  return id;
}
function dateOf(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(new Date(value).getTime()) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new InputError("Scegli una data valida.");
  }
  return value;
}
function timeOf(value: unknown): string {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new InputError("Inserisci un orario valido.");
  return value;
}
async function log(message: string) { await db.insert(activities).values({ message }); }

async function handle(request: Request, context: Context) {
  try {
    const { entity } = await context.params;
    const method = request.method;
    let body: Body;
    try { body = await request.json(); } catch { throw new InputError("Richiesta non valida.", 400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new InputError("Richiesta non valida.", 400);
    await ensureSeed();

    if (entity === "shifts") {
      if (method === "PATCH") {
        const from = dateOf(body.from);
        const to = dateOf(body.to);
        if (from > to) throw new InputError("Intervallo di date non valido.");
        const updated = await db.update(shifts).set({ status: "published" }).where(and(gte(shifts.date, from), lte(shifts.date, to), eq(shifts.status, "draft"))).returning();
        await log(`${updated.length} turni in bozza sono stati pubblicati.`);
      } else if (method === "DELETE") {
        const removed = await db.delete(shifts).where(eq(shifts.id, idOf(body.id))).returning();
        if (!removed.length) throw new InputError("Turno non trovato.", 404);
        await log(`Turno del ${removed[0].date.split("-").reverse().join("/")} eliminato.`);
      } else if (method === "POST" || method === "PUT") {
        const employeeId = idOf(body.employeeId);
        const area = areaOf(body);
        const date = dateOf(body.date);
        const startTime = timeOf(body.startTime);
        const endTime = timeOf(body.endTime);
        const breakMinutes = Number(body.breakMinutes ?? 0);
        if (minutes(endTime) <= minutes(startTime)) throw new InputError("L’uscita deve essere successiva all’entrata, nello stesso giorno.");
        if (!Number.isInteger(breakMinutes) || breakMinutes < 0 || breakMinutes >= minutes(endTime) - minutes(startTime)) throw new InputError("La pausa deve essere inferiore alla durata del turno.");
        const station = text(body, "station");
        const [employee] = await db.select().from(employees).where(eq(employees.id, employeeId));
        if (!employee || !employee.active) throw new InputError("Il dipendente selezionato non è disponibile.");
        if (employee.area !== area) throw new InputError("Il dipendente non appartiene all’area selezionata.");
        const [validStation] = await db.select().from(stations).where(and(eq(stations.name, station), eq(stations.area, area)));
        if (!validStation) throw new InputError("Seleziona una postazione dell’area scelta.");
        if (body.status !== "published" && body.status !== "draft") throw new InputError("Stato del turno non valido.");
        const values = { employeeId, area, date, station, startTime, endTime, breakMinutes, status: body.status as "published" | "draft", note: text(body, "note", false, 1500) };
        const editingId = method === "PUT" ? idOf(body.id) : null;
        await db.transaction(async tx => {
          await tx.execute(sql`select pg_advisory_xact_lock(${employeeId})`);
          const conflicts = await tx.select().from(shifts).where(and(
            eq(shifts.employeeId, employeeId), eq(shifts.date, date),
            lt(shifts.startTime, endTime), sql`${shifts.endTime} > ${startTime}`,
            editingId ? ne(shifts.id, editingId) : undefined,
          ));
          if (conflicts.length) throw new InputError(`${employee.name} ha già un turno dalle ${conflicts[0].startTime} alle ${conflicts[0].endTime}. Scegli un orario diverso.`, 409);
          if (editingId) {
            const updated = await tx.update(shifts).set(values).where(eq(shifts.id, editingId)).returning();
            if (!updated.length) throw new InputError("Turno non trovato.", 404);
          } else await tx.insert(shifts).values(values);
        });
        await log(`${method === "PUT" ? "Aggiornato" : "Creato"} un turno per ${employee.name} · ${AREAS[area].label}.`);
      } else throw new InputError("Operazione non supportata.", 405);
    } else if (entity === "employees") {
      if (method === "DELETE") {
        const removed = await db.delete(employees).where(eq(employees.id, idOf(body.id))).returning();
        if (!removed.length) throw new InputError("Dipendente non trovato.", 404);
        await log(`${removed[0].name} è stato rimosso dal team, insieme ai suoi turni.`);
      } else if (method === "POST" || method === "PUT") {
        const name = text(body, "name", true, 100);
        const role = text(body, "role", true, 100);
        const area = areaOf(body);
        const email = text(body, "email", false, 150);
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError("Indirizzo email non valido.");
        const phone = text(body, "phone", false, 30);
        if (method === "PUT") {
          const id = idOf(body.id);
          const existingShifts = await db.select({ id: shifts.id }).from(shifts).where(and(eq(shifts.employeeId, id), ne(shifts.area, area))).limit(1);
          if (existingShifts.length) throw new InputError("Prima di cambiare area, elimina i turni assegnati nell’area precedente.");
          const updated = await db.update(employees).set({ name, role, area, email, phone }).where(eq(employees.id, id)).returning();
          if (!updated.length) throw new InputError("Dipendente non trovato.", 404);
        } else await db.insert(employees).values({ name, role, area, email, phone });
        await log(`${name}: ${method === "PUT" ? "profilo aggiornato" : "nuovo membro del team"}.`);
      } else throw new InputError("Operazione non supportata.", 405);
    } else if (entity === "stations") {
      if (method === "DELETE") {
        const id = idOf(body.id);
        const [station] = await db.select().from(stations).where(eq(stations.id, id));
        if (!station) throw new InputError("Postazione non trovata.", 404);
        const assigned = await db.select({ id: shifts.id }).from(shifts).where(and(eq(shifts.station, station.name), eq(shifts.area, station.area))).limit(1);
        if (assigned.length) throw new InputError("Questa postazione ha turni assegnati. Sposta o elimina i turni prima di rimuoverla.", 409);
        await db.delete(stations).where(eq(stations.id, id));
        await log(`Postazione ${station.name} rimossa.`);
      } else if (method === "POST") {
        const name = text(body, "name", true, 100);
        const area = areaOf(body);
        const existing = await db.select().from(stations).where(and(eq(stations.name, name), eq(stations.area, area)));
        if (existing.length) throw new InputError("Questa postazione esiste già nell’area.", 409);
        await db.insert(stations).values({ name, area });
        await log(`Nuova postazione in ${AREAS[area].label}: ${name}.`);
      } else throw new InputError("Operazione non supportata.", 405);
    } else if (entity === "settings" && method === "PUT") {
      const openingTime = timeOf(body.openingTime);
      const closingTime = timeOf(body.closingTime);
      if (minutes(openingTime) >= minutes(closingTime)) throw new InputError("La chiusura deve essere successiva all’apertura.");
      await db.update(settings).set({
        parkName: text(body, "parkName", true, 80), season: text(body, "season", true, 30),
        openingTime, closingTime, notifications: Boolean(body.notifications),
      }).where(eq(settings.id, 1));
      await log("Le impostazioni del parco sono state aggiornate.");
    } else throw new InputError("Risorsa non trovata.", 404);

    return Response.json(await getWorkspace());
  } catch (error) {
    if (error instanceof InputError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Workspace update failed", error);
    return Response.json({ error: "Non è stato possibile salvare. Riprova tra qualche istante." }, { status: 500 });
  }
}

export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
export const PATCH = handle;
