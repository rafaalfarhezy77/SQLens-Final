import 'dart:math' as math;
import 'dart:ui';
import '../../../data/models/query_execution_model.dart';

enum QueryFlowNodeType {
  table,
  join,
  where,
  groupBy,
  having,
  select,
  distinct,
  orderBy,
  limit,
  union,
  result,
}

extension QueryFlowNodeTypeLabel on QueryFlowNodeType {
  String get label {
    switch (this) {
      case QueryFlowNodeType.table:
        return 'TABLE';
      case QueryFlowNodeType.join:
        return 'JOIN';
      case QueryFlowNodeType.where:
        return 'WHERE';
      case QueryFlowNodeType.groupBy:
        return 'GROUP_BY';
      case QueryFlowNodeType.having:
        return 'HAVING';
      case QueryFlowNodeType.select:
        return 'SELECT';
      case QueryFlowNodeType.distinct:
        return 'DISTINCT';
      case QueryFlowNodeType.orderBy:
        return 'ORDER_BY';
      case QueryFlowNodeType.limit:
        return 'LIMIT';
      case QueryFlowNodeType.union:
        return 'UNION';
      case QueryFlowNodeType.result:
        return 'RESULT';
    }
  }
}

QueryFlowNodeType inferQueryFlowNodeType(
  String clause,
  String badge, [
  String? explicitNodeType,
]) {
  final upper = '${explicitNodeType ?? ''} $clause $badge'.toUpperCase();
  if (upper.contains('JOIN')) return QueryFlowNodeType.join;
  if (upper.contains('WHERE') || upper.contains('FILTER')) return QueryFlowNodeType.where;
  if (upper.contains('GROUP_BY') || upper.contains('GROUP BY') || upper.contains('GROUP')) {
    return QueryFlowNodeType.groupBy;
  }
  if (upper.contains('HAVING')) return QueryFlowNodeType.having;
  if (upper.contains('ORDER_BY') || upper.contains('ORDER BY') || upper.contains('SORT')) {
    return QueryFlowNodeType.orderBy;
  }
  if (upper.contains('DISTINCT')) return QueryFlowNodeType.distinct;
  if (upper.contains('LIMIT')) return QueryFlowNodeType.limit;
  if (upper.contains('UNION')) return QueryFlowNodeType.union;
  if (upper.contains('SELECT') || upper.contains('PROJECTION')) return QueryFlowNodeType.select;
  if (upper.contains('FROM') || upper.contains('TABLE')) return QueryFlowNodeType.table;
  return QueryFlowNodeType.select;
}

class QueryFlowNode {
  final String id;
  final int stepNumber;
  final QueryFlowNodeType type;
  final String label;
  final String subtitle;
  final String operation;
  final String explanation;
  final int inputRowCount;
  final int outputRowCount;
  final int rowDiff;
  final List<QueryStepRowModel> evaluations;
  final JoinDetailsModel? joinDetails;
  final List<String> parentIds;
  final double x;
  final double y;
  final double width;
  final double height;
  final int layer;

  const QueryFlowNode({
    required this.id,
    required this.stepNumber,
    required this.type,
    required this.label,
    required this.subtitle,
    required this.operation,
    required this.explanation,
    required this.inputRowCount,
    required this.outputRowCount,
    required this.rowDiff,
    required this.evaluations,
    this.joinDetails,
    required this.parentIds,
    required this.x,
    required this.y,
    required this.width,
    required this.height,
    required this.layer,
  });
}

class QueryFlowEdge {
  final String id;
  final String source;
  final String target;
  final int rowCount;
  final String label;
  final Offset sourcePoint;
  final Offset targetPoint;

  const QueryFlowEdge({
    required this.id,
    required this.source,
    required this.target,
    required this.rowCount,
    required this.label,
    required this.sourcePoint,
    required this.targetPoint,
  });
}

class QueryFlowGraph {
  final List<QueryFlowNode> nodes;
  final List<QueryFlowEdge> edges;
  final double width;
  final double height;

  const QueryFlowGraph({
    required this.nodes,
    required this.edges,
    required this.width,
    required this.height,
  });
}

class _RawFlowNode {
  final String id;
  final int stepNumber;
  final QueryFlowNodeType type;
  final String label;
  final String subtitle;
  final String operation;
  final String explanation;
  final int inputRowCount;
  final int outputRowCount;
  final List<QueryStepRowModel> evaluations;
  final JoinDetailsModel? joinDetails;
  final List<String> parentIds;
  final int layer;

  _RawFlowNode({
    required this.id,
    required this.stepNumber,
    required this.type,
    required this.label,
    required this.subtitle,
    required this.operation,
    required this.explanation,
    required this.inputRowCount,
    required this.outputRowCount,
    required this.evaluations,
    this.joinDetails,
    required this.parentIds,
    required this.layer,
  });
}

const double _kNodeWidth = 210;
const double _kNodeHeight = 84;
const double _kHorizontalGap = 44;
const double _kVerticalGap = 78;
const double _kPadX = 48;
const double _kPadTop = 36;
const double _kPadBottom = 48;

QueryFlowGraph buildQueryFlowGraph(List<QueryStepModel> steps) {
  if (steps.isEmpty) {
    return const QueryFlowGraph(nodes: [], edges: [], width: 400, height: 300);
  }

  final rawNodes = <_RawFlowNode>[];
  final joinSteps = steps.where((s) => s.joinDetails != null).toList();
  final createdTableNodes = <String>{};

  QueryStepModel? fromStep;
  for (final s in steps) {
    if (inferQueryFlowNodeType(s.clause, s.badge, s.nodeType) == QueryFlowNodeType.table) {
      fromStep = s;
      break;
    }
  }
  final fromStepNumber = fromStep?.stepNumber ?? 1;

  var currentParentIds = <String>[];
  var currentLayer = 0;

  for (final step in steps) {
    final type = step.joinDetails != null
        ? QueryFlowNodeType.join
        : inferQueryFlowNodeType(step.clause, step.badge, step.nodeType);

    if (joinSteps.isNotEmpty && type == QueryFlowNodeType.table) {
      final firstJoin = joinSteps.first.joinDetails;
      final leftTable = (firstJoin?.leftTable.isNotEmpty == true) ? firstJoin!.leftTable : 'source';
      final leftNodeId = 'node-table-${leftTable.toLowerCase()}';
      if (!createdTableNodes.contains(leftNodeId)) {
        createdTableNodes.add(leftNodeId);
        rawNodes.add(_RawFlowNode(
          id: leftNodeId,
          stepNumber: step.stepNumber,
          type: QueryFlowNodeType.table,
          label: 'TABLE: $leftTable',
          subtitle: 'Relasi Sumber Primer',
          operation: 'FROM $leftTable',
          explanation: step.explanation,
          inputRowCount: 0,
          outputRowCount: step.rowsAfterCount > 0 ? (step.rowsAfterCount / 2).ceil() : 4,
          evaluations: step.rowEvaluations,
          parentIds: List<String>.from(currentParentIds),
          layer: currentLayer,
        ));
        currentParentIds = [leftNodeId];
        currentLayer++;
      }
      continue;
    }

    final nodeId = (step.nodeId != null && step.nodeId!.isNotEmpty)
        ? step.nodeId!
        : 'node-step-${step.stepNumber}';
    final stepParentIds = List<String>.from(currentParentIds);

    if (step.joinDetails != null) {
      final rightTable = step.joinDetails!.rightTable;
      final rightNodeId = 'node-table-${rightTable.toLowerCase()}';
      if (!createdTableNodes.contains(rightNodeId)) {
        createdTableNodes.add(rightNodeId);
        rawNodes.add(_RawFlowNode(
          id: rightNodeId,
          stepNumber: fromStepNumber,
          type: QueryFlowNodeType.table,
          label: 'TABLE: $rightTable',
          subtitle: 'Relasi Sumber Sekunder',
          operation: 'JOIN $rightTable',
          explanation: fromStep?.explanation ?? 'Tabel kedua yang digabungkan pada operasi JOIN.',
          inputRowCount: 0,
          outputRowCount: (fromStep != null && fromStep.rowsAfterCount > 0)
              ? (fromStep.rowsAfterCount / 2).floor()
              : 4,
          evaluations: fromStep?.rowEvaluations ?? step.rowEvaluations,
          parentIds: const [],
          layer: math.max(0, currentLayer - 1),
        ));
      }
      if (!stepParentIds.contains(rightNodeId)) {
        stepParentIds.add(rightNodeId);
      }
    }

    rawNodes.add(_RawFlowNode(
      id: nodeId,
      stepNumber: step.stepNumber,
      type: type,
      label: '${type.label}: ${step.title}',
      subtitle: step.clause,
      operation: (step.operationExpression != null && step.operationExpression!.isNotEmpty)
          ? step.operationExpression!
          : step.clause,
      explanation: step.explanation,
      inputRowCount: step.rowsBeforeCount,
      outputRowCount: step.rowsAfterCount,
      evaluations: step.rowEvaluations,
      joinDetails: step.joinDetails,
      parentIds: stepParentIds,
      layer: currentLayer,
    ));

    currentParentIds = [nodeId];
    currentLayer++;
  }

  // Always append terminal RESULT node
  final lastStep = steps.last;
  final finalRowCount = lastStep.rowsAfterCount;
  rawNodes.add(_RawFlowNode(
    id: 'node-terminal-result',
    stepNumber: steps.length + 1,
    type: QueryFlowNodeType.result,
    label: 'RESULT: Hasil Akhir',
    subtitle: '$finalRowCount baris dihasilkan',
    operation: 'RESULT SET',
    explanation: 'Kumpulan baris akhir yang dikembalikan ke tabel output setelah seluruh klausa selesai dijalankan.',
    inputRowCount: finalRowCount,
    outputRowCount: finalRowCount,
    evaluations: lastStep.rowEvaluations,
    parentIds: currentParentIds,
    layer: currentLayer,
  ));

  // Group into layers
  final layerMap = <int, List<_RawFlowNode>>{};
  for (final n in rawNodes) {
    layerMap.putIfAbsent(n.layer, () => []).add(n);
  }

  final sortedLayerKeys = layerMap.keys.toList()..sort();
  var maxNodesInLayer = 1;
  for (final list in layerMap.values) {
    if (list.length > maxNodesInLayer) maxNodesInLayer = list.length;
  }

  final canvasWidth = math.max(
    360.0,
    maxNodesInLayer * _kNodeWidth + (maxNodesInLayer - 1) * _kHorizontalGap + _kPadX * 2,
  );
  final canvasHeight = math.max(
    260.0,
    sortedLayerKeys.length * _kNodeHeight +
        math.max(0, sortedLayerKeys.length - 1) * _kVerticalGap +
        _kPadTop +
        _kPadBottom,
  );
  final centerX = canvasWidth / 2;

  final nodes = <QueryFlowNode>[];
  final nodeMap = <String, QueryFlowNode>{};

  for (var rowIdx = 0; rowIdx < sortedLayerKeys.length; rowIdx++) {
    final layerKey = sortedLayerKeys[rowIdx];
    final layerNodes = layerMap[layerKey]!;
    final totalLayerWidth =
        layerNodes.length * _kNodeWidth + (layerNodes.length - 1) * _kHorizontalGap;
    final startX = centerX - totalLayerWidth / 2;
    final y = _kPadTop + rowIdx * (_kNodeHeight + _kVerticalGap);

    for (var i = 0; i < layerNodes.length; i++) {
      final rn = layerNodes[i];
      final x = startX + i * (_kNodeWidth + _kHorizontalGap);
      final node = QueryFlowNode(
        id: rn.id,
        stepNumber: rn.stepNumber,
        type: rn.type,
        label: rn.label,
        subtitle: rn.subtitle,
        operation: rn.operation,
        explanation: rn.explanation,
        inputRowCount: rn.inputRowCount,
        outputRowCount: rn.outputRowCount,
        rowDiff: rn.outputRowCount - rn.inputRowCount,
        evaluations: rn.evaluations,
        joinDetails: rn.joinDetails,
        parentIds: rn.parentIds,
        x: x,
        y: y,
        width: _kNodeWidth,
        height: _kNodeHeight,
        layer: rowIdx,
      );
      nodes.add(node);
      nodeMap[node.id] = node;
    }
  }

  final edges = <QueryFlowEdge>[];
  for (final node in nodes) {
    for (final parentId in node.parentIds) {
      final parent = nodeMap[parentId];
      if (parent == null) continue;
      final sourcePoint = Offset(parent.x + parent.width / 2, parent.y + parent.height);
      final targetPoint = Offset(node.x + node.width / 2, node.y);
      edges.add(QueryFlowEdge(
        id: 'edge-${parent.id}->${node.id}',
        source: parent.id,
        target: node.id,
        rowCount: parent.outputRowCount,
        label: '${parent.outputRowCount} baris',
        sourcePoint: sourcePoint,
        targetPoint: targetPoint,
      ));
    }
  }

  return QueryFlowGraph(
    nodes: nodes,
    edges: edges,
    width: canvasWidth,
    height: canvasHeight,
  );
}
