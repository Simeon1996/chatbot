"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare, Database } from "lucide-react";
import { cn } from "@/lib/cn";
import { SettingsPopover } from "./SettingsPopover";
import { HealthDot } from "./HealthDot";

const nav = [
  { href: "/", label: "Chat", icon: MessageSquare },
  { href: "/sources", label: "Sources", icon: Database },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex h-screen w-16 flex-col items-center border-r border-line bg-card py-4">
      <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-control bg-accent text-sm font-semibold text-accent-fg">
        R
      </div>
      <nav className="flex flex-1 flex-col items-center gap-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              aria-label={label}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-control transition",
                active ? "bg-accent-soft text-accent" : "text-muted hover:bg-canvas hover:text-ink",
              )}
            >
              <Icon className="h-5 w-5" />
            </Link>
          );
        })}
      </nav>
      <div className="flex flex-col items-center gap-3">
        <HealthDot compact />
        <SettingsPopover />
      </div>
    </aside>
  );
}
