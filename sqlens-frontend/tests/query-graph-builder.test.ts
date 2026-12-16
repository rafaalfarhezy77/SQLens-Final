import { describe, expect, it } from "vitest";

import { buildQueryFlowGraph } from "@/lib/playground/query-graph-builder";
import type { QueryStep } from "@/lib/playground/query-steps";

function makeStep(
  stepNumber: number,
  clause: string,
  title: string,
  extra: Partial<QueryStep> = {},
): QueryStep {
  return {
    stepNumber,
    clause,
    title,
    badge: clause,
    description: title,
    explanation: title,
    rowsBeforeCount: 4,
    rowsAfterCount: 2,
    rowEvaluations: [],
    ...extra,
  };
}

describe("buildQueryFlowGraph", () => {
  it("builds a linear graph for single-table queries with terminal RESULT node", () => {
    const graph = buildQueryFlowGraph([
      makeStep(1, "FROM", "Baca tabel sumber", {
        nodeId: "node-table-students",
        operationExpression: "FROM students",
      }),
      makeStep(2, "WHERE", "Saring baris", {
        nodeId: "node-where",
        operationExpression: "major = 'Informatika'",
      }),
      makeStep(3, "SELECT", "Pilih kolom hasil", {
        nodeId: "node-select",
        operationExpression: "name, major",
      }),
    ]);

    expect(graph.nodes.map((n) => n.id)).toEqual([
      "node-table-students",
      "node-where",
      "node-select",
      "node-terminal-result",
    ]);
    expect(graph.nodes[1]?.operation).toBe("major = 'Informatika'");
    expect(graph.edges).toHaveLength(3);
  });

  it("branches left and right source tables for single-JOIN queries", () => {
    const graph = buildQueryFlowGraph([
      makeStep(1, "FROM", "Baca tabel sumber", {
        nodeId: "node-table-students",
        rowsAfterCount: 8,
      }),
      makeStep(2, "JOIN", "Hubungkan baris yang cocok", {
        nodeId: "node-join-1",
        operationExpression: "INNER JOIN scores ON s.id = sc.student_id",
        joinDetails: {
          leftTable: "students",
          rightTable: "scores",
          leftKey: "s.id",
          rightKey: "sc.student_id",
          joinType: "INNER JOIN",
        },
      }),
      makeStep(3, "SELECT", "Pilih kolom hasil", { nodeId: "node-select" }),
    ]);

    const nodeIds = graph.nodes.map((n) => n.id);
    expect(nodeIds).toContain("node-table-students");
    expect(nodeIds).toContain("node-table-scores");
    const joinNode = graph.nodes.find((n) => n.id === "node-join-1");
    expect(joinNode?.parentIds).toEqual(["node-table-students", "node-table-scores"]);
    expect(joinNode?.operation).toBe("INNER JOIN scores ON s.id = sc.student_id");
  });

  it("creates distinct right-table source nodes for multi-JOIN queries", () => {
    const graph = buildQueryFlowGraph([
      makeStep(1, "FROM", "Baca tabel sumber", {
        nodeId: "node-table-customers",
        rowsAfterCount: 10,
      }),
      makeStep(2, "JOIN", "Join orders", {
        nodeId: "node-join-1",
        joinDetails: {
          leftTable: "customers",
          rightTable: "orders",
          leftKey: "c.id",
          rightKey: "o.customer_id",
          joinType: "JOIN",
        },
      }),
      makeStep(3, "JOIN", "Join order_items", {
        nodeId: "node-join-2",
        joinDetails: {
          leftTable: "orders",
          rightTable: "order_items",
          leftKey: "o.id",
          rightKey: "oi.order_id",
          joinType: "JOIN",
        },
      }),
      makeStep(4, "SELECT", "Pilih kolom hasil", { nodeId: "node-select" }),
    ]);

    const nodeIds = graph.nodes.map((n) => n.id);
    expect(nodeIds).toContain("node-table-customers");
    expect(nodeIds).toContain("node-table-orders");
    expect(nodeIds).toContain("node-table-order_items");

    const join2 = graph.nodes.find((n) => n.id === "node-join-2");
    expect(join2?.parentIds).toEqual(["node-join-1", "node-table-order_items"]);
    expect(
      graph.edges.some(
        (e) => e.source === "node-table-order_items" && e.target === "node-join-2",
      ),
    ).toBe(true);
  });
});
