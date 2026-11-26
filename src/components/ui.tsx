"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { CalendarDays, Check, Coffee, House, Snowflake, UtensilsCrossed, X } from "lucide-react";
import { AREAS, initials, type Area } from "@/lib/types";

export function AreaIcon({ area, size = 18 }: { area: Area; size?: number }) {
  const Icon = area === "pista" ? Snowflake : area === "casa" ? House : UtensilsCrossed;
  return <Icon size={size} strokeWidth={1.7} />;
}

export function Avatar({ name, area, small = false }: { name: string; area?: Area; small?: boolean }) {
  return <span className={`avatar ${area || "neutral"} ${small ? "small" : ""}`} aria-hidden="true">{initials(name)}</span>;
}

export function AreaPill({ area }: { area: Area }) {
  return <span className={`area-pill ${area}`}><span className="area-dot" />{AREAS[area].label}</span>;
}

export function Modal({ title, description, children, onClose, wide = false }: { title: string; description?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const elements = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex="0"]');
      if (!elements?.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", keydown);
      previousFocus?.focus();
    };
  }, [onClose]);
  return <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className={`modal-panel ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={panel}>
      <div className="modal-header"><div><span className="eyebrow">WORKSPACE NATALELANDIA</span><h2 id={id}>{title}</h2>{description && <p>{description}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Chiudi finestra"><X size={20} /></button></div>
      {children}
    </div>
  </div>;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><CalendarDays size={28} strokeWidth={1.4} /></span><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function Status({ status }: { status: "draft" | "published" }) {
  return <span className={`status-pill ${status}`}>{status === "published" ? <Check size={12} /> : <span className="draft-dot" />}{status === "published" ? "Pubblicato" : "Bozza"}</span>;
}

export function BreakLabel({ minutes }: { minutes: number }) {
  return <span className="break-label"><Coffee size={13} />{minutes} min</span>;
}

export function BrandMark() {
  return <svg width="35" height="43" viewBox="0 0 35 43" fill="none" aria-hidden="true"><path d="m17.5 1 1.5 4.3h4.6l-3.7 2.6 1.4 4.4-3.8-2.7-3.7 2.7 1.4-4.4L11.5 5.3h4.6L17.5 1Z" fill="#D9B875"/><path d="m17.5 12 8 10h-4l8 10H23l8 8H4l8-8H5.5l8-10h-4l8-10Z" stroke="#E4EEE8" strokeWidth="1.65" strokeLinejoin="round"/><path d="M17.5 38v5M9.5 29l16 7M12 20l11 7" stroke="#E4EEE8" strokeWidth="1.5" strokeLinecap="round"/></svg>;
}

export function WinterScene() {
  return <svg className="winter-scene" viewBox="0 0 210 114" fill="none" aria-hidden="true">
    <circle cx="170" cy="22" r="13" fill="#DDE9DC" opacity=".9"/><circle cx="165" cy="18" r="13" fill="#213D4B"/>
    <g fill="#B6CFC9"><circle cx="32" cy="21" r="1.2"/><circle cx="76" cy="14" r="1"/><circle cx="122" cy="28" r="1.5"/><circle cx="191" cy="54" r="1"/><circle cx="14" cy="53" r="1"/><circle cx="93" cy="38" r="1"/><circle cx="143" cy="9" r=".8"/></g>
    <path d="M0 94Q51 65 104 88q59-23 106-2v28H0Z" fill="#55786F"/>
    <path d="m38 31 13 22h-7l14 24H17l14-24h-7l14-22Z" fill="#729A88"/><path d="M38 70v23" stroke="#729A88" strokeWidth="3"/>
    <path d="m169 44 10 18h-5l13 22h-36l13-22h-5l10-18Z" fill="#8BAB99"/><path d="M169 78v20" stroke="#8BAB99" strokeWidth="3"/>
    <path d="m102 18 18 27h-9l19 30H74l19-30h-9l18-27Z" fill="#B4CCB4"/><path d="M102 70v29" stroke="#B4CCB4" strokeWidth="4"/>
    <path d="m102 13 1.4 3.6 3.9.3-3 2.5 1 3.8-3.3-2.1-3.3 2.1 1-3.8-3-2.5 3.9-.3 1.4-3.6Z" fill="#E8C890"/>
    <path d="M0 104q38-20 81-6t75-1q30-13 54 4v13H0Z" fill="#DFE8DA"/>
    <path d="m89 45 24 10M87 58l32 12" stroke="#E8C890" strokeWidth="1.4" strokeDasharray="2 5" strokeLinecap="round"/>
    <path d="M137 91h14v11h-14z" fill="#B66E64"/><path d="m134 91 10-8 10 8h-20Z" fill="#F0E8D7"/><path d="M142 95h4v7h-4z" fill="#E8C890"/>
  </svg>;
}
