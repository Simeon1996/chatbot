import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RAG Console",
  description: "Console for the Extensible RAG ChatBot",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
