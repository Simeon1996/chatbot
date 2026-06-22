export function TopBar({ title }: { title: string }) {
  return (
    <header className="flex items-center justify-between border-b border-line bg-canvas/80 px-8 py-4 backdrop-blur">
      <h1 className="text-base font-semibold tracking-tight">{title}</h1>
    </header>
  );
}
