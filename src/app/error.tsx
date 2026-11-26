"use client";

import { RefreshCw, Snowflake } from "lucide-react";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="error-page"><div><Snowflake size={40} strokeWidth={1.3} /><span className="eyebrow">NATALELANDIA</span><h1>Un piccolo imprevisto, niente paura.</h1><p>Il workspace non è momentaneamente disponibile.<br />Riprova tra qualche istante: la magia ti aspetta.</p><button className="button primary" onClick={reset}><RefreshCw size={16} />Riprova</button></div></main>;
}
