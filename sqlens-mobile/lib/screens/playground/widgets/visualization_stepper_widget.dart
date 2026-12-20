import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/widgets/ai_selectable_area.dart';
import '../../../core/widgets/brutalist_card.dart';
import '../../../data/models/query_execution_model.dart';
import '../../../providers/playground_provider.dart';
import 'query_flow_graph.dart';
import 'query_topology_canvas.dart';

class VisualizationStepperWidget extends StatefulWidget {
  final List<QueryStepModel> steps;

  const VisualizationStepperWidget({super.key, required this.steps});

  @override
  State<VisualizationStepperWidget> createState() =>
      _VisualizationStepperWidgetState();
}

class _VisualizationStepperWidgetState extends State<VisualizationStepperWidget> {
  bool _isTopologyMode = true;
  String? _selectedNodeId;
  Timer? _playbackTimer;
  bool _isPlaying = false;
  QueryFlowGraph _cachedGraph =
      const QueryFlowGraph(nodes: [], edges: [], width: 400, height: 300);

  @override
  void initState() {
    super.initState();
    _rebuildGraph();
  }

  @override
  void didUpdateWidget(covariant VisualizationStepperWidget oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.steps != widget.steps) {
      _stopPlayback();
      _selectedNodeId = null;
      _rebuildGraph();
    }
  }

  @override
  void dispose() {
    _stopPlayback();
    super.dispose();
  }

  void _rebuildGraph() {
    _cachedGraph = buildQueryFlowGraph(widget.steps);
    if (_selectedNodeId == null && _cachedGraph.nodes.isNotEmpty) {
      _selectedNodeId = _cachedGraph.nodes.first.id;
    }
  }

  void _stopPlayback() {
    _playbackTimer?.cancel();
    _playbackTimer = null;
    if (_isPlaying) {
      _isPlaying = false;
    }
  }

  void _togglePlayback() {
    final nodes = _cachedGraph.nodes;
    if (nodes.isEmpty) return;

    if (_isPlaying) {
      setState(() => _stopPlayback());
      return;
    }

    setState(() {
      _isPlaying = true;
      final currentIdx = _currentNodeIndex(nodes);
      if (currentIdx >= nodes.length - 1) {
        _selectNode(nodes.first);
      }
    });

    _playbackTimer = Timer.periodic(const Duration(milliseconds: 1400), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      final currentIdx = _currentNodeIndex(_cachedGraph.nodes);
      if (currentIdx < _cachedGraph.nodes.length - 1) {
        setState(() {
          _selectNode(_cachedGraph.nodes[currentIdx + 1]);
        });
      } else {
        setState(() => _stopPlayback());
      }
    });
  }

  int _currentNodeIndex(List<QueryFlowNode> nodes) {
    if (nodes.isEmpty) return 0;
    final idx = nodes.indexWhere((n) => n.id == _selectedNodeId);
    return idx >= 0 ? idx : 0;
  }

  void _selectNode(QueryFlowNode node) {
    _selectedNodeId = node.id;
    final playground = context.read<PlaygroundProvider>();
    final stepIdx = widget.steps.indexWhere((s) => s.stepNumber == node.stepNumber);
    if (stepIdx >= 0) {
      playground.setSelectedStep(stepIdx);
    }
  }

  Color _getStatusBgColor(String status) {
    switch (status.toLowerCase()) {
      case 'keep':
        return AppColors.successGreenLight;
      case 'filtered':
        return AppColors.errorRedLight;
      case 'joined':
        return AppColors.accentBlueLight;
      default:
        return AppColors.backgroundLight;
    }
  }

  Color _getStatusTextColor(String status) {
    switch (status.toLowerCase()) {
      case 'keep':
        return AppColors.successGreenDark;
      case 'filtered':
        return AppColors.errorRed;
      case 'joined':
        return AppColors.accentBlue;
      default:
        return AppColors.textMain;
    }
  }

  @override
  Widget build(BuildContext context) {
    if (widget.steps.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: BrutalistCard(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: const [
                Icon(Icons.account_tree_outlined, size: 48, color: AppColors.textMuted),
                SizedBox(height: 12),
                Text(
                  'BELUM ADA VISUALISASI',
                  style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
                ),
                SizedBox(height: 6),
                Text(
                  'Tulis query SQL pada tab Editor lalu tekan "JALANKAN QUERY" untuk melihat topologi alur data.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12.5, color: AppColors.textMuted, height: 1.4),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final playground = context.watch<PlaygroundProvider>();
    final selectedIdx = playground.selectedStepIndex.clamp(0, widget.steps.length - 1);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Mode Toggle Bar: TOPOLOGI | DAFTAR RINCI
          Container(
            decoration: BoxDecoration(
              color: AppColors.cardWhite,
              border: Border.all(color: AppColors.borderBlack, width: 2),
              boxShadow: AppColors.brutalistShadow(offset: 2),
            ),
            child: Row(
              children: [
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _isTopologyMode = true),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      color: _isTopologyMode ? AppColors.primaryYellow : AppColors.cardWhite,
                      child: const Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.account_tree_outlined, size: 16, color: AppColors.borderBlack),
                          SizedBox(width: 6),
                          Text(
                            'TOPOLOGI',
                            style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12, letterSpacing: 0.4),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                Container(width: 2, height: 38, color: AppColors.borderBlack),
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() {
                      _stopPlayback();
                      _isTopologyMode = false;
                    }),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      color: !_isTopologyMode ? AppColors.primaryYellow : AppColors.cardWhite,
                      child: const Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.view_list_outlined, size: 16, color: AppColors.borderBlack),
                          SizedBox(width: 6),
                          Text(
                            'DAFTAR RINCI',
                            style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12, letterSpacing: 0.4),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          if (_isTopologyMode)
            _buildTopologyView(playground)
          else
            _buildDetailedListView(playground, selectedIdx),
        ],
      ),
    );
  }

  Widget _buildTopologyView(PlaygroundProvider playground) {
    final graph = _cachedGraph;
    final nodes = graph.nodes;
    final currentIdx = _currentNodeIndex(nodes);
    final selectedNode = nodes[currentIdx];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Interactive DAG Canvas (kept outside AiSelectableArea so pan/zoom works smoothly)
        QueryTopologyCanvas(
          graph: graph,
          selectedNodeId: selectedNode.id,
          activeStepNumber: selectedNode.stepNumber,
          onSelectNode: (node) {
            setState(() {
              _stopPlayback();
              _selectNode(node);
            });
          },
        ),
        const SizedBox(height: 12),

        // Playback Control Bar
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          decoration: BoxDecoration(
            color: AppColors.cardWhite,
            border: Border.all(color: AppColors.borderBlack, width: 2),
            boxShadow: AppColors.brutalistShadow(offset: 2),
          ),
          child: Row(
            children: [
              _buildPlaybackBtn(
                icon: Icons.skip_previous,
                enabled: currentIdx > 0,
                onTap: () {
                  setState(() {
                    _stopPlayback();
                    _selectNode(nodes[currentIdx - 1]);
                  });
                },
              ),
              const SizedBox(width: 6),
              GestureDetector(
                onTap: _togglePlayback,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: AppColors.primaryYellow,
                    border: Border.all(color: AppColors.borderBlack, width: 1.5),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _isPlaying ? Icons.pause : Icons.play_arrow,
                        size: 16,
                        color: AppColors.borderBlack,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        _isPlaying ? 'JEDA' : 'PUTAR',
                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 6),
              _buildPlaybackBtn(
                icon: Icons.skip_next,
                enabled: currentIdx < nodes.length - 1,
                onTap: () {
                  setState(() {
                    _stopPlayback();
                    _selectNode(nodes[currentIdx + 1]);
                  });
                },
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                color: AppColors.backgroundLight,
                child: Text(
                  'Node ${currentIdx + 1} / ${nodes.length}',
                  style: const TextStyle(
                    fontFamily: 'monospace',
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // Selected Node Detail Panel + Row Evaluations (selectable for Ask AI Tutor)
        AiSelectableArea(
          sourceLabel: 'Visualisasi SQL',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              BrutalistCard(
                backgroundColor: AppColors.cardWhite,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: AppColors.primaryYellow,
                            border: Border.all(color: AppColors.borderBlack, width: 1.5),
                          ),
                          child: Text(
                            selectedNode.type.label,
                            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            selectedNode.type == QueryFlowNodeType.table
                                ? '${selectedNode.outputRowCount} baris sumber'
                                : '${selectedNode.inputRowCount} → ${selectedNode.outputRowCount} baris',
                            textAlign: TextAlign.end,
                            style: const TextStyle(
                              fontFamily: 'monospace',
                              fontWeight: FontWeight.bold,
                              fontSize: 11,
                              color: AppColors.textMuted,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(
                      selectedNode.label,
                      style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15.5),
                    ),
                    const SizedBox(height: 6),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                      color: AppColors.backgroundLight,
                      child: Text(
                        selectedNode.operation,
                        style: const TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      selectedNode.explanation,
                      style: const TextStyle(fontSize: 13.5, color: AppColors.textMuted, height: 1.45),
                    ),
                    if (selectedNode.joinDetails != null)
                      _buildJoinDetailsBox(selectedNode.joinDetails!),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              _buildEvaluationsList(selectedNode.evaluations),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildPlaybackBtn({
    required IconData icon,
    required bool enabled,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: enabled ? onTap : null,
      child: Opacity(
        opacity: enabled ? 1.0 : 0.35,
        child: Container(
          width: 32,
          height: 30,
          decoration: BoxDecoration(
            color: AppColors.backgroundLight,
            border: Border.all(color: AppColors.borderBlack, width: 1.5),
          ),
          child: Icon(icon, size: 18, color: AppColors.borderBlack),
        ),
      ),
    );
  }

  Widget _buildDetailedListView(PlaygroundProvider playground, int selectedIdx) {
    final currentStep = widget.steps[selectedIdx];

    return AiSelectableArea(
      sourceLabel: 'Visualisasi SQL',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Step Selector Stepper Chips
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: List.generate(widget.steps.length, (idx) {
                final s = widget.steps[idx];
                final isSelected = idx == selectedIdx;
                return Padding(
                  padding: const EdgeInsets.only(right: 8.0),
                  child: GestureDetector(
                    onTap: () => playground.setSelectedStep(idx),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(
                        color: isSelected ? AppColors.primaryYellow : AppColors.cardWhite,
                        border: Border.all(color: AppColors.borderBlack, width: 2),
                        boxShadow: isSelected
                            ? AppColors.brutalistShadow(offset: 2.5)
                            : const [BoxShadow(color: AppColors.borderBlack, offset: Offset(1, 1))],
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 20,
                            height: 20,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: isSelected ? AppColors.borderBlack : AppColors.backgroundLight,
                              shape: BoxShape.circle,
                            ),
                            child: Text(
                              '${s.stepNumber}',
                              style: TextStyle(
                                color: isSelected ? AppColors.cardWhite : AppColors.borderBlack,
                                fontSize: 11,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            s.clause,
                            style: const TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 12,
                              color: AppColors.borderBlack,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }),
            ),
          ),
          const SizedBox(height: 16),

          // Active Step Card
          BrutalistCard(
            backgroundColor: AppColors.cardWhite,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppColors.primaryYellow,
                          border: Border.all(color: AppColors.borderBlack, width: 1.5),
                        ),
                        child: Text(
                          'LANGKAH ${currentStep.stepNumber}: ${currentStep.clause}',
                          style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      '${currentStep.rowsBeforeCount} → ${currentStep.rowsAfterCount} baris',
                      style: const TextStyle(
                        fontFamily: 'monospace',
                        fontWeight: FontWeight.bold,
                        fontSize: 11,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  currentStep.title,
                  style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
                ),
                const SizedBox(height: 6),
                Text(
                  currentStep.explanation,
                  style: const TextStyle(fontSize: 13.5, color: AppColors.textMuted, height: 1.45),
                ),
                if (currentStep.joinDetails != null)
                  _buildJoinDetailsBox(currentStep.joinDetails!),
              ],
            ),
          ),
          const SizedBox(height: 16),
          _buildEvaluationsList(currentStep.rowEvaluations),
        ],
      ),
    );
  }

  Widget _buildJoinDetailsBox(JoinDetailsModel join) {
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: AppColors.accentBlueLight,
          border: Border.all(color: AppColors.accentBlue, width: 2),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.link, size: 16, color: AppColors.accentBlue),
                const SizedBox(width: 6),
                Text(
                  'DETAIL OPERASI ${join.joinType}',
                  style: const TextStyle(
                    fontWeight: FontWeight.w900,
                    fontSize: 11,
                    color: AppColors.accentBlue,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              '${join.leftTable}.${join.leftKey} = ${join.rightTable}.${join.rightKey}',
              style: const TextStyle(
                fontFamily: 'monospace',
                fontWeight: FontWeight.bold,
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEvaluationsList(List<QueryStepRowModel> evaluations) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text(
          'EVALUASI BARIS DATA',
          style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 0.5),
        ),
        const SizedBox(height: 8),
        if (evaluations.isEmpty)
          BrutalistCard(
            backgroundColor: AppColors.backgroundLight,
            child: const Text(
              'Tidak ada perubahan baris spesifik yang dievaluasi pada langkah ini.',
              style: TextStyle(fontSize: 12.5, color: AppColors.textMuted),
            ),
          )
        else
          ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: evaluations.length,
            separatorBuilder: (_, _) => const SizedBox(height: 8),
            itemBuilder: (context, rIdx) {
              final row = evaluations[rIdx];
              final bgColor = _getStatusBgColor(row.status);
              final textColor = _getStatusTextColor(row.status);

              return Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.cardWhite,
                  border: Border.all(color: AppColors.borderBlack, width: 1.5),
                  boxShadow: AppColors.brutalistShadow(offset: 2),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          row.id.toUpperCase(),
                          style: const TextStyle(
                            fontWeight: FontWeight.w900,
                            fontFamily: 'monospace',
                            fontSize: 11,
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: bgColor,
                            border: Border.all(color: textColor, width: 1),
                          ),
                          child: Text(
                            row.statusText.toUpperCase(),
                            style: TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 10,
                              color: textColor,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(8),
                      color: AppColors.backgroundLight,
                      child: SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Text(
                          row.data.entries.map((e) => '${e.key}: ${e.value}').join('  |  '),
                          style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Alasan: ${row.reason}',
                      style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted),
                    ),
                  ],
                ),
              );
            },
          ),
      ],
    );
  }
}
