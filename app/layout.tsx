import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { Sidebar } from "@/components/layout/Sidebar";
import { OfflineBanner } from "@/components/layout/OfflineBanner";

export const metadata: Metadata = {
  title: "RAG Console",
  description: "Console for the Extensible RAG ChatBot",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="flex">
            <Sidebar />
            <div className="flex h-screen flex-1 flex-col overflow-hidden">
              <OfflineBanner />
              {children}
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
