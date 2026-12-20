import type { ReactNode } from "react";

interface MarkdownContentProps {
  content: string;
  className?: string;
}

interface KeyedText {
  key: string;
  text: string;
}

interface KeyedRow {
  key: string;
  cells: KeyedText[];
}

type BlockNode =
  | { kind: "heading"; level: 1 | 2 | 3; text: string; key: string }
  | { kind: "code"; lang: string; code: string; key: string }
  | { kind: "ul"; items: KeyedText[]; key: string }
  | { kind: "ol"; items: KeyedText[]; key: string }
  | { kind: "blockquote"; lines: KeyedText[]; key: string }
  | { kind: "table"; headers: KeyedText[]; rows: KeyedRow[]; key: string }
  | { kind: "hr"; key: string }
  | { kind: "paragraph"; lines: KeyedText[]; key: string };

const TABLE_SEPARATOR_REGEX = /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/;

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function parseInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern =
    /(`[^`\n]+`|\*\*[^*\n]+\*\*|~~[^~\n]+~~|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\n]+\))/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      nodes.push(text.slice(lastIndex, matchIndex));
    }

    const token = match[0];
    const tokenKey = `${keyPrefix}-${matchIndex}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={tokenKey}
          className="border border-[#111111]/30 bg-[#FFF3A3]/70 px-1 py-0.5 font-mono text-[0.9em] text-[#111111]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={tokenKey} className="font-black text-[#111111]">
          {parseInline(token.slice(2, -2), `${tokenKey}-b`)}
        </strong>,
      );
    } else if (token.startsWith("~~") && token.endsWith("~~")) {
      nodes.push(
        <del key={tokenKey} className="line-through text-black/60">
          {parseInline(token.slice(2, -2), `${tokenKey}-s`)}
        </del>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={tokenKey} className="italic">
          {parseInline(token.slice(1, -1), `${tokenKey}-i`)}
        </em>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]\n]+)\]\(([^)\n]+)\)$/.exec(token);
      if (linkMatch?.[1] && linkMatch[2]) {
        const label = linkMatch[1];
        const href = linkMatch[2];
        if (isSafeHttpUrl(href)) {
          nodes.push(
            <a
              key={tokenKey}
              href={href.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#0B57D0] underline decoration-2 underline-offset-2 hover:bg-[#FFF3A3]"
            >
              {label}
            </a>,
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = matchIndex + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseBlocks(markdown: string): BlockNode[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      const start = i;
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      if (i < lines.length) {
        i += 1; // skip closing ```
      }
      blocks.push({
        kind: "code",
        lang,
        code: codeLines.join("\n"),
        key: `code-${start}`,
      });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ kind: "hr", key: `hr-${i}` });
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch?.[1] && headingMatch[2]) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({
        kind: "heading",
        level,
        text: headingMatch[2].trim(),
        key: `h-${i}`,
      });
      i += 1;
      continue;
    }

    // Table
    const nextLine = lines[i + 1];
    if (
      line.includes("|") &&
      nextLine !== undefined &&
      TABLE_SEPARATOR_REGEX.test(nextLine)
    ) {
      const start = i;
      const headers: KeyedText[] = splitTableRow(line).map((text, colPos) => ({
        key: `th-${start}-${colPos}`,
        text,
      }));
      i += 2; // skip header & separator
      const rows: KeyedRow[] = [];
      while (i < lines.length) {
        const rowLine = lines[i] ?? "";
        if (!rowLine.trim() || !rowLine.includes("|")) {
          break;
        }
        const rowLineNum = i;
        rows.push({
          key: `tr-${rowLineNum}`,
          cells: splitTableRow(rowLine).map((text, colPos) => ({
            key: `td-${rowLineNum}-${colPos}`,
            text,
          })),
        });
        i += 1;
      }
      blocks.push({
        kind: "table",
        headers,
        rows,
        key: `tbl-${start}`,
      });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const start = i;
      const quoteLines: KeyedText[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
        quoteLines.push({
          key: `bq-${i}`,
          text: (lines[i] ?? "").trim().replace(/^>\s?/, ""),
        });
        i += 1;
      }
      blocks.push({
        kind: "blockquote",
        lines: quoteLines,
        key: `bq-${start}`,
      });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const start = i;
      const items: KeyedText[] = [];
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? "").trim())) {
        items.push({
          key: `ul-${i}`,
          text: (lines[i] ?? "").trim().replace(/^[-*]\s+/, ""),
        });
        i += 1;
      }
      blocks.push({ kind: "ul", items, key: `ul-${start}` });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const start = i;
      const items: KeyedText[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? "").trim())) {
        items.push({
          key: `ol-${i}`,
          text: (lines[i] ?? "").trim().replace(/^\d+\.\s+/, ""),
        });
        i += 1;
      }
      blocks.push({ kind: "ol", items, key: `ol-${start}` });
      continue;
    }

    // Paragraph (preserve line breaks)
    const start = i;
    const paragraphLines: KeyedText[] = [];
    while (i < lines.length) {
      const curr = lines[i] ?? "";
      const currTrimmed = curr.trim();
      const currNext = lines[i + 1];
      if (
        !currTrimmed ||
        currTrimmed.startsWith("```") ||
        /^(#{1,3})\s+/.test(currTrimmed) ||
        /^[-*]\s+/.test(currTrimmed) ||
        /^\d+\.\s+/.test(currTrimmed) ||
        currTrimmed.startsWith(">") ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(currTrimmed) ||
        (curr.includes("|") &&
          currNext !== undefined &&
          TABLE_SEPARATOR_REGEX.test(currNext))
      ) {
        break;
      }
      paragraphLines.push({ key: `ln-${i}`, text: curr });
      i += 1;
    }
    blocks.push({
      kind: "paragraph",
      lines: paragraphLines,
      key: `p-${start}`,
    });
  }

  return blocks;
}

export function stripMarkdownPreview(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, " [kode] ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function MarkdownContent({ content, className }: MarkdownContentProps) {
  const blocks = parseBlocks(content);

  return (
    <div
      className={`space-y-4 text-xs md:text-sm leading-relaxed text-black/85 ${className ?? ""}`}
    >
      {blocks.map((block) => {
        switch (block.kind) {
          case "heading": {
            if (block.level === 1) {
              return (
                <h2
                  key={block.key}
                  className="border-b-2 border-[#111111] pb-1 text-lg md:text-xl font-black uppercase tracking-tight text-[#111111]"
                >
                  {parseInline(block.text, block.key)}
                </h2>
              );
            }
            if (block.level === 2) {
              return (
                <h3
                  key={block.key}
                  className="text-base md:text-lg font-black uppercase tracking-tight text-[#111111]"
                >
                  {parseInline(block.text, block.key)}
                </h3>
              );
            }
            return (
              <h4
                key={block.key}
                className="text-sm md:text-base font-black text-[#111111]"
              >
                {parseInline(block.text, block.key)}
              </h4>
            );
          }
          case "code":
            return (
              <div
                key={block.key}
                className="border-2 border-[#111111] shadow-[3px_3px_0_#111111]"
              >
                {block.lang ? (
                  <div className="border-b border-[#333333] bg-[#111111] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFD600]">
                    {block.lang}
                  </div>
                ) : null}
                <pre className="overflow-x-auto bg-[#181818] p-3 font-mono text-xs text-[#00D084] leading-relaxed">
                  <code>{block.code}</code>
                </pre>
              </div>
            );
          case "ul":
            return (
              <ul
                key={block.key}
                className="list-disc space-y-1 pl-5 font-medium"
              >
                {block.items.map((item) => (
                  <li key={item.key}>{parseInline(item.text, item.key)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol
                key={block.key}
                className="list-decimal space-y-1 pl-5 font-medium"
              >
                {block.items.map((item) => (
                  <li key={item.key}>{parseInline(item.text, item.key)}</li>
                ))}
              </ol>
            );
          case "blockquote":
            return (
              <blockquote
                key={block.key}
                className="border-l-4 border-[#111111] bg-[#FFF3A3]/45 px-4 py-2.5 font-medium text-[#111111]"
              >
                {block.lines.map((line) => (
                  <p key={line.key}>{parseInline(line.text, line.key)}</p>
                ))}
              </blockquote>
            );
          case "table":
            return (
              <div
                key={block.key}
                className="overflow-x-auto border-2 border-[#111111] shadow-[3px_3px_0_#111111]"
              >
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead className="border-b-2 border-[#111111] bg-[#FFF3A3]">
                    <tr>
                      {block.headers.map((header) => (
                        <th
                          key={header.key}
                          className="border-r border-[#111111] p-2.5 font-black uppercase last:border-r-0"
                        >
                          {parseInline(header.text, header.key)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#111111]/30 bg-white">
                    {block.rows.map((row) => (
                      <tr key={row.key}>
                        {row.cells.map((cell) => (
                          <td
                            key={cell.key}
                            className="border-r border-[#111111]/30 p-2.5 last:border-r-0"
                          >
                            {parseInline(cell.text, cell.key)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "hr":
            return (
              <hr
                key={block.key}
                className="border-t-2 border-dashed border-[#111111]/40"
              />
            );
          case "paragraph":
            return (
              <p key={block.key} className="font-medium whitespace-pre-line">
                {block.lines.map((line, lineOffset) => (
                  <span key={line.key}>
                    {lineOffset > 0 ? "\n" : null}
                    {parseInline(line.text, line.key)}
                  </span>
                ))}
              </p>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
