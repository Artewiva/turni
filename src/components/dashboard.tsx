"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CalendarCheck2, CalendarDays, ChartNoAxesCombined, Check, ChevronDown, ChevronRight, ChevronsUpDown, CircleCheck, CircleHelp, Clock3, Coffee, Download, House, LayoutDashboard, MapPinned, Menu, Plus, Settings2, ShieldCheck, Snowflake, UsersRound, X } from "lucide-react";
import { DEFAULT_WEEK, addDays, initials, shiftHours, type Area, type Employee, type Shift, type Workspace } from "@/lib/types";
import { Avatar, BrandMark, WinterScene } from "@/components/ui";
import { EmployeeForm, ExportModal, HelpModal, SettingsForm, ShiftForm, StationForm, type Mutate } from "@/components/forms";
import Schedule from "@/components/calendar";
import { AreasView, EmployeesView, OverviewView, ReportsView } from "@/components/views";

type Page = "overview" | "schedule" | "employees" | "areas" | "reports";
type Dialog = { type: "shift"; initial: Partial<Shift> } | { type: "employee"; initial?: Employee } | { type: "station"; area?: Area } | { type: "settings" | "export" | "help" } | null;
const TITLES: Record<Page, { title: string; description: string; crumb: string }> = {
  overview: { title: "Buongiorno, Giulia.", description: "Un nuovo giorno per creare qualcosa di speciale, insieme.", crumb: "Panoramica" },
  schedule: { title: "Pianificazione turni", description: "Ogni persona al posto giusto. La magia inizia da qui.", crumb: "Pianificazione turni" },
  employees: { title: "Il tuo team", description: "Le persone che rendono speciale ogni giornata a NataleLandia.", crumb: "Dipendenti" },
  areas: { title: "Aree e postazioni", description: "Tre mondi di magia, un’organizzazione che li unisce.", crumb: "Aree e postazioni" },
  reports: { title: "Report e statistiche", description: "Uno sguardo d’insieme per pianificare una stagione straordinaria.", crumb: "Report e statistiche" },
};
const NAVIGATION = [
  { id: "overview" as Page, label: "Panoramica", icon: LayoutDashboard },
  { id: "schedule" as Page, label: "Pianificazione turni", icon: CalendarDays },
  { id: "employees" as Page, label: "Dipendenti", icon: UsersRound },
  { id: "areas" as Page, label: "Aree e postazioni", icon: MapPinned },
];

function Metrics({ data, week }: { data: Workspace; week: string }) {
  const shifts = data.shifts.filter(s => s.date >= week && s.date <= addDays(week, 6));
  const published = shifts.filter(s => s.status === "published").length;
  const team = new Set(shifts.map(s => s.employeeId)).size;
  const totalHours = shifts.reduce((sum, s) => sum + shiftHours(s), 0);
  const covered = new Set(shifts.map(s => `${s.area}-${s.date}`)).size;
  const coverage = Math.round(covered / 21 * 100);
  return <div className="metrics-grid">
    <section className="metric-card"><div className="metric-top"><span>Turni programmati</span><span className="metric-icon mint"><CalendarCheck2 size={18} /></span></div><div className="metric-value">{shifts.length}<span className="metric-context">questa settimana</span></div><div className="metric-bottom"><span className="positive"><CircleCheck size={12} />{published} pubblicati</span><span className="metric-divider">·</span><span>{shifts.length - published} in bozza</span></div></section>
    <section className="metric-card"><div className="metric-top"><span>Dipendenti in turno</span><span className="metric-icon blue"><UsersRound size={18} /></span></div><div className="metric-value">{team}<span className="metric-context">persone</span></div><div className="metric-bottom"><span className="mini-avatars">{data.employees.filter(employee => shifts.some(shift => shift.employeeId === employee.id)).slice(0, 3).map(employee => <i key={employee.id}>{initials(employee.name)}</i>)}</span><span>su {data.employees.length} membri del team</span></div></section>
    <section className="metric-card"><div className="metric-top"><span>Ore pianificate</span><span className="metric-icon lilac"><Clock3 size={18} /></span></div><div className="metric-value">{Number(totalHours.toFixed(1)).toLocaleString("it-IT")}<span className="metric-unit">h</span></div><div className="metric-bottom"><Coffee size={12} /><span>Pause escluse dal totale</span></div></section>
    <section className="metric-card"><div className="metric-top"><span>Copertura aree</span><span className="metric-icon peach"><ShieldCheck size={18} /></span></div><div className="metric-value">{coverage}<span className="metric-unit percent">%</span><div className="coverage-mini" title={`${covered} combinazioni area/giorno coperte su 21`}><span style={{ width: `${coverage}%` }} /></div></div><div className={`metric-bottom ${coverage === 100 ? "positive" : ""}`}><Check size={13} /><span>{coverage === 100 ? "Tutte le aree coperte" : `${covered} giorni-area pianificati su 21`}</span></div></section>
  </div>;
}

export default function Dashboard({ initialData }: { initialData: Workspace }) {
  const [data, setData] = useState(initialData);
  const [page, setPage] = useState<Page>("schedule");
  const [week, setWeek] = useState(DEFAULT_WEEK);
  const [area, setArea] = useState<Area | "all">("all");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [seenActivity, setSeenActivity] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const closeDialog = useCallback(() => setDialog(null), []);
  useEffect(() => { try { setSeenActivity(Number(localStorage.getItem("natalelandia-seen-activity") || 0)); } catch { /* Private browsers may disable storage. */ } }, []);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(null), 4500); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    const outside = (event: MouseEvent) => { if (!notificationRef.current?.contains(event.target as Node)) setNotificationOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setMobileOpen(false); setNotificationOpen(false); } };
    document.addEventListener("mousedown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", outside); document.removeEventListener("keydown", escape); };
  }, []);
  const mutate: Mutate = async (entity, method, body, message) => {
    const response = await fetch(`/api/manage/${entity}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Impossibile completare l’operazione.");
    setData(result as Workspace); setToast(message);
  };
  function navigate(next: Page, nextArea?: Area) { setPage(next); setMobileOpen(false); if (nextArea) setArea(nextArea); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function notifications() {
    setNotificationOpen(value => !value);
    const latest = data.activities[0]?.id || 0; setSeenActivity(latest);
    try { localStorage.setItem("natalelandia-seen-activity", String(latest)); } catch { /* Read state still works for this session. */ }
  }
  const unread = data.settings.notifications && (data.activities[0]?.id || 0) > seenActivity;
  const newShift = (initial: Partial<Shift> = {}) => setDialog({ type: "shift", initial: { date: week, area: area === "all" ? "pista" : area, ...initial } });
  const editShift = (shift: Shift) => setDialog({ type: "shift", initial: shift });
  const editEmployee = (employee: Employee) => setDialog({ type: "employee", initial: employee });

  return <div className="app-shell">
    {mobileOpen && <div className="sidebar-scrim" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? "is-open" : ""}`}>
      <button className="brand" onClick={() => navigate("overview")} aria-label="NataleLandia, vai alla panoramica"><BrandMark /><span><strong>NATALELANDIA</strong><small>IL PARCO DEL NATALE</small></span></button>
      <button className="sidebar-workspace" onClick={() => setDialog({ type: "settings" })} aria-label="Impostazioni del workspace"><span className="workspace-square"><Snowflake size={16} /></span><span>Gestione del parco<small>Il tuo spazio di lavoro</small></span><ChevronDown size={13} /></button>
      <nav className="main-navigation" aria-label="Navigazione principale"><span className="nav-label">WORKSPACE</span>{NAVIGATION.map(item => <button key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => navigate(item.id)} aria-current={page === item.id ? "page" : undefined}><item.icon size={18} strokeWidth={1.7} /><span>{item.label}</span>{item.id === "employees" && <span className="nav-count">{data.employees.length}</span>}{page === item.id && <span className="nav-active-dot" />}</button>)}<span className="nav-label tools-label">STRUMENTI</span><button className={`nav-item ${page === "reports" ? "active" : ""}`} onClick={() => navigate("reports")} aria-current={page === "reports" ? "page" : undefined}><ChartNoAxesCombined size={18} strokeWidth={1.7} /><span>Report e statistiche</span></button><button className="nav-item" onClick={() => setDialog({ type: "settings" })}><Settings2 size={18} strokeWidth={1.7} /><span>Impostazioni</span></button></nav>
      <div className="sidebar-bottom"><div className="season-card"><div><span className="season-card-eyebrow">IL NOSTRO NATALE</span><h3>Insieme, facciamo magia.</h3><p>Stagione {data.settings.season}</p></div><WinterScene /></div><button className="support-button" onClick={() => setDialog({ type: "help" })}><CircleHelp size={17} strokeWidth={1.6} /><span>Centro assistenza</span><ChevronRight size={14} /></button><button className="side-profile" onClick={() => setDialog({ type: "settings" })} aria-label="Apri impostazioni del workspace"><Avatar name="Giulia Rossi" /><span><strong>Giulia Rossi</strong><small>Amministratrice</small></span><ChevronsUpDown size={14} /></button></div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><div className="breadcrumb"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Apri navigazione"><Menu size={21} /></button><House size={15} strokeWidth={1.6} className="breadcrumb-home" /><span>Workspace</span><ChevronRight size={13} /><strong>{TITLES[page].crumb}</strong></div><div className="topbar-actions"><button className="season-selector" onClick={() => setDialog({ type: "settings" })} title="Impostazioni della stagione"><span className="live-dot" /><span>Stagione {data.settings.season}</span><ChevronDown size={13} /></button><span className="topbar-divider" /><div ref={notificationRef} className="notification-anchor"><button className={`notification-button icon-button ${notificationOpen ? "is-active" : ""}`} aria-label="Apri notifiche" aria-expanded={notificationOpen} onClick={notifications}><Bell size={18} strokeWidth={1.7} />{unread && <span className="notification-dot" />}</button>{notificationOpen && <div className="popover notifications-panel"><div className="notifications-heading"><div><h3>Il diario del parco</h3><p>Le ultime novità del workspace.</p></div><button className="icon-button" onClick={() => setNotificationOpen(false)} aria-label="Chiudi notifiche"><X size={17} /></button></div>{data.settings.notifications ? <div className="notifications-list">{data.activities.length ? data.activities.map(activity => <div key={activity.id} className="notification-item"><span><CalendarCheck2 size={16} /></span><div><p>{activity.message}</p><time>{new Date(activity.createdAt).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" })}</time></div></div>) : <p className="notifications-empty">Nessuna attività recente. La magia sta per iniziare.</p>}</div> : <div className="notifications-empty"><Bell size={24} /><p>Le notifiche sono disattivate.</p><button className="text-button" onClick={() => { setNotificationOpen(false); setDialog({ type: "settings" }); }}>Gestisci preferenze<ChevronRight size={14} /></button></div>}<div className="notification-footer"><ShieldCheck size={13} />Tutte le attività sono salvate nel workspace</div></div>}</div><button className="topbar-avatar" onClick={() => setDialog({ type: "settings" })} aria-label="Impostazioni di Giulia Rossi">GR</button></div></header>
      <main className="main-content"><div className="page-heading"><div><h1>{TITLES[page].title}</h1><p>{TITLES[page].description}</p></div><div className="heading-actions">{(page === "schedule" || page === "overview" || page === "reports") && <button className={`button ${page === "reports" ? "primary" : "export-button"}`} onClick={() => setDialog({ type: "export" })}><Download size={16} />{page === "reports" ? "Esporta report" : "Esporta"}</button>}{(page === "schedule" || page === "overview") && <button className="button primary" onClick={() => newShift()}><Plus size={17} />Nuovo turno</button>}{page === "employees" && <button className="button primary" onClick={() => setDialog({ type: "employee" })}><Plus size={17} />Nuovo dipendente</button>}{page === "areas" && <button className="button primary" onClick={() => setDialog({ type: "station" })}><Plus size={17} />Nuova postazione</button>}</div></div>
        {(page === "schedule" || page === "overview") && <Metrics data={data} week={week} />}
        {page === "schedule" && <Schedule data={data} week={week} setWeek={setWeek} area={area} setArea={setArea} onNew={newShift} onEdit={editShift} onEmployee={editEmployee} onExport={() => setDialog({ type: "export" })} onPublish={() => mutate("shifts", "PATCH", { from: week, to: addDays(week, 6) }, "Tutti i turni della settimana sono pubblicati")} />}
        {page === "employees" && <EmployeesView data={data} week={week} onEdit={editEmployee} onNew={() => setDialog({ type: "employee" })} />}
        {page === "areas" && <AreasView data={data} week={week} onCalendar={a => navigate("schedule", a)} onNewStation={a => setDialog({ type: "station", area: a })} onDeleteStation={station => mutate("stations", "DELETE", { id: station.id }, "Postazione rimossa")} />}
        {page === "overview" && <OverviewView data={data} week={week} onNavigate={navigate} onShift={editShift} />}
        {page === "reports" && <ReportsView data={data} week={week} setWeek={setWeek} />}
        <footer className="page-footer"><span><Snowflake size={13} />Un grande parco, una grande squadra.</span><span>NataleLandia · {data.settings.season}</span></footer>
      </main>
    </div>
    {dialog?.type === "shift" && <ShiftForm data={data} initial={dialog.initial} mutate={mutate} onClose={closeDialog} />}
    {dialog?.type === "employee" && <EmployeeForm data={data} initial={dialog.initial} mutate={mutate} onClose={closeDialog} />}
    {dialog?.type === "station" && <StationForm data={data} area={dialog.area} mutate={mutate} onClose={closeDialog} />}
    {dialog?.type === "settings" && <SettingsForm data={data} mutate={mutate} onClose={closeDialog} />}
    {dialog?.type === "export" && <ExportModal data={data} week={week} area={area} onClose={closeDialog} onExport={() => setToast("Il calendario è stato esportato. Buon lavoro!")} />}
    {dialog?.type === "help" && <HelpModal onClose={closeDialog} />}
    {toast && <div className="toast" role="status"><span><Check size={17} /></span><p>{toast}</p><button onClick={() => setToast(null)} aria-label="Chiudi messaggio"><X size={15} /></button></div>}
  </div>;
}
