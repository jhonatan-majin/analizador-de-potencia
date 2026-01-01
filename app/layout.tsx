import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Analizador de Potencia Pro | Ingeniería Eléctrica",
  description:
    "Simulador avanzado de factor de potencia, corrección de reactiva y monitoreo de ondas senoidales en tiempo real.",
  keywords: [
    "Factor de Potencia",
    "Ingeniería Eléctrica",
    "Coseno de Phi",
    "Potencia Reactiva",
    "Simulador Eléctrico",
  ],
  authors: [{ name: "Jhonatan Majin" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-slate-950`}
      >
        {children}
      </body>
    </html>
  );
}
