import { cn } from "@/lib/cn";
export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-control border border-line bg-card px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent",
        className,
      )}
      {...props}
    />
  );
}
