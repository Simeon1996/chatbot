import { HealthDot } from "./HealthDot";

export function TopBar({ title }: { title: string }) {
  return (
    <header className="flex items-center justify-between border-b border-line bg-card/60 px-8 py-4">
      <h1 className="text-lg font-semibold">{title}</h1>
      <HealthDot />
    </header>
  );
}
