import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "NataleLandia · Il tuo parco, ben organizzato",
  description: "Il workspace di NataleLandia: pianifica i turni, organizza il team e gestisci Pista, Casa Babbo Natale e Food in un unico spazio.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="it"><body>{children}</body></html>;
}
