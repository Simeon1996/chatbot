import { cn } from "@/lib/cn";
import type { JSX, ReactNode } from "react";

type Tone = "default" | "inverse" | "error";

interface Block {
  type: "paragraph" | "heading" | "ul" | "ol" | "blockquote" | "code";
  text?: string;
  level?: number;
  items?: string[];
  language?: string;
}

function isBlockStart(line: string): boolean {
  return (
    /^```/.test(line) ||
    /^#{1,6}\s+/.test(line) ||
    /^>\s?/.test(line) ||
    /^[-*+]\s+/.test(line) ||
    /^\d+\.\s+/.test(line)
  );
}

function parseBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }

    const fence = line.match(/^```\s*(\S+)?/);
    if (fence) {
      const code: string[] = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        code.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: "code", text: code.join("\n"), language: fence[1] });
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2] });
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "blockquote", text: quote.join("\n") });
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*+]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      paragraph.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "paragraph", text: paragraph.join("\n") });
  }

  return blocks;
}

function safeHref(value: string): string | null {
  if (value.startsWith("/") || value.startsWith("#")) return value;
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? value : null;
  } catch {
    return null;
  }
}

function earliestMatch(text: string) {
  const patterns = [
    { type: "code", regex: /`([^`]+)`/ },
    { type: "link", regex: /\[([^\]]+)\]\(([^)\s]+)\)/ },
    { type: "bold", regex: /(\*\*|__)(.+?)\1/ },
    { type: "italic", regex: /(\*|_)([^*_]+?)\1/ },
  ] as const;

  return patterns
    .map((pattern) => ({ ...pattern, match: pattern.regex.exec(text) }))
    .filter((item) => item.match)
    .sort((a, b) => a.match!.index - b.match!.index)[0];
}

function renderInline(text: string, tone: Tone, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = text;
  let index = 0;

  while (rest) {
    const next = earliestMatch(rest);
    if (!next?.match) {
      nodes.push(rest);
      break;
    }

    const { match } = next;
    if (match.index > 0) {
      nodes.push(rest.slice(0, match.index));
    }

    const key = `${keyPrefix}-${index}`;
    if (next.type === "code") {
      nodes.push(
        <code
          key={key}
          className={cn(
            "rounded bg-canvas px-1 py-0.5 font-mono text-xs",
            tone === "inverse" && "bg-white/15 text-accent-fg",
          )}
        >
          {match[1]}
        </code>,
      );
    } else if (next.type === "link") {
      const href = safeHref(match[2]);
      nodes.push(
        href ? (
          <a
            key={key}
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noreferrer" : undefined}
            className={cn(
              "font-medium underline underline-offset-2",
              tone === "inverse" ? "text-accent-fg" : "text-accent",
            )}
          >
            {renderInline(match[1], tone, `${key}-link`)}
          </a>
        ) : (
          match[1]
        ),
      );
    } else if (next.type === "bold") {
      nodes.push(<strong key={key}>{renderInline(match[2], tone, `${key}-bold`)}</strong>);
    } else {
      nodes.push(<em key={key}>{renderInline(match[2], tone, `${key}-italic`)}</em>);
    }

    rest = rest.slice(match.index + match[0].length);
    index += 1;
  }

  return nodes;
}

export function MarkdownContent({ content, tone = "default" }: { content: string; tone?: Tone }) {
  const blocks = parseBlocks(content);

  return (
    <div className="space-y-3 break-words">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          const Tag = `h${block.level ?? 2}` as keyof JSX.IntrinsicElements;
          return (
            <Tag key={index} className="text-sm font-semibold leading-snug">
              {renderInline(block.text ?? "", tone, `h-${index}`)}
            </Tag>
          );
        }
        if (block.type === "ul" || block.type === "ol") {
          const Tag = block.type;
          return (
            <Tag
              key={index}
              className={cn(
                "space-y-1 pl-5",
                block.type === "ul" ? "list-disc" : "list-decimal",
              )}
            >
              {(block.items ?? []).map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item, tone, `li-${index}-${itemIndex}`)}</li>
              ))}
            </Tag>
          );
        }
        if (block.type === "blockquote") {
          return (
            <blockquote
              key={index}
              className={cn(
                "border-l-2 border-line pl-3 text-muted",
                tone === "inverse" && "border-white/30 text-accent-fg/85",
              )}
            >
              {renderInline(block.text ?? "", tone, `q-${index}`)}
            </blockquote>
          );
        }
        if (block.type === "code") {
          return (
            <pre
              key={index}
              className={cn(
                "overflow-x-auto rounded-control bg-canvas p-3 font-mono text-xs leading-relaxed text-ink",
                tone === "inverse" && "bg-white/15 text-accent-fg",
              )}
            >
              <code>{block.text}</code>
            </pre>
          );
        }
        return (
          <p key={index} className="whitespace-pre-wrap">
            {renderInline(block.text ?? "", tone, `p-${index}`)}
          </p>
        );
      })}
    </div>
  );
}
