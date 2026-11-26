import type { activities, employees, settings, shifts, stations } from "@/db/schema";

export type Employee = typeof employees.$inferSelect;
export type Shift = typeof shifts.$inferSelect;
export type Station = typeof stations.$inferSelect;
export type Settings = typeof settings.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type Area = "pista" | "casa" | "food";
export type Workspace = {
  employees: Employee[];
  shifts: Shift[];
  stations: Station[];
  settings: Settings;
  activities: Activity[];
};

export const AREAS: Record<Area, { label: string; description: string; short: string }> = {
  pista: { label: "Pista", description: "Un mondo di divertimento sul ghiaccio", short: "Pista di pattinaggio" },
  casa: { label: "Casa Babbo Natale", description: "Dove i desideri incontrano la magia", short: "Casa Babbo Natale" },
  food: { label: "Food", description: "Il gusto speciale delle feste", short: "Area ristorazione" },
};
export const AREA_KEYS: Area[] = ["pista", "casa", "food"];
export const DEFAULT_WEEK = "2025-12-15";
export const DAYS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

export function addDays(value: string, days: number) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function startOfWeek(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  return addDays(value, -((date.getUTCDay() + 6) % 7));
}
export function weekDates(value: string) {
  return Array.from({ length: 7 }, (_, i) => addDays(value, i));
}
export function minutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}
export function shiftHours(shift: Pick<Shift, "startTime" | "endTime" | "breakMinutes">) {
  return Math.max(0, (minutes(shift.endTime) - minutes(shift.startTime) - shift.breakMinutes) / 60);
}
export function duration(hours: number) {
  const total = Math.round(hours * 60);
  return `${Math.floor(total / 60)}h${total % 60 ? ` ${total % 60}m` : ""}`;
}
export function initials(name: string) {
  return name.trim().split(/\s+/).map(part => part[0]).slice(0, 2).join("").toUpperCase();
}
export function formatDate(value: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString("it-IT", { ...options, timeZone: "UTC" });
}
export function formatWeek(value: string) {
  const end = addDays(value, 6);
  if (value.slice(0, 7) === end.slice(0, 7)) {
    return `${Number(value.slice(8))} – ${formatDate(end)}`;
  }
  return `${formatDate(value, { day: "numeric", month: "short" })} – ${formatDate(end)}`;
}
export function weekNumber(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date.getTime() - start.getTime()) / 86400000) + 1) / 7);
}
