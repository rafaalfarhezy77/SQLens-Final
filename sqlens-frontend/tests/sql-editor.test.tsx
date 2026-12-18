import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}));

import { SqlEditor } from "@/components/playground/sql-editor";

describe("SqlEditor", () => {
  beforeEach(() => {
    push.mockReset();
  });

  it("announces validation errors and associates them with the editor", async () => {
    const user = userEvent.setup();
    render(<SqlEditor initialQuery="SELECT * FROM students;" />);

    const editor = screen.getByLabelText("Editor Kode SQL");
    await user.clear(editor);
    await user.click(screen.getByRole("button", { name: "Jalankan Query" }));

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(editor).toHaveAttribute("aria-invalid", "true");
    expect(editor).toHaveAttribute("aria-describedby", "sql-query-error");
    expect(push).not.toHaveBeenCalled();
  });

  it("uses a preset and sends a valid query through Next navigation", async () => {
    const user = userEvent.setup();
    render(<SqlEditor initialQuery="SELECT * FROM students;" />);

    await user.click(screen.getByRole("button", { name: "Nilai di Atas 80" }));
    await user.click(screen.getByRole("button", { name: "Jalankan Query" }));

    expect(push).toHaveBeenCalledWith(
      "/dashboard/playground?q=SELECT+*+FROM+scores+WHERE+score+%3E%3D+80%3B",
      { scroll: false },
    );
  });

  it("resets the editor through the canonical playground route", async () => {
    const user = userEvent.setup();
    render(<SqlEditor initialQuery="SELECT * FROM students;" />);

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(push).toHaveBeenCalledWith("/dashboard/playground", {
      scroll: false,
    });
  });

  it("synchronizes editor text when initialQuery changes", () => {
    const { rerender } = render(
      <SqlEditor initialQuery="SELECT * FROM students;" />,
    );
    const editor = screen.getByLabelText(
      "Editor Kode SQL",
    ) as HTMLTextAreaElement;
    expect(editor.value).toBe("SELECT * FROM students;");

    rerender(<SqlEditor initialQuery="SELECT * FROM products;" />);
    expect(editor.value).toBe("SELECT * FROM products;");
  });

  it("hides developer jargon and supports copying SQL to clipboard", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<SqlEditor initialQuery="SELECT * FROM students;" />);

    expect(screen.queryByText(/Skema Zod Aman/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Validasi Query Otomatis/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Salin Query SQL/i }));
    expect(writeText).toHaveBeenCalledWith("SELECT * FROM students;");
    expect(screen.getByText(/Tersalin!/i)).toBeInTheDocument();
  });
});
