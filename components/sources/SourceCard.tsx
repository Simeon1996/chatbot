import Link from "next/link";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { Source } from "@/lib/types";

export function SourceCard({ source }: { source: Source }) {
  return (
    <Card className="transition hover:shadow-pop">
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/sources/${source.id}`} className="text-sm font-semibold hover:text-accent">
            {source.name}
          </Link>
          <Badge tone={source.enabled ? "good" : "neutral"}>
            {source.enabled ? "enabled" : "disabled"}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-muted">
          <Badge tone="accent">{source.source_type}</Badge>
          {source.sync_policy && <Badge tone="neutral">{source.sync_policy.mode}</Badge>}
        </div>
        <Link href={`/sources/${source.id}`} className="block text-xs font-medium text-accent">
          Open →
        </Link>
      </CardBody>
    </Card>
  );
}
