"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowDownToLine, Check, Clock3, FileSpreadsheet, Info, LoaderCircle, Mail, ShieldCheck, Trash2 } from "lucide-react";
import { AREA_KEYS, AREAS, addDays, duration, formatDate, formatWeek, minutes, shiftHours, type Area, type Employee, type Shift, type Workspace } from "@/lib/types";
import { AreaIcon, Modal } from "@/components/ui";

export type Mutate = (entity: string, method: string, body: Record<string, unknown>, message: string) => Promise<void>;
type BaseProps = { data: Workspace; mutate: Mutate; onClose: () => void };

function useSave(onClose: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError("");
    try { await action(); onClose(); } catch (e) { setError(e instanceof Error ? e.message : "Si è verificato un errore. Riprova."); } finally { setBusy(false); }
  }
  return { busy, error, run };
}
function FormError({ error }: { error: string }) { return error ? <div className="form-error" role="alert"><AlertCircle size={17} /><span>{error}</span></div> : null; }
function SaveButton({ busy, children }: { busy: boolean; children: React.ReactNode }) { return <button type="submit" className="button primary" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />}{busy ? "Salvataggio…" : children}</button>; }

export function ShiftForm({ data, initial, mutate, onClose }: BaseProps & { initial: Partial<Shift> }) {
  const initialArea = initial.area || "pista";
  const [values, setValues] = useState({
    area: initialArea, employeeId: String(initial.employeeId || data.employees.find(e => e.area === initialArea)?.id || ""),
    date: initial.date || "2025-12-15", station: initial.station || data.stations.find(s => s.area === initialArea)?.name || "",
    startTime: initial.startTime || "10:00", endTime: initial.endTime || "16:00", breakMinutes: String(initial.breakMinutes ?? 30),
    status: initial.status || "published", note: initial.note || "",
  });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { busy, error, run } = useSave(onClose);
  const change = (key: string, value: string) => setValues(v => ({ ...v, [key]: value }));
  const netHours = Math.max(0, (minutes(values.endTime) - minutes(values.startTime) - Number(values.breakMinutes)) / 60);
  function changeArea(area: Area) {
    setValues(v => ({ ...v, area, employeeId: String(data.employees.find(e => e.area === area)?.id || ""), station: data.stations.find(s => s.area === area)?.name || "" }));
  }
  function submit(e: FormEvent) { e.preventDefault(); void run(() => mutate("shifts", initial.id ? "PUT" : "POST", { ...values, id: initial.id, employeeId: Number(values.employeeId), breakMinutes: Number(values.breakMinutes) }, initial.id ? "Turno aggiornato con successo" : "Nuovo turno aggiunto al calendario")); }
  return <Modal title={initial.id ? "Dettaglio turno" : "Un nuovo turno, un po’ di magia."} description={initial.id ? "Modifica l’assegnazione e gli orari di questo turno." : "Assegna la persona giusta, al posto giusto."} onClose={onClose}>
    <form onSubmit={submit} className="modal-form">
      <label className="field-label">Area del parco</label>
      <div className="area-choice">{AREA_KEYS.map(area => <button type="button" key={area} className={`${area} ${values.area === area ? "selected" : ""}`} onClick={() => changeArea(area)}><AreaIcon area={area} size={20} /><span>{AREAS[area].label}</span>{values.area === area && <Check size={13} className="area-choice-check" />}</button>)}</div>
      <div className="form-grid">
        <label className="form-field span-2">Dipendente<select aria-label="Dipendente" value={values.employeeId} onChange={e => change("employeeId", e.target.value)} required><option value="" disabled>Seleziona un dipendente</option>{data.employees.filter(e => e.area === values.area && e.active).map(employee => <option key={employee.id} value={employee.id}>{employee.name} · {employee.role}</option>)}</select></label>
        <label className="form-field">Data<input type="date" required value={values.date} onChange={e => change("date", e.target.value)} /></label>
        <label className="form-field">Postazione<select aria-label="Postazione" required value={values.station} onChange={e => change("station", e.target.value)}><option value="" disabled>Seleziona una postazione</option>{data.stations.filter(s => s.area === values.area).map(s => <option key={s.id}>{s.name}</option>)}</select></label>
        <div className="time-fields span-2"><label className="form-field">Entrata<input type="time" required value={values.startTime} onChange={e => change("startTime", e.target.value)} /></label><label className="form-field">Uscita<input type="time" required value={values.endTime} onChange={e => change("endTime", e.target.value)} /></label><label className="form-field">Pausa (minuti)<input type="number" min="0" max="600" required value={values.breakMinutes} onChange={e => change("breakMinutes", e.target.value)} /></label></div>
      </div>
      <div className="hours-preview"><span><Clock3 size={18} />Ore lavorate effettive</span><strong>{duration(Number.isFinite(netHours) ? netHours : 0)}</strong></div>
      <label className="form-field">Note <span className="optional">(facoltative)</span><textarea rows={2} maxLength={1500} placeholder="Informazioni utili per il team…" value={values.note} onChange={e => change("note", e.target.value)} /></label>
      <label className="check-field"><input type="checkbox" checked={values.status === "published"} onChange={e => change("status", e.target.checked ? "published" : "draft")} /><span><strong>Pubblica il turno</strong><small>Disattiva per salvare una bozza da completare in seguito.</small></span></label>
      <FormError error={error} />
      {confirmDelete && <div className="confirm-delete"><strong>Vuoi eliminare questo turno?</strong><p>L’operazione non può essere annullata.</p><div><button type="button" className="button danger" disabled={busy} onClick={() => void run(() => mutate("shifts", "DELETE", { id: initial.id }, "Turno eliminato"))}>Conferma eliminazione</button><button type="button" className="button" onClick={() => setConfirmDelete(false)}>Indietro</button></div></div>}
      <div className="modal-footer">{initial.id && <button type="button" className="text-button danger-text" onClick={() => setConfirmDelete(true)} disabled={busy}><Trash2 size={16} />Elimina</button>}<div className="footer-spacer" /><button type="button" className="button" onClick={onClose} disabled={busy}>Annulla</button><SaveButton busy={busy}>{initial.id ? "Salva modifiche" : "Crea turno"}</SaveButton></div>
    </form>
  </Modal>;
}

export function EmployeeForm({ data, initial, mutate, onClose }: BaseProps & { initial?: Employee }) {
  const [values, setValues] = useState({ name: initial?.name || "", role: initial?.role || "", email: initial?.email || "", phone: initial?.phone || "", area: initial?.area || "pista" });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { busy, error, run } = useSave(onClose);
  const change = (key: string, value: string) => setValues(v => ({ ...v, [key]: value }));
  const count = data.shifts.filter(s => s.employeeId === initial?.id).length;
  return <Modal title={initial ? "Profilo dipendente" : "Diamo il benvenuto al team."} description={initial ? "Gestisci i dati e l’area di appartenenza." : "Aggiungi una nuova persona alla squadra di NataleLandia."} onClose={onClose}>
    <form className="modal-form" onSubmit={e => { e.preventDefault(); void run(() => mutate("employees", initial ? "PUT" : "POST", { ...values, id: initial?.id }, initial ? "Profilo aggiornato" : "Dipendente aggiunto al team")); }}>
      <div className="form-grid"><label className="form-field span-2">Nome e cognome<input autoComplete="name" placeholder="Es. Marco Rossi" maxLength={100} required value={values.name} onChange={e => change("name", e.target.value)} /></label><label className="form-field">Area<select aria-label="Area" value={values.area} onChange={e => change("area", e.target.value)}>{AREA_KEYS.map(a => <option key={a} value={a}>{AREAS[a].label}</option>)}</select></label><label className="form-field">Ruolo<input placeholder="Es. Addetto pista" maxLength={100} required value={values.role} onChange={e => change("role", e.target.value)} /></label><label className="form-field">Email <span className="optional">(facoltativa)</span><input type="email" autoComplete="email" maxLength={150} placeholder="nome@natalelandia.it" value={values.email} onChange={e => change("email", e.target.value)} /></label><label className="form-field">Telefono <span className="optional">(facoltativo)</span><input type="tel" autoComplete="tel" maxLength={30} placeholder="+39 …" value={values.phone} onChange={e => change("phone", e.target.value)} /></label></div>
      {initial && count > 0 && <div className="form-info"><Info size={17} /><span>Questo dipendente ha {count} turni assegnati. Per cambiare area, rimuovi prima i turni esistenti.</span></div>}
      <FormError error={error} />
      {confirmDelete && <div className="confirm-delete"><strong>Rimuovere {initial?.name}?</strong><p>Verranno eliminati anche tutti i {count} turni assegnati. L’operazione non può essere annullata.</p><div><button type="button" className="button danger" disabled={busy} onClick={() => void run(() => mutate("employees", "DELETE", { id: initial?.id }, "Dipendente rimosso dal team"))}>Conferma eliminazione</button><button type="button" className="button" onClick={() => setConfirmDelete(false)}>Indietro</button></div></div>}
      <div className="modal-footer">{initial && <button type="button" className="text-button danger-text" onClick={() => setConfirmDelete(true)}><Trash2 size={16} />Rimuovi</button>}<div className="footer-spacer" /><button type="button" className="button" onClick={onClose}>Annulla</button><SaveButton busy={busy}>{initial ? "Salva modifiche" : "Aggiungi dipendente"}</SaveButton></div>
    </form>
  </Modal>;
}

export function StationForm({ data, area, mutate, onClose }: BaseProps & { area?: Area }) {
  const [name, setName] = useState("");
  const [selectedArea, setArea] = useState<Area>(area || "pista");
  const { busy, error, run } = useSave(onClose);
  return <Modal title="Una nuova postazione" description="Organizza le attività all’interno delle tre aree del parco." onClose={onClose}><form className="modal-form" onSubmit={e => { e.preventDefault(); void run(() => mutate("stations", "POST", { name, area: selectedArea }, "Postazione aggiunta")); }}><label className="form-field">Area<select aria-label="Area" value={selectedArea} onChange={e => setArea(e.target.value as Area)}>{AREA_KEYS.map(a => <option key={a} value={a}>{AREAS[a].label}</option>)}</select></label><label className="form-field">Nome della postazione<input required maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="Es. Laboratorio dei desideri" /></label><div className="form-info"><Info size={17} /><span>{AREAS[selectedArea].label} ha attualmente {data.stations.filter(s => s.area === selectedArea).length} postazioni.</span></div><FormError error={error} /><div className="modal-footer"><div className="footer-spacer" /><button type="button" className="button" onClick={onClose}>Annulla</button><SaveButton busy={busy}>Aggiungi postazione</SaveButton></div></form></Modal>;
}

export function SettingsForm({ data, mutate, onClose }: BaseProps) {
  const [values, setValues] = useState(data.settings);
  const { busy, error, run } = useSave(onClose);
  return <Modal title="Impostazioni del parco" description="I piccoli dettagli che fanno funzionare la magia." onClose={onClose}><form className="modal-form" onSubmit={e => { e.preventDefault(); void run(() => mutate("settings", "PUT", values, "Impostazioni salvate")); }}><div className="form-grid"><label className="form-field span-2">Nome del parco<input required maxLength={80} value={values.parkName} onChange={e => setValues(v => ({ ...v, parkName: e.target.value }))} /></label><label className="form-field span-2">Stagione<input required maxLength={30} value={values.season} onChange={e => setValues(v => ({ ...v, season: e.target.value }))} /></label><label className="form-field">Apertura parco<input type="time" required value={values.openingTime} onChange={e => setValues(v => ({ ...v, openingTime: e.target.value }))} /></label><label className="form-field">Chiusura parco<input type="time" required value={values.closingTime} onChange={e => setValues(v => ({ ...v, closingTime: e.target.value }))} /></label></div><label className="check-field"><input type="checkbox" checked={values.notifications} onChange={e => setValues(v => ({ ...v, notifications: e.target.checked }))} /><span><strong>Notifiche delle attività</strong><small>Mostra gli aggiornamenti del team nel centro notifiche.</small></span></label><div className="form-info"><ShieldCheck size={18} /><span>Le modifiche vengono salvate nel database del tuo workspace. Gli orari del parco sono informativi e non modificano i turni esistenti.</span></div><FormError error={error} /><div className="modal-footer"><div className="footer-spacer" /><button type="button" className="button" onClick={onClose}>Annulla</button><SaveButton busy={busy}>Salva impostazioni</SaveButton></div></form></Modal>;
}

export function ExportModal({ data, week, area, onClose, onExport }: { data: Workspace; week: string; area: Area | "all"; onClose: () => void; onExport: () => void }) {
  const [scope, setScope] = useState("week");
  const [selectedArea, setArea] = useState<Area | "all">(area);
  const filtered = data.shifts.filter(s => (scope === "all" || (s.date >= week && s.date <= addDays(week, 6))) && (selectedArea === "all" || s.area === selectedArea));
  function download() {
    const safe = (value: unknown) => {
      let str = String(value ?? "");
      if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
      return `"${str.replaceAll('"', '""')}"`;
    };
    const rows = [["Data", "Giorno", "Area", "Postazione", "Dipendente", "Entrata", "Uscita", "Pausa (min)", "Ore lavorate", "Stato", "Note"], ...filtered.map(s => [formatDate(s.date, { day: "2-digit", month: "2-digit", year: "numeric" }), formatDate(s.date, { weekday: "long" }), AREAS[s.area].label, s.station, data.employees.find(e => e.id === s.employeeId)?.name || "", s.startTime, s.endTime, s.breakMinutes, shiftHours(s).toFixed(2).replace(".", ","), s.status === "draft" ? "Bozza" : "Pubblicato", s.note])];
    const blob = new Blob(["\uFEFF" + rows.map(row => row.map(safe).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `natalelandia-turni-${scope === "all" ? "stagione" : week}-${selectedArea}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    onExport(); onClose();
  }
  return <Modal title="Il calendario, anche fuori dal parco." description="Esporta i turni in un file compatibile con Excel e Google Fogli." onClose={onClose}><div className="modal-form"><div className="export-format"><span><FileSpreadsheet size={27} /></span><div><strong>Foglio di calcolo CSV</strong><p>Tutti i dati del tuo calendario, pronti da condividere.</p></div><Check size={19} /></div><label className="form-field">Periodo<select aria-label="Periodo" value={scope} onChange={e => setScope(e.target.value)}><option value="week">Settimana: {formatWeek(week)}</option><option value="all">Tutti i turni della stagione</option></select></label><label className="form-field">Area<select aria-label="Area" value={selectedArea} onChange={e => setArea(e.target.value as Area | "all")}><option value="all">Tutte le aree</option>{AREA_KEYS.map(a => <option key={a} value={a}>{AREAS[a].label}</option>)}</select></label><div className="export-summary"><span>{filtered.length} turni da esportare</span><strong>{duration(filtered.reduce((sum, s) => sum + shiftHours(s), 0))} lavorate</strong></div><div className="form-info"><Info size={17} /><span>Include data, giorno, postazione, dipendente, entrata, uscita, pausa e ore lavorate.</span></div><div className="modal-footer"><div className="footer-spacer" /><button className="button" onClick={onClose}>Annulla</button><button className="button primary" disabled={!filtered.length} onClick={download}><ArrowDownToLine size={16} />Esporta CSV</button></div></div></Modal>;
}

export function HelpModal({ onClose }: { onClose: () => void }) {
  return <Modal title="Siamo qui per aiutarti." description="Una piccola guida per organizzare una grande stagione." onClose={onClose}><div className="modal-form help-content">{[
    ["Come creo un turno?", "Clicca su “Nuovo turno” oppure su una cella libera del calendario. Scegli area, dipendente, postazione, data e orari. La pausa viene sottratta automaticamente dalle ore lavorate. Non è possibile assegnare turni sovrapposti alla stessa persona."],
    ["Come modifico o elimino un turno?", "Clicca sul turno nel calendario o nella tabella. Puoi modificarne tutti i dettagli e salvare, oppure scegliere “Elimina” e confermare. Le modifiche sono salvate immediatamente nel database."],
    ["Qual è la differenza tra bozza e pubblicato?", "Una bozza è un turno ancora da confermare, riconoscibile dal bordo tratteggiato. Puoi pubblicarla dal dettaglio del turno o pubblicare tutte le bozze della settimana dal menu del calendario. La pubblicazione aggiorna lo stato nel workspace; non invia email o SMS."],
    ["Come esporto il calendario?", "Usa “Esporta” in alto a destra. Puoi scegliere la settimana corrente o l’intera stagione e filtrare per area. Il file CSV si apre con Excel, Numbers e Google Fogli e include tutte le colonne del tuo foglio di lavoro."],
    ["Come gestisco dipendenti e postazioni?", "Le sezioni “Dipendenti” e “Aree e postazioni” permettono di organizzare il team. Un dipendente appartiene a una delle tre aree. Puoi aggiungere tutte le postazioni necessarie e rimuovere quelle che non hanno turni assegnati."],
  ].map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}<div className="help-note"><Mail size={19} /><p>Un team organizzato rende ogni giornata speciale.<br /><strong>Buon lavoro, squadra NataleLandia!</strong></p></div></div></Modal>;
}
