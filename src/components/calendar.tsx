"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownAZ, ArrowDownToLine, CalendarDays, CalendarRange, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, CloudCheck, Columns3, Ellipsis, List, LoaderCircle, Plus, Search, Send, X } from "lucide-react";
import { AREA_KEYS, AREAS, DAYS, addDays, duration, formatDate, formatWeek, shiftHours, startOfWeek, weekDates, weekNumber, type Area, type Employee, type Shift, type Workspace } from "@/lib/types";
import { AreaIcon, Avatar, BreakLabel, EmptyState, Status } from "@/components/ui";

type View = "week" | "day" | "table";
type Props = {
  data: Workspace;
  week: string;
  setWeek: (week: string) => void;
  area: Area | "all";
  setArea: (area: Area | "all") => void;
  onNew: (initial: Partial<Shift>) => void;
  onEdit: (shift: Shift) => void;
  onEmployee: (employee: Employee) => void;
  onExport: () => void;
  onPublish: () => Promise<void>;
};

export function ShiftCard({ shift, onClick }: { shift: Shift; onClick: () => void }) {
  return <button className={`shift-card ${shift.area} ${shift.status === "draft" ? "is-draft" : ""}`} onClick={onClick} aria-label={`${shift.station}, dalle ${shift.startTime} alle ${shift.endTime}, ${shift.status === "draft" ? "bozza" : "pubblicato"}. Modifica turno`} title={`${shift.station} · ${duration(shiftHours(shift))} lavorate · ${shift.breakMinutes} min di pausa${shift.note ? ` · ${shift.note}` : ""}`}><span className="shift-time">{shift.startTime}<span className="time-dash">–</span>{shift.endTime}{shift.status === "draft" && <span className="shift-draft-dot" />}</span><span className="shift-station">{shift.station}</span></button>;
}

export default function Schedule({ data, week, setWeek, area, setArea, onNew, onEdit, onEmployee, onExport, onPublish }: Props) {
  const [view, setView] = useState<View>("week");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortNames, setSortNames] = useState(false);
  const [selectedDay, setSelectedDay] = useState(addDays(week, 4));
  const [dateOpen, setDateOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const dateRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dates = weekDates(week);
  useEffect(() => { setPage(1); }, [area, search, view, week]);
  useEffect(() => { setSelectedDay(addDays(week, 4)); }, [week]);
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!dateRef.current?.contains(event.target as Node)) setDateOpen(false);
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setDateOpen(false); setMenuOpen(false); } };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", escape); };
  }, []);
  const allWeekShifts = useMemo(() => data.shifts.filter(s => s.date >= week && s.date <= addDays(week, 6)), [data.shifts, week]);
  const people = data.employees.filter(e => e.active && (area === "all" || e.area === area) && `${e.name} ${e.role}`.toLocaleLowerCase("it").includes(search.toLocaleLowerCase("it"))).sort((a, b) => sortNames ? a.name.localeCompare(b.name, "it") : a.id - b.id);
  const matchingIds = new Set(people.map(e => e.id));
  const filteredShifts = allWeekShifts.filter(s => matchingIds.has(s.employeeId));
  const count = view === "table" ? filteredShifts.length : people.length;
  const pageSize = view === "table" ? 10 : 6;
  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const safePage = Math.min(page, totalPages);
  const visiblePeople = people.slice((safePage - 1) * pageSize, safePage * pageSize);
  const visibleShifts = filteredShifts.slice((safePage - 1) * pageSize, safePage * pageSize);
  const drafts = allWeekShifts.filter(s => s.status === "draft").length;
  const today = () => { setWeek(startOfWeek(new Date().toLocaleDateString("en-CA"))); setDateOpen(false); };
  async function publish() {
    setPublishing(true); setPublishError(""); setMenuOpen(false);
    try { await onPublish(); } catch (e) { setPublishError(e instanceof Error ? e.message : "Pubblicazione non riuscita."); } finally { setPublishing(false); }
  }
  function changeView(next: View) { setView(next); setPage(1); }
  return <>
    <section className="calendar-panel" aria-label="Calendario dei turni">
      <div className="calendar-toolbar">
        <div className="week-controls">
          <div className="week-arrows"><button className="icon-button" onClick={() => setWeek(addDays(week, -7))} aria-label="Settimana precedente"><ChevronLeft size={17} /></button><button className="icon-button" onClick={() => setWeek(addDays(week, 7))} aria-label="Settimana successiva"><ChevronRight size={17} /></button></div>
          <div className="popover-anchor" ref={dateRef}><button className="date-range-button" onClick={() => setDateOpen(v => !v)} aria-expanded={dateOpen}>{formatWeek(week)}<ChevronDown size={15} /></button>{dateOpen && <div className="popover date-popover"><span className="eyebrow">SCEGLI UNA SETTIMANA</span><label className="form-field">Vai alla data<input type="date" value={selectedDay} onChange={e => { if (e.target.value) { setWeek(startOfWeek(e.target.value)); setDateOpen(false); } }} /></label><p>Settimana {weekNumber(week)} · {formatWeek(week)}</p><button className="button" onClick={today}><CalendarDays size={15} />Torna alla settimana attuale</button></div>}</div>
          <button className="today-button" onClick={today}>Oggi</button>
        </div>
        <div className="calendar-toolbar-right"><div className="view-switch" aria-label="Vista calendario"><button className={view === "week" ? "active" : ""} onClick={() => changeView("week")} aria-pressed={view === "week"}><CalendarRange size={14} />Settimana</button><button className={view === "day" ? "active" : ""} onClick={() => changeView("day")} aria-pressed={view === "day"}><Columns3 size={14} />Giorno</button><button className={view === "table" ? "active" : ""} onClick={() => changeView("table")} aria-pressed={view === "table"}><List size={15} />Tabella</button></div><div className="popover-anchor" ref={menuRef}><button className="icon-button more-button" onClick={() => setMenuOpen(v => !v)} aria-label="Altre azioni del calendario" aria-expanded={menuOpen}><Ellipsis size={20} /></button>{menuOpen && <div className="popover action-menu"><button onClick={() => void publish()} disabled={!drafts || publishing}><CheckCheck size={16} />Pubblica {drafts} bozze</button><button onClick={() => { onExport(); setMenuOpen(false); }}><ArrowDownToLine size={16} />Esporta calendario</button><button onClick={() => { today(); setMenuOpen(false); }}><CalendarDays size={16} />Vai alla settimana attuale</button></div>}</div></div>
      </div>
      <div className="calendar-filter-bar"><div className="area-filters" aria-label="Filtra per area"><button className={`filter-tab all ${area === "all" ? "active" : ""}`} onClick={() => setArea("all")} aria-pressed={area === "all"}>Tutte le aree<span className="filter-count">{allWeekShifts.length}</span></button>{AREA_KEYS.map(a => <button key={a} className={`filter-tab ${a} ${area === a ? "active" : ""}`} onClick={() => setArea(a)} aria-pressed={area === a}><span className="area-dot" />{AREAS[a].label}<span className="filter-count">{allWeekShifts.filter(s => s.area === a).length}</span></button>)}</div><label className="search-field"><Search size={15} /><input placeholder="Cerca dipendente…" aria-label="Cerca dipendente nel calendario" value={search} onChange={e => setSearch(e.target.value)} />{search && <button onClick={() => setSearch("")} aria-label="Cancella ricerca"><X size={13} /></button>}</label></div>
      {publishError && <div className="inline-error" role="alert">{publishError}</div>}
      {view === "week" && <div className="calendar-scroll"><table className="weekly-table"><colgroup><col className="employee-col" />{dates.map(date => <col key={date} />)}</colgroup><thead><tr><th className="employee-header" scope="col"><button onClick={() => setSortNames(v => !v)}>Dipendente<ArrowDownAZ size={14} className={sortNames ? "sort-active" : ""} /></button></th>{dates.map((date, i) => <th key={date} className={`${selectedDay === date ? "selected-day" : ""} ${i > 4 ? "weekend" : ""}`} scope="col"><button className="day-heading" onClick={() => setSelectedDay(date)} aria-label={`Seleziona ${formatDate(date)}`} aria-pressed={selectedDay === date}><span>{DAYS[i]}</span><strong>{Number(date.slice(8))}</strong></button></th>)}</tr></thead><tbody>{visiblePeople.map(employee => <tr key={employee.id}><th className="employee-cell" scope="row"><button onClick={() => onEmployee(employee)} title={`Apri il profilo di ${employee.name}`}><Avatar name={employee.name} area={employee.area} /><span className="employee-info"><strong>{employee.name}</strong><small>{employee.role}</small></span></button></th>{dates.map((date, i) => {
        const assigned = filteredShifts.filter(s => s.employeeId === employee.id && s.date === date);
        return <td key={date} className={`${selectedDay === date ? "selected-day" : ""} ${i > 4 ? "weekend" : ""}`}>{assigned.length ? <div className="cell-shifts">{assigned.map(s => <ShiftCard key={s.id} shift={s} onClick={() => onEdit(s)} />)}</div> : <button className="empty-shift" onClick={() => onNew({ employeeId: employee.id, area: employee.area, date })} aria-label={`Aggiungi turno per ${employee.name}, ${formatDate(date)}`}><span className="rest-dash">—</span><span className="add-shift"><Plus size={16} /><span>Aggiungi</span></span></button>}</td>;
      })}</tr>)}</tbody></table>{!people.length && <EmptyState title="Nessun dipendente trovato" description="Prova con un altro nome o seleziona un’area diversa." action={<button className="button" onClick={() => { setSearch(""); setArea("all"); }}>Rimuovi filtri</button>} />}</div>}
      {view === "table" && <div className="calendar-scroll"><table className="data-table shift-list-table"><thead><tr><th>Data / giorno</th><th>Postazione</th><th>Dipendente</th><th>Entrata</th><th>Uscita</th><th>Pausa</th><th>Ore lavorate</th><th>Stato</th><th><span className="sr-only">Modifica</span></th></tr></thead><tbody>{visibleShifts.map(shift => { const employee = data.employees.find(e => e.id === shift.employeeId); return <tr key={shift.id}><td><strong>{formatDate(shift.date, { day: "numeric", month: "short" })}</strong><small>{formatDate(shift.date, { weekday: "long" })}</small></td><td><span className={`station-name ${shift.area}`}><span className="area-dot" />{shift.station}</span><small>{AREAS[shift.area].label}</small></td><td><span className="table-person"><Avatar name={employee?.name || "?"} area={shift.area} small /><span>{employee?.name}</span></span></td><td className="tabular">{shift.startTime}</td><td className="tabular">{shift.endTime}</td><td><BreakLabel minutes={shift.breakMinutes} /></td><td className="worked-hours">{duration(shiftHours(shift))}</td><td><Status status={shift.status} /></td><td><button className="icon-button" aria-label={`Modifica turno di ${employee?.name} del ${shift.date}`} onClick={() => onEdit(shift)}><ChevronRight size={16} /></button></td></tr>; })}</tbody></table>{!filteredShifts.length && <EmptyState title="Nessun turno da mostrare" description="In questo periodo non ci sono turni che corrispondono ai filtri." action={<button className="button primary" onClick={() => onNew({ date: week, area: area === "all" ? "pista" : area })}><Plus size={16} />Crea un turno</button>} />}</div>}
      {view === "day" && <div className="daily-view"><div className="daily-date-selector">{dates.map((date, i) => <button key={date} className={selectedDay === date ? "active" : ""} onClick={() => setSelectedDay(date)}><span>{DAYS[i]}</span><strong>{Number(date.slice(8))}</strong></button>)}</div><div className="daily-content">{AREA_KEYS.filter(a => area === "all" || a === area).map(a => {
        const dayShifts = filteredShifts.filter(s => s.date === selectedDay && s.area === a);
        return <div className="daily-area" key={a}><div className={`daily-area-heading ${a}`}><span><AreaIcon area={a} /><h3>{AREAS[a].label}</h3></span><span>{dayShifts.length} turni</span></div>{dayShifts.length ? dayShifts.map(shift => { const employee = data.employees.find(e => e.id === shift.employeeId); return <button key={shift.id} className="daily-shift" onClick={() => onEdit(shift)}><Avatar name={employee?.name || ""} area={a} /><div><strong>{employee?.name}</strong><small>{shift.station}</small></div><span className="daily-time">{shift.startTime} – {shift.endTime}<small>{duration(shiftHours(shift))} · pausa {shift.breakMinutes} min</small></span><Status status={shift.status} /><ChevronRight size={16} /></button>; }) : <p className="daily-empty">Nessun turno pianificato per quest’area.</p>}<button className="daily-add" onClick={() => onNew({ area: a, date: selectedDay })}><Plus size={15} />Aggiungi turno</button></div>;
      })}</div></div>}
      <div className="calendar-footer"><div className="calendar-legend"><span><i className="legend-published" />Pubblicato</span><span><i className="legend-draft" />Bozza</span><span className="rest-legend">—<span>Riposo</span></span></div>{view !== "day" ? <div className="pagination"><span>{count ? `${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, count)}` : "0"} di {count} {view === "table" ? "turni" : "dipendenti"}</span><button className="icon-button" disabled={safePage === 1} onClick={() => setPage(safePage - 1)} aria-label="Pagina precedente"><ChevronLeft size={15} /></button><button className="icon-button" disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)} aria-label="Pagina successiva"><ChevronRight size={15} /></button></div> : <span className="daily-footer-count">{filteredShifts.filter(s => s.date === selectedDay).length} turni · {formatDate(selectedDay, { weekday: "long", day: "numeric", month: "long" })}</span>}</div>
    </section>
    <div className="schedule-status"><span><CloudCheck size={15} />Le modifiche vengono salvate automaticamente.</span>{drafts > 0 ? <button onClick={() => void publish()} disabled={publishing}>{publishing ? <LoaderCircle size={14} className="spin" /> : <Send size={13} />}Pubblica {drafts} turni in bozza<ChevronRight size={13} /></button> : <span><CheckCheck size={15} />Tutti i turni sono pubblicati</span>}</div>
  </>;
}
