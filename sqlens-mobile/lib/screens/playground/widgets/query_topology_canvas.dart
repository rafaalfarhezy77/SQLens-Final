import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import 'query_flow_graph.dart';

class _NodePalette {
  final Color bg;
  final Color border;
  final Color badgeBg;
  final Color text;

  const _NodePalette({
    required this.bg,
    required this.border,
    required this.badgeBg,
    required this.text,
  });
}

_NodePalette _paletteFor(QueryFlowNodeType type) {
  switch (type) {
    case QueryFlowNodeType.table:
      return const _NodePalette(
        bg: Color(0xFFE0F2FE),
        border: Color(0xFF0284C7),
        badgeBg: Color(0xFF0284C7),
        text: Color(0xFF0369A1),
      );
    case QueryFlowNodeType.join:
      return const _NodePalette(
        bg: Color(0xFFEDE9FE),
        border: Color(0xFF7C3AED),
        badgeBg: Color(0xFF7C3AED),
        text: Color(0xFF6D28D9),
      );
    case QueryFlowNodeType.where:
    case QueryFlowNodeType.having:
      return const _NodePalette(
        bg: Color(0xFFFEF3C7),
        border: Color(0xFFD97706),
        badgeBg: Color(0xFFD97706),
        text: Color(0xFFB45309),
      );
    case QueryFlowNodeType.groupBy:
      return const _NodePalette(
        bg: Color(0xFFDCFCE7),
        border: Color(0xFF16A34A),
        badgeBg: Color(0xFF16A34A),
        text: Color(0xFF15803D),
      );
    case QueryFlowNodeType.orderBy:
    case QueryFlowNodeType.limit:
      return const _NodePalette(
        bg: Color(0xFFF1F5F9),
        border: Color(0xFF475569),
        badgeBg: Color(0xFF475569),
        text: Color(0xFF334155),
      );
    case QueryFlowNodeType.result:
      return const _NodePalette(
        bg: Color(0xFFECFDF5),
        border: Color(0xFF059669),
        badgeBg: Color(0xFF059669),
        text: Color(0xFF047857),
      );
    default:
      return const _NodePalette(
        bg: Color(0xFFFFF3A3),
        border: Color(0xFFCA8A04),
        badgeBg: Color(0xFFCA8A04),
        text: Color(0xFFA16207),
      );
  }
}

IconData _iconFor(QueryFlowNodeType type) {
  switch (type) {
    case QueryFlowNodeType.table:
      return Icons.table_chart_outlined;
    case QueryFlowNodeType.join:
      return Icons.merge_type;
    case QueryFlowNodeType.where:
    case QueryFlowNodeType.having:
      return Icons.filter_alt_outlined;
    case QueryFlowNodeType.groupBy:
      return Icons.layers_outlined;
    case QueryFlowNodeType.orderBy:
      return Icons.swap_vert;
    case QueryFlowNodeType.limit:
      return Icons.vertical_align_top;
    case QueryFlowNodeType.result:
      return Icons.check_circle_outline;
    default:
      return Icons.view_column_outlined;
  }
}

class QueryTopologyCanvas extends StatefulWidget {
  final QueryFlowGraph graph;
  final String? selectedNodeId;
  final int? activeStepNumber;
  final ValueChanged<QueryFlowNode> onSelectNode;

  const QueryTopologyCanvas({
    super.key,
    required this.graph,
    required this.selectedNodeId,
    required this.activeStepNumber,
    required this.onSelectNode,
  });

  @override
  State<QueryTopologyCanvas> createState() => _QueryTopologyCanvasState();
}

class _QueryTopologyCanvasState extends State<QueryTopologyCanvas> {
  final TransformationController _transformController = TransformationController();
  Size _viewportSize = Size.zero;
  bool _hasAutoFit = false;

  @override
  void dispose() {
    _transformController.dispose();
    super.dispose();
  }

  @override
  void didUpdateWidget(covariant QueryTopologyCanvas oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.graph.nodes.length != widget.graph.nodes.length ||
        oldWidget.graph.width != widget.graph.width ||
        oldWidget.graph.height != widget.graph.height) {
      _hasAutoFit = false;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _fitToScreen();
      });
    }
  }

  void _fitToScreen() {
    if (_viewportSize == Size.zero || widget.graph.nodes.isEmpty) return;
    final padX = 24.0;
    final padY = 24.0;
    final scaleX = math.max(_viewportSize.width - padX, 120) / widget.graph.width;
    final scaleY = math.max(_viewportSize.height - padY, 120) / widget.graph.height;
    final scale = math.min(math.max(math.min(scaleX, scaleY), 0.45), 1.05);
    final tx = (_viewportSize.width - widget.graph.width * scale) / 2;
    final ty = math.max(12.0, (_viewportSize.height - widget.graph.height * scale) / 2);

    _transformController.value = Matrix4.identity()
      ..translateByDouble(tx, ty, 0, 1)
      ..scaleByDouble(scale, scale, 1, 1);
  }

  void _zoomBy(double factor) {
    final current = _transformController.value.clone();
    final currentScale = current.getMaxScaleOnAxis();
    final nextScale = (currentScale * factor).clamp(0.4, 2.0);
    final ratio = nextScale / currentScale;

    final cx = _viewportSize.width / 2;
    final cy = _viewportSize.height / 2;

    final next = Matrix4.identity()
      ..translateByDouble(cx, cy, 0, 1)
      ..scaleByDouble(ratio, ratio, 1, 1)
      ..translateByDouble(-cx, -cy, 0, 1)
      ..multiply(current);

    _transformController.value = next;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 340,
      decoration: BoxDecoration(
        color: const Color(0xFFFAF9F5),
        border: Border.all(color: AppColors.borderBlack, width: 2),
        boxShadow: AppColors.brutalistShadow(offset: 3),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final newSize = Size(constraints.maxWidth, constraints.maxHeight);
          if (_viewportSize != newSize) {
            _viewportSize = newSize;
            if (!_hasAutoFit) {
              _hasAutoFit = true;
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (mounted) _fitToScreen();
              });
            }
          }

          return ClipRect(
            child: Stack(
              children: [
                // Dot-grid background
                Positioned.fill(
                  child: CustomPaint(painter: _DotGridPainter()),
                ),

                // Interactive Pan/Zoom DAG
                InteractiveViewer(
                  transformationController: _transformController,
                  constrained: false,
                  boundaryMargin: const EdgeInsets.all(140),
                  minScale: 0.4,
                  maxScale: 2.0,
                  child: SizedBox(
                    width: widget.graph.width,
                    height: widget.graph.height,
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        // Edges & Arrows layer
                        Positioned.fill(
                          child: CustomPaint(
                            painter: _TopologyEdgesPainter(
                              edges: widget.graph.edges,
                              selectedNodeId: widget.selectedNodeId,
                            ),
                          ),
                        ),

                        // Edge row count pills
                        ...widget.graph.edges.map((edge) {
                          final midX = (edge.sourcePoint.dx + edge.targetPoint.dx) / 2;
                          final midY = (edge.sourcePoint.dy + edge.targetPoint.dy) / 2;
                          final isHighlighted = widget.selectedNodeId == edge.source ||
                              widget.selectedNodeId == edge.target;
                          return Positioned(
                            left: midX - 28,
                            top: midY - 10,
                            child: IgnorePointer(
                              child: Container(
                                width: 56,
                                height: 19,
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  color: isHighlighted ? AppColors.primaryYellow : AppColors.cardWhite,
                                  border: Border.all(
                                    color: AppColors.borderBlack,
                                    width: isHighlighted ? 1.5 : 1,
                                  ),
                                ),
                                child: Text(
                                  edge.label,
                                  style: const TextStyle(
                                    fontFamily: 'monospace',
                                    fontSize: 8.5,
                                    fontWeight: FontWeight.w900,
                                    color: AppColors.borderBlack,
                                  ),
                                ),
                              ),
                            ),
                          );
                        }),

                        // Node cards
                        ...widget.graph.nodes.map((node) => _buildNodeCard(node)),
                      ],
                    ),
                  ),
                ),

                // Floating Top-Left Hint Pill
                Positioned(
                  left: 8,
                  top: 8,
                  child: IgnorePointer(
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                      decoration: BoxDecoration(
                        color: AppColors.cardWhite.withValues(alpha: 0.92),
                        border: Border.all(color: AppColors.borderBlack, width: 1.2),
                      ),
                      child: const Text(
                        'Cubit zoom • Geser • Tap node',
                        style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ),

                // Floating Top-Right Zoom Controls
                Positioned(
                  right: 8,
                  top: 8,
                  child: Row(
                    children: [
                      _buildToolbarBtn(Icons.add, 'Perbesar', () => _zoomBy(1.2)),
                      const SizedBox(width: 4),
                      _buildToolbarBtn(Icons.remove, 'Perkecil', () => _zoomBy(0.8)),
                      const SizedBox(width: 4),
                      _buildToolbarBtn(Icons.fit_screen, 'Pas Layar', _fitToScreen),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildToolbarBtn(IconData icon, String tooltip, VoidCallback onTap) {
    return Tooltip(
      message: tooltip,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          width: 30,
          height: 30,
          decoration: BoxDecoration(
            color: AppColors.cardWhite,
            border: Border.all(color: AppColors.borderBlack, width: 1.5),
            boxShadow: const [BoxShadow(color: AppColors.borderBlack, offset: Offset(1.5, 1.5))],
          ),
          child: Icon(icon, size: 16, color: AppColors.borderBlack),
        ),
      ),
    );
  }

  Widget _buildNodeCard(QueryFlowNode node) {
    final palette = _paletteFor(node.type);
    final isSelected = widget.selectedNodeId == node.id ||
        (widget.selectedNodeId == null && widget.activeStepNumber == node.stepNumber);

    final rowText = node.type == QueryFlowNodeType.table
        ? '${node.outputRowCount} baris'
        : '${node.inputRowCount} → ${node.outputRowCount}';

    return Positioned(
      left: node.x,
      top: node.y,
      width: node.width,
      height: node.height,
      child: GestureDetector(
        onTap: () => widget.onSelectNode(node),
        child: Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: palette.bg,
            border: Border.all(
              color: isSelected ? AppColors.borderBlack : palette.border,
              width: isSelected ? 2.8 : 2,
            ),
            boxShadow: [
              BoxShadow(
                color: AppColors.borderBlack,
                offset: isSelected ? const Offset(4, 4) : const Offset(2, 2),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              // Top badge row
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                    color: palette.badgeBg,
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(_iconFor(node.type), size: 11, color: Colors.white),
                        const SizedBox(width: 3),
                        Text(
                          node.type.label,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 9,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.3,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Spacer(),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                    decoration: BoxDecoration(
                      color: AppColors.cardWhite,
                      border: Border.all(color: AppColors.borderBlack, width: 1),
                    ),
                    child: Text(
                      rowText,
                      style: const TextStyle(
                        fontFamily: 'monospace',
                        fontSize: 9,
                        fontWeight: FontWeight.w900,
                        color: AppColors.borderBlack,
                      ),
                    ),
                  ),
                ],
              ),

              // Operation / Title
              Text(
                node.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                  color: palette.text,
                ),
              ),

              // Subtitle / Operation expression
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                color: AppColors.cardWhite.withValues(alpha: 0.78),
                child: Text(
                  node.operation,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontFamily: 'monospace',
                    fontSize: 9.5,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textMain,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DotGridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = const Color(0xFFD6D3C9);
    const spacing = 20.0;
    for (var x = spacing / 2; x < size.width; x += spacing) {
      for (var y = spacing / 2; y < size.height; y += spacing) {
        canvas.drawCircle(Offset(x, y), 1.1, paint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _TopologyEdgesPainter extends CustomPainter {
  final List<QueryFlowEdge> edges;
  final String? selectedNodeId;

  _TopologyEdgesPainter({
    required this.edges,
    required this.selectedNodeId,
  });

  @override
  void paint(Canvas canvas, Size size) {
    for (final edge in edges) {
      final isHighlighted =
          selectedNodeId == edge.source || selectedNodeId == edge.target;
      final paint = Paint()
        ..color = isHighlighted ? const Color(0xFFD97706) : AppColors.borderBlack
        ..strokeWidth = isHighlighted ? 3.0 : 2.0
        ..style = PaintingStyle.stroke;

      final s = edge.sourcePoint;
      final t = edge.targetPoint;
      final dy = (t.dy - s.dy) * 0.55;

      final path = Path()
        ..moveTo(s.dx, s.dy)
        ..cubicTo(s.dx, s.dy + dy, t.dx, t.dy - dy, t.dx, t.dy - 6);
      canvas.drawPath(path, paint);

      // Filled arrowhead pointing downward into target node
      final arrowPaint = Paint()
        ..color = isHighlighted ? const Color(0xFFD97706) : AppColors.borderBlack
        ..style = PaintingStyle.fill;
      final arrow = Path()
        ..moveTo(t.dx, t.dy)
        ..lineTo(t.dx - 5.5, t.dy - 8.5)
        ..lineTo(t.dx + 5.5, t.dy - 8.5)
        ..close();
      canvas.drawPath(arrow, arrowPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _TopologyEdgesPainter oldDelegate) {
    return oldDelegate.selectedNodeId != selectedNodeId || oldDelegate.edges != edges;
  }
}
