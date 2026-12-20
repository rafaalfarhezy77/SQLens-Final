import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants/app_colors.dart';
import '../../core/widgets/ai_selectable_area.dart';
import '../../core/widgets/brutalist_card.dart';
import '../../data/models/learning_material_model.dart';
import '../../providers/learning_provider.dart';
import '../../providers/playground_provider.dart';

class LearningMaterialsScreen extends StatefulWidget {
  final VoidCallback? onOpenPlayground;

  const LearningMaterialsScreen({super.key, this.onOpenPlayground});

  @override
  State<LearningMaterialsScreen> createState() => _LearningMaterialsScreenState();
}

class _LearningMaterialsScreenState extends State<LearningMaterialsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final learning = context.read<LearningProvider>();
      if (learning.materials.isEmpty) {
        learning.fetchLearningData();
      }
    });
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'completed':
        return 'SELESAI';
      case 'in_progress':
        return 'DIPELAJARI';
      default:
        return 'BELUM MULAI';
    }
  }

  Color _statusBg(String status) {
    switch (status) {
      case 'completed':
        return AppColors.successGreenLight;
      case 'in_progress':
        return AppColors.primaryYellow;
      default:
        return AppColors.backgroundLight;
    }
  }

  Color _statusText(String status) {
    switch (status) {
      case 'completed':
        return AppColors.successGreenDark;
      case 'in_progress':
        return AppColors.borderBlack;
      default:
        return AppColors.textMuted;
    }
  }

  void _openMaterialDetail(BuildContext context, LearningMaterialModel material) {
    final learning = context.read<LearningProvider>();
    if (learning.statusFor(material.id) == 'not_started') {
      learning.markModuleStatus(material.id, 'in_progress');
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.cardWhite,
      shape: const RoundedRectangleBorder(
        side: BorderSide(color: AppColors.borderBlack, width: 2),
      ),
      builder: (sheetCtx) => DraggableScrollableSheet(
        initialChildSize: 0.85,
        minChildSize: 0.5,
        maxChildSize: 0.95,
        expand: false,
        builder: (_, scrollController) {
          final currentStatus = sheetCtx.watch<LearningProvider>().statusFor(material.id);
          final isCompleted = currentStatus == 'completed';

          return Column(
            children: [
              // Header
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                decoration: const BoxDecoration(
                  color: AppColors.primaryYellow,
                  border: Border(bottom: BorderSide(color: AppColors.borderBlack, width: 2)),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        material.title,
                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    const SizedBox(width: 8),
                    GestureDetector(
                      onTap: () => Navigator.pop(sheetCtx),
                      child: const Icon(Icons.close, size: 20, color: AppColors.borderBlack),
                    ),
                  ],
                ),
              ),

              // Body
              Expanded(
                child: AiSelectableArea(
                  sourceLabel: 'Materi: ${material.title}',
                  child: ListView(
                    controller: scrollController,
                    padding: const EdgeInsets.all(16),
                    children: [
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          color: AppColors.accentBlueLight,
                          child: Text(
                            material.topic,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: AppColors.accentBlue,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          color: AppColors.backgroundLight,
                          child: Text(
                            material.difficulty,
                            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          color: _statusBg(currentStatus),
                          child: Text(
                            _statusLabel(currentStatus),
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w900,
                              color: _statusText(currentStatus),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Text(
                      material.content,
                      style: const TextStyle(
                        fontSize: 14.5,
                        height: 1.5,
                        color: AppColors.textMain,
                      ),
                    ),
                    const SizedBox(height: 16),
                    const Text(
                      'CONTOH QUERY SQL:',
                      style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12, letterSpacing: 0.4),
                    ),
                    const SizedBox(height: 6),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.backgroundLight,
                        border: Border.all(color: AppColors.borderBlack, width: 1.5),
                      ),
                      child: Text(
                        material.sampleSql,
                        style: const TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 13,
                          height: 1.4,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),
                    BrutalistButton(
                      text: 'COBA DI PLAYGROUND',
                      backgroundColor: AppColors.primaryYellow,
                      icon: const Icon(Icons.play_arrow, size: 18, color: AppColors.borderBlack),
                      onPressed: () {
                        final playground = context.read<PlaygroundProvider>();
                        playground.setQuery(material.sampleSql);
                        playground.setActiveTab(1);
                        Navigator.pop(sheetCtx);
                        Navigator.pop(context);
                        widget.onOpenPlayground?.call();
                      },
                    ),
                    const SizedBox(height: 10),
                    if (isCompleted)
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        decoration: BoxDecoration(
                          color: AppColors.successGreenLight,
                          border: Border.all(color: AppColors.successGreen, width: 2),
                        ),
                        child: const Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.check_circle, size: 18, color: AppColors.successGreenDark),
                            SizedBox(width: 6),
                            Text(
                              'MODUL SUDAH SELESAI',
                              style: TextStyle(
                                fontWeight: FontWeight.w900,
                                fontSize: 13,
                                color: AppColors.successGreenDark,
                              ),
                            ),
                          ],
                        ),
                      )
                    else
                      BrutalistButton(
                        text: 'TANDAI SELESAI',
                        backgroundColor: AppColors.cardWhite,
                        icon: const Icon(Icons.check_circle_outline, size: 18, color: AppColors.borderBlack),
                        onPressed: () async {
                          final messenger = ScaffoldMessenger.of(context);
                          final ok = await sheetCtx
                              .read<LearningProvider>()
                              .markModuleStatus(material.id, 'completed');
                          if (ok) {
                            messenger.showSnackBar(
                              const SnackBar(
                                content: Text('Modul ditandai selesai!'),
                                backgroundColor: AppColors.successGreenDark,
                                duration: Duration(seconds: 1),
                              ),
                            );
                          }
                        },
                      ),
                  ],
                ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final learning = context.watch<LearningProvider>();
    final total = learning.totalCount;
    final completed = learning.completedCount;
    final progressValue = total == 0 ? 0.0 : completed / total;

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: AppColors.cardWhite,
        elevation: 0,
        title: const Text(
          'MATERI & PROGRES BELAJAR',
          style: TextStyle(
            fontWeight: FontWeight.w900,
            fontSize: 16,
            color: AppColors.borderBlack,
            letterSpacing: 0.5,
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.borderBlack),
            tooltip: 'Segarkan Materi',
            onPressed: () => learning.fetchLearningData(),
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(2),
          child: Container(color: AppColors.borderBlack, height: 2),
        ),
      ),
      body: RefreshIndicator(
        color: AppColors.borderBlack,
        backgroundColor: AppColors.primaryYellow,
        onRefresh: () => learning.fetchLearningData(),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          children: [
            // Progress Card
            BrutalistCard(
              backgroundColor: AppColors.primaryYellow,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'PROGRES BELAJAR ANDA',
                    style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12, letterSpacing: 0.5),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '$completed / $total Modul Selesai',
                    style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 20),
                  ),
                  const SizedBox(height: 10),
                  LinearProgressIndicator(
                    value: progressValue,
                    minHeight: 8,
                    backgroundColor: AppColors.cardWhite,
                    color: AppColors.borderBlack,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            if (learning.isLoading && learning.materials.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 40),
                child: Center(
                  child: CircularProgressIndicator(color: AppColors.borderBlack),
                ),
              )
            else if (learning.errorMessage != null && learning.materials.isEmpty)
              BrutalistCard(
                backgroundColor: AppColors.errorRedLight,
                borderColor: AppColors.errorRed,
                child: Column(
                  children: [
                    const Icon(Icons.cloud_off_outlined, size: 40, color: AppColors.errorRed),
                    const SizedBox(height: 8),
                    Text(
                      learning.errorMessage!,
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: AppColors.errorRed, fontWeight: FontWeight.bold, fontSize: 13),
                    ),
                    const SizedBox(height: 12),
                    BrutalistButton(
                      text: 'COBA LAGI',
                      icon: const Icon(Icons.refresh, size: 16, color: AppColors.borderBlack),
                      onPressed: () => learning.fetchLearningData(),
                    ),
                  ],
                ),
              )
            else if (learning.materials.isEmpty)
              BrutalistCard(
                backgroundColor: AppColors.cardWhite,
                child: const Column(
                  children: [
                    Icon(Icons.menu_book_outlined, size: 44, color: AppColors.textMuted),
                    SizedBox(height: 10),
                    Text(
                      'BELUM ADA MATERI',
                      style: TextStyle(fontWeight: FontWeight.w900, fontSize: 15),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'Materi pembelajaran SQL yang dipublikasikan dosen akan tampil di sini.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12.5, color: AppColors.textMuted),
                    ),
                  ],
                ),
              )
            else
              ...learning.materials.map((m) {
                final status = learning.statusFor(m.id);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: BrutalistCard(
                    backgroundColor: AppColors.cardWhite,
                    onTap: () => _openMaterialDetail(context, m),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Wrap(
                              spacing: 6,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                  color: AppColors.accentBlueLight,
                                  child: Text(
                                    m.topic,
                                    style: const TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w800,
                                      color: AppColors.accentBlue,
                                    ),
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                  color: AppColors.backgroundLight,
                                  child: Text(
                                    m.difficulty,
                                    style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                                  ),
                                ),
                              ],
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: _statusBg(status),
                                border: Border.all(color: _statusText(status), width: 1),
                              ),
                              child: Text(
                                _statusLabel(status),
                                style: TextStyle(
                                  fontSize: 9.5,
                                  fontWeight: FontWeight.w900,
                                  color: _statusText(status),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          m.title,
                          style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          m.content,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 13, color: AppColors.textMuted, height: 1.35),
                        ),
                      ],
                    ),
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}
