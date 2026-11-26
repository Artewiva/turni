import { boolean, date, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  area: text("area", { enum: ["pista", "casa", "food"] }).notNull(),
  email: text("email").notNull().default(""),
  phone: text("phone").notNull().default(""),
  active: boolean("active").notNull().default(true),
});

export const stations = pgTable("stations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  area: text("area", { enum: ["pista", "casa", "food"] }).notNull(),
});

export const shifts = pgTable("shifts", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  area: text("area", { enum: ["pista", "casa", "food"] }).notNull(),
  station: text("station").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  breakMinutes: integer("break_minutes").notNull().default(30),
  status: text("status", { enum: ["draft", "published"] }).notNull().default("published"),
  note: text("note").notNull().default(""),
});

export const settings = pgTable("park_settings", {
  id: integer("id").primaryKey().default(1),
  parkName: text("park_name").notNull().default("NataleLandia"),
  season: text("season").notNull().default("2025 / 2026"),
  openingTime: text("opening_time").notNull().default("10:00"),
  closingTime: text("closing_time").notNull().default("22:00"),
  notifications: boolean("notifications").notNull().default(true),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
});
