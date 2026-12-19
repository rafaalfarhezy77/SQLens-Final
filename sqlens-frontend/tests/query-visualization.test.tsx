import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { QueryVisualization } from "@/components/playground/query-visualization";
import type { QueryStep } from "@/lib/playground/query-steps";
import { usePlaygroundUiStore } from "@/lib/stores/playground-ui-store";

const baseStep: QueryStep = {
  stepNumber: 1,
  clause: "FROM students",
  title: "Source",
  badge: "01 / FROM",
  description: "Load rows",
  explanation: "Rows are loaded.",
  rowsBeforeCount: 1,
  rowsAfterCount: 1,
  rowEvaluations: [
    {
      id: "row-1",
      data: { name: "Andi" },
      status: "source",
      statusText: "LOADED",
      reason: "Source row",
    },
    {
      id: "row-2",
      data: { name: "Budi" },
      status: "keep",
      statusText: "KEEP",
      reason: "Kept row",
    },
    {
      id: "row-3",
      data: { name: "Citra" },
      status: "filtered",
      statusText: "FILTERED",
      reason: "Filtered row",
    },
    {
      id: "row-4",
      data: { name: "Dian" },
      status: "joined",
      statusText: "MATCHED",
      reason: "Joined row",
    },
  ],
};

describe("QueryVisualization", () => {
  beforeEach(() => {
    usePlaygroundUiStore.setState({ activeVisualizationStepId: null });
  });

  it("renders JOIN details only for a step with JOIN metadata", () => {
    render(
      <QueryVisualization
        steps={[
          baseStep,
          {
            ...baseStep,
            stepNumber: 2,
            title: "Join",
            joinDetails: {
              leftTable: "students",
              rightTable: "scores",
              leftKey: "id",
              rightKey: "student_id",
              joinType: "INNER JOIN",
            },
          },
        ]}
      />,
    );

    expect(screen.getByText("INNER JOIN")).toBeInTheDocument();
    expect(screen.getByText("students.id")).toBeInTheDocument();
  });

  it("updates the selected visualization step through the UI control", async () => {
    const user = userEvent.setup();
    render(<QueryVisualization steps={[baseStep]} />);

    await user.click(screen.getByRole("button", { name: "01 FROM" }));
    expect(usePlaygroundUiStore.getState().activeVisualizationStepId).toBe(1);
  });

  it("renders the Packet Tracer topology canvas with zoom/pan controls", () => {
    render(<QueryVisualization steps={[baseStep]} />);
    expect(screen.getByText("PACKET TRACER TOPOLOGY")).toBeInTheDocument();
    expect(screen.getByTitle("Paskan ke Layar (Fit to Screen)")).toBeInTheDocument();
    expect(screen.getByTitle("Perbesar (Zoom In)")).toBeInTheDocument();
  });

  it("supports playback transport controls to play and step forward", async () => {
    const user = userEvent.setup();
    render(
      <QueryVisualization
        steps={[
          baseStep,
          {
            ...baseStep,
            stepNumber: 2,
            clause: "WHERE score >= 80",
            title: "Filter",
            badge: "02 / WHERE",
          },
        ]}
      />,
    );

    const playBtn = screen.getByRole("button", { name: /PLAY/i });
    expect(playBtn).toBeInTheDocument();
    await user.click(playBtn);
    expect(screen.getByRole("button", { name: /PAUSE/i })).toBeInTheDocument();

    const nextBtn = screen.getByTitle("Langkah Selanjutnya (Next)");
    await user.click(nextBtn);
    expect(usePlaygroundUiStore.getState().activeVisualizationStepId).toBe(1);
  });

  it("opens node detail inspector when a node is clicked", async () => {
    const user = userEvent.setup();
    render(<QueryVisualization steps={[baseStep]} query="SELECT name FROM students;" />);

    const nodeButtons = screen.getAllByRole("button");
    const nodeEl = nodeButtons.find((btn) => btn.textContent?.includes("FROM students"));
    if (nodeEl) {
      await user.click(nodeEl);
      expect(screen.getByText("TANYA AI TUTOR TENTANG TAHAP INI")).toBeInTheDocument();
    }
  });

  it("switches view modes between topology, split, and cards", async () => {
    const user = userEvent.setup();
    render(<QueryVisualization steps={[baseStep]} />);

    const cardsTab = screen.getByRole("button", { name: /Daftar Rinci/i });
    await user.click(cardsTab);
    expect(screen.queryByText("PACKET TRACER TOPOLOGY")).not.toBeInTheDocument();

    const topoTab = screen.getByRole("button", { name: /Topologi/i });
    await user.click(topoTab);
    expect(screen.getByText("PACKET TRACER TOPOLOGY")).toBeInTheDocument();
  });

  it("renders dynamic StepNavigator pills for simple 2-step queries without JOIN", () => {
    const simpleSteps: QueryStep[] = [
      { ...baseStep, stepNumber: 1, clause: "SELECT", nodeType: "SELECT" },
      { ...baseStep, stepNumber: 2, clause: "FROM", nodeType: "TABLE" },
    ];
    render(<QueryVisualization steps={simpleSteps} />);

    expect(screen.getByRole("button", { name: "01 SELECT" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "02 FROM" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "02 JOIN" }),
    ).not.toBeInTheDocument();
  });

  it("renders accurate StepNavigator labels for 8-step multi-clause queries in writing order", () => {
    const multiClauseSteps: QueryStep[] = [
      { ...baseStep, stepNumber: 1, clause: "SELECT", nodeType: "SELECT" },
      { ...baseStep, stepNumber: 2, clause: "FROM", nodeType: "TABLE" },
      { ...baseStep, stepNumber: 3, clause: "JOIN", nodeType: "JOIN" },
      { ...baseStep, stepNumber: 4, clause: "WHERE", nodeType: "WHERE" },
      { ...baseStep, stepNumber: 5, clause: "GROUP BY", nodeType: "GROUP_BY" },
      { ...baseStep, stepNumber: 6, clause: "HAVING", nodeType: "HAVING" },
      { ...baseStep, stepNumber: 7, clause: "ORDER BY", nodeType: "ORDER_BY" },
      { ...baseStep, stepNumber: 8, clause: "LIMIT", nodeType: "LIMIT" },
    ];
    render(<QueryVisualization steps={multiClauseSteps} />);

    expect(screen.getByRole("button", { name: "01 SELECT" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "02 FROM" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "03 JOIN" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "04 WHERE" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "05 GROUP BY" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "06 HAVING" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "07 ORDER BY" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "08 LIMIT" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /STEP$/ }),
    ).not.toBeInTheDocument();
  });

  it("docks topology control bar outside the graph canvas and renders mobile stacked cards", () => {
    render(<QueryVisualization steps={[baseStep]} />);

    const controlBar = screen.getByTestId("topology-control-bar");
    expect(controlBar).toHaveTextContent("PACKET TRACER TOPOLOGY");
    expect(controlBar).toContainElement(
      screen.getByTitle("Perbesar (Zoom In)"),
    );
    expect(controlBar.className).not.toContain("absolute");

    const mobileCards = screen.getByTestId("mobile-step-evaluations");
    expect(mobileCards).toHaveTextContent("Alasan Evaluasi Engine");
    expect(mobileCards).toHaveTextContent("Source row");
  });

  it("avoids duplicate Step Card description text and avoids double JOIN table prefix", () => {
    const duplicateDescStep: QueryStep = {
      ...baseStep,
      stepNumber: 2,
      clause: "JOIN scores ON students.id = scores.student_id",
      title: "Join",
      description: "INNER JOIN dievaluasi dengan kondisi students.id = scores.student_id.",
      explanation: "INNER JOIN dievaluasi dengan kondisi students.id = scores.student_id.",
      joinDetails: {
        leftTable: "students",
        rightTable: "scores",
        leftKey: "students.id",
        rightKey: "scores.student_id",
        joinType: "INNER JOIN",
      },
    };

    render(<QueryVisualization steps={[baseStep, duplicateDescStep]} />);

    expect(
      screen.getAllByText(
        "INNER JOIN dievaluasi dengan kondisi students.id = scores.student_id.",
      ),
    ).toHaveLength(1);
    expect(screen.queryByText("students.students.id")).not.toBeInTheDocument();
    expect(screen.queryByText("scores.scores.student_id")).not.toBeInTheDocument();
  });

  it("renders compact non-truncating status labels in node detail panel", async () => {
    const user = userEvent.setup();
    const longStatusStep: QueryStep = {
      ...baseStep,
      rowEvaluations: [
        {
          id: "r1",
          data: { id: 1 },
          status: "source",
          statusText: "Dipertahankan",
          reason: "Baris sumber",
        },
      ],
    };
    render(<QueryVisualization steps={[longStatusStep]} />);

    const nodeButtons = screen.getAllByRole("button");
    const nodeEl = nodeButtons.find((btn) => btn.textContent?.includes("FROM students"));
    expect(nodeEl).toBeDefined();
    if (nodeEl) {
      await user.click(nodeEl);
      expect(screen.queryByText("Dipertahankan")).not.toBeInTheDocument();
      expect(screen.getAllByText("SOURCE").length).toBeGreaterThanOrEqual(1);
    }
  });
});

