import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  MarkdownContent,
  stripMarkdownPreview,
} from "@/components/learning/markdown-content";

describe("MarkdownContent", () => {
  it("renders headings, lists, code blocks, tables, and inline formatting", () => {
    const md = `# Judul Materi
## Subjudul

Ini paragraf dengan **tebal**, *miring*, dan \`SELECT 1\`.

- Poin satu
- Poin dua

\`\`\`sql
SELECT * FROM students;
\`\`\`

| Kolom | Fungsi |
| --- | --- |
| id | Primary key |

[Docs](https://www.postgresql.org/docs/)`;

    render(<MarkdownContent content={md} />);

    expect(
      screen.getByRole("heading", { name: "Judul Materi" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Subjudul" })).toBeInTheDocument();
    expect(screen.getByText("tebal").tagName).toBe("STRONG");
    expect(screen.getByText("miring").tagName).toBe("EM");
    expect(screen.getByText("SELECT 1").tagName).toBe("CODE");
    expect(screen.getByText("Poin satu")).toBeInTheDocument();
    expect(screen.getByText("SELECT * FROM students;")).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Primary key")).toBeInTheDocument();

    const link = screen.getByRole("link", { name: "Docs" });
    expect(link).toHaveAttribute("href", "https://www.postgresql.org/docs/");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("neutralizes javascript links and raw script tags", () => {
    const xss =
      'Aman <script>alert("xss")</script> dan [klik](javascript:alert(1)).';
    render(<MarkdownContent content={xss} />);

    expect(screen.queryByRole("link", { name: "klik" })).not.toBeInTheDocument();
    expect(screen.getByText("klik", { exact: false })).toBeInTheDocument();
    expect(document.querySelector("script")).toBeNull();
  });

  it("strips markdown syntax cleanly for card previews", () => {
    expect(
      stripMarkdownPreview("## Judul\nBelajar **JOIN** `INNER` ```sql\nSELECT 1;\n```"),
    ).toBe("Judul Belajar JOIN INNER [kode]");
  });
});
