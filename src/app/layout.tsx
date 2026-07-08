import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ChatbotGate } from "@/app/chatbot/chatbot-gate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Madera-Mark",
    template: "%s · Madera-Mark",
  },
  description:
    "Gestión del aserradero: stock de madera, ventas, gastos y resumen del mes.",
};

// Resuelve el tema antes de pintar para evitar el parpadeo: usa la elección
// guardada (localStorage 'tema') y, si no hay, la preferencia del sistema.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('tema');var d=t?t==='oscuro':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.setAttribute('data-theme',d?'dark':'light');}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {children}
        <ChatbotGate />
      </body>
    </html>
  );
}
