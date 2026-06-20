"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare, Database } from "lucide-react";
import { cn } from "@/lib/cn";
import { SettingsPopover } from "./SettingsPopover";

const nav = [
  { href: "/", label: "Chat", icon: MessageSquare },
  { href: "/sources", label: "Sources", icon: Database },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex h-screen w-60 flex-col border-r border-line bg-card">
      <div className="px-5 py-5">
        <span className="text-sm font-semibold">RAG Console</span>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-control px-3 py-2 text-sm",
                active ? "bg-accent-soft text-accent font-medium" : "text-muted hover:bg-canvas",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-line p-3">
        <SettingsPopover />
      </div>
    </aside>
  );
}
