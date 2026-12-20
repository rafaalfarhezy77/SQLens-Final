import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../core/constants/app_colors.dart';
import '../../core/widgets/brutalist_card.dart';
import '../../data/models/classroom_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/classroom_provider.dart';
import '../../providers/learning_provider.dart';
import '../../providers/playground_provider.dart';
import 'classroom_detail_screen.dart';

class ClassroomsScreen extends StatefulWidget {
  final VoidCallback onOpenPlayground;

  const ClassroomsScreen({super.key, required this.onOpenPlayground});

  @override
  State<ClassroomsScreen> createState() => _ClassroomsScreenState();
}

class _ClassroomsScreenState extends State<ClassroomsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<ClassroomProvider>().fetchClassrooms();
    });
  }

  Future<void> _refresh() async {
    await context.read<ClassroomProvider>().fetchClassrooms();
  }

  void _openDetail(ClassroomSummaryModel cls) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ClassroomDetailScreen(
          classroomId: cls.id,
          onOpenPlayground: () {
            Navigator.popUntil(context, (route) => route.isFirst);
            widget.onOpenPlayground();
          },
        ),
      ),
    ).then((_) {
      if (mounted) {
        context.read<ClassroomProvider>().fetchClassrooms();
      }
    });
  }

  void _copyJoinCode(String code) {
    Clipboard.setData(ClipboardData(text: code));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Kode kelas "$code" disalin.'),
        backgroundColor: AppColors.successGreenDark,
        duration: const Duration(seconds: 2),
      ),
    );
  }

  void _showCreateDialog() {
    final nameCtrl = TextEditingController();
    final courseCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String? dialogError;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) {
          final isSubmitting = ctx.watch<ClassroomProvider>().isSubmitting;
          return AlertDialog(
            backgroundColor: AppColors.cardWhite,
            shape: const RoundedRectangleBorder(
              side: BorderSide(color: AppColors.borderBlack, width: 2),
            ),
            title: const Text(
              'BUAT KELAS BARU',
              style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
            ),
            content: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (dialogError != null) ...[
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(8),
                      margin: const EdgeInsets.only(bottom: 10),
                      decoration: BoxDecoration(
                        color: AppColors.errorRedLight,
                        border: Border.all(color: AppColors.errorRed, width: 1.5),
                      ),
                      child: Text(
                        dialogError!,
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.errorRed,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                  const Text('NAMA KELAS *', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 11)),
                  const SizedBox(height: 4),
                  TextField(
                    controller: nameCtrl,
                    decoration: _inputDecoration('mis. Basis Data Kelas A'),
                  ),
                  const SizedBox(height: 12),
                  const Text('KODE MK / SEMESTER', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 11)),
                  const SizedBox(height: 4),
                  TextField(
                    controller: courseCtrl,
                    decoration: _inputDecoration('mis. IF201-2026'),
                  ),
                  const SizedBox(height: 12),
                  const Text('DESKRIPSI', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 11)),
                  const SizedBox(height: 4),
                  TextField(
                    controller: descCtrl,
                    maxLines: 2,
                    decoration: _inputDecoration('Keterangan singkat kelas'),
                  ),
                ],
              ),
            ),
            actions: [
              TextButton(
                onPressed: isSubmitting ? null : () => Navigator.pop(ctx),
                child: const Text('Batal', style: TextStyle(color: AppColors.borderBlack)),
              ),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.primaryYellow,
                  foregroundColor: AppColors.borderBlack,
                  side: const BorderSide(color: AppColors.borderBlack, width: 2),
                  shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                ),
                onPressed: isSubmitting
                    ? null
                    : () async {
                        if (nameCtrl.text.trim().length < 3) {
                          setDialogState(() {
                            dialogError = 'Nama kelas minimal 3 karakter.';
                          });
                          return;
                        }
                        final provider = context.read<ClassroomProvider>();
                        final created = await provider.createClassroom(
                          name: nameCtrl.text,
                          courseCode: courseCtrl.text,
                          description: descCtrl.text,
                        );
                        if (!ctx.mounted) return;
                        if (created != null) {
                          Navigator.pop(ctx);
                          _openDetail(created);
                        } else {
                          setDialogState(() {
                            dialogError = provider.errorMessage ?? 'Gagal membuat kelas.';
                          });
                        }
                      },
                child: Text(
                  isSubmitting ? 'MEMBUAT...' : 'BUAT KELAS',
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  void _showJoinDialog() {
    final codeCtrl = TextEditingController();
    String? dialogError;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) {
          final isSubmitting = ctx.watch<ClassroomProvider>().isSubmitting;
          return AlertDialog(
            backgroundColor: AppColors.cardWhite,
            shape: const RoundedRectangleBorder(
              side: BorderSide(color: AppColors.borderBlack, width: 2),
            ),
            title: const Text(
              'GABUNG KE KELAS',
              style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Masukkan kode kelas 6 karakter dari dosen Anda:',
                  style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                ),
                const SizedBox(height: 10),
                if (dialogError != null) ...[
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(8),
                    margin: const EdgeInsets.only(bottom: 10),
                    decoration: BoxDecoration(
                      color: AppColors.errorRedLight,
                      border: Border.all(color: AppColors.errorRed, width: 1.5),
                    ),
                    child: Text(
                      dialogError!,
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppColors.errorRed,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
                TextField(
                  controller: codeCtrl,
                  textCapitalization: TextCapitalization.characters,
                  style: const TextStyle(
                    fontFamily: 'monospace',
                    fontWeight: FontWeight.w900,
                    letterSpacing: 2,
                  ),
                  decoration: _inputDecoration('Contoh: SQL7K9'),
                ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: isSubmitting ? null : () => Navigator.pop(ctx),
                child: const Text('Batal', style: TextStyle(color: AppColors.borderBlack)),
              ),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.primaryYellow,
                  foregroundColor: AppColors.borderBlack,
                  side: const BorderSide(color: AppColors.borderBlack, width: 2),
                  shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                ),
                onPressed: isSubmitting
                    ? null
                    : () async {
                        final cleaned = codeCtrl.text.trim().toUpperCase();
                        if (cleaned.length < 4) {
                          setDialogState(() {
                            dialogError = 'Kode kelas minimal 4 karakter.';
                          });
                          return;
                        }
                        final provider = context.read<ClassroomProvider>();
                        final learningProvider = context.read<LearningProvider>();
                        final playgroundProvider = context.read<PlaygroundProvider>();
                        final joined = await provider.joinClassroom(cleaned);
                        if (!ctx.mounted) return;
                        if (joined != null) {
                          Navigator.pop(ctx);
                          learningProvider.fetchLearningData();
                          playgroundProvider.initWorkspaceData();
                          _openDetail(joined);
                        } else {
                          setDialogState(() {
                            dialogError = provider.errorMessage ?? 'Gagal bergabung ke kelas.';
                          });
                        }
                      },
                child: Text(
                  isSubmitting ? 'MEMPROSES...' : 'GABUNG',
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  InputDecoration _inputDecoration(String hint) {
    return InputDecoration(
      hintText: hint,
      filled: true,
      fillColor: AppColors.backgroundLight,
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      border: const OutlineInputBorder(
        borderSide: BorderSide(color: AppColors.borderBlack, width: 2),
        borderRadius: BorderRadius.zero,
      ),
      enabledBorder: const OutlineInputBorder(
        borderSide: BorderSide(color: AppColors.borderBlack, width: 2),
        borderRadius: BorderRadius.zero,
      ),
      focusedBorder: const OutlineInputBorder(
        borderSide: BorderSide(color: AppColors.borderBlack, width: 2.5),
        borderRadius: BorderRadius.zero,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final provider = context.watch<ClassroomProvider>();
    final isDosen = user?.role == 'dosen';

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: AppColors.cardWhite,
        elevation: 0,
        title: const Text(
          'KELAS SAYA',
          style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.borderBlack),
            tooltip: 'Segarkan Kelas',
            onPressed: _refresh,
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(2),
          child: Container(color: AppColors.borderBlack, height: 2),
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.primaryYellow,
        foregroundColor: AppColors.borderBlack,
        shape: const RoundedRectangleBorder(
          side: BorderSide(color: AppColors.borderBlack, width: 2),
        ),
        icon: Icon(isDosen ? Icons.add : Icons.login),
        label: Text(
          isDosen ? 'BUAT KELAS' : 'GABUNG KELAS',
          style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
        ),
        onPressed: isDosen ? _showCreateDialog : _showJoinDialog,
      ),
      body: RefreshIndicator(
        color: AppColors.borderBlack,
        backgroundColor: AppColors.primaryYellow,
        onRefresh: _refresh,
        child: provider.isLoading && provider.classrooms.isEmpty
            ? const Center(
                child: CircularProgressIndicator(color: AppColors.borderBlack),
              )
            : ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
                children: [
                  if (provider.errorMessage != null) ...[
                    Container(
                      padding: const EdgeInsets.all(12),
                      margin: const EdgeInsets.only(bottom: 14),
                      decoration: BoxDecoration(
                        color: AppColors.errorRedLight,
                        border: Border.all(color: AppColors.errorRed, width: 2),
                      ),
                      child: Text(
                        provider.errorMessage!,
                        style: const TextStyle(
                          color: AppColors.errorRed,
                          fontWeight: FontWeight.bold,
                          fontSize: 12.5,
                        ),
                      ),
                    ),
                  ],
                  if (provider.classrooms.isEmpty)
                    BrutalistCard(
                      backgroundColor: AppColors.cardWhite,
                      child: Column(
                        children: [
                          Container(
                            width: 52,
                            height: 52,
                            decoration: BoxDecoration(
                              color: AppColors.primaryYellow,
                              border: Border.all(color: AppColors.borderBlack, width: 2),
                            ),
                            child: const Icon(Icons.groups_outlined, size: 28),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            isDosen
                                ? 'BELUM ADA KELAS DIBUAT'
                                : 'BELUM BERGABUNG KE KELAS',
                            style: const TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 15,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            isDosen
                                ? 'Buat kelas pertama Anda untuk membagikan kode kelas, materi, dan dataset praktikum SQL.'
                                : 'Minta kode kelas 6 karakter dari dosen Anda lalu ketuk Gabung Kelas.',
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              fontSize: 12.5,
                              color: AppColors.textMuted,
                            ),
                          ),
                          const SizedBox(height: 14),
                          BrutalistButton(
                            text: isDosen ? 'BUAT KELAS PERTAMA' : 'GABUNG KELAS SEKARANG',
                            icon: Icon(isDosen ? Icons.add : Icons.login, size: 16),
                            onPressed: isDosen ? _showCreateDialog : _showJoinDialog,
                          ),
                        ],
                      ),
                    )
                  else
                    ...provider.classrooms.map(
                      (cls) => Padding(
                        padding: const EdgeInsets.only(bottom: 14),
                        child: BrutalistCard(
                          backgroundColor: AppColors.cardWhite,
                          onTap: () => _openDetail(cls),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                    decoration: BoxDecoration(
                                      color: cls.courseCode.isNotEmpty
                                          ? AppColors.primaryYellow
                                          : AppColors.backgroundLight,
                                      border: Border.all(color: AppColors.borderBlack, width: 1.5),
                                    ),
                                    child: Text(
                                      cls.courseCode.isNotEmpty ? cls.courseCode : 'KELAS',
                                      style: const TextStyle(
                                        fontFamily: 'monospace',
                                        fontWeight: FontWeight.w900,
                                        fontSize: 11,
                                      ),
                                    ),
                                  ),
                                  if (isDosen)
                                    InkWell(
                                      onTap: () => _copyJoinCode(cls.joinCode),
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFFFFF8CC),
                                          border: Border.all(color: AppColors.borderBlack, width: 1.5),
                                        ),
                                        child: Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: [
                                            const Icon(Icons.copy, size: 12),
                                            const SizedBox(width: 4),
                                            Text(
                                              cls.joinCode,
                                              style: const TextStyle(
                                                fontFamily: 'monospace',
                                                fontWeight: FontWeight.w900,
                                                fontSize: 11,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                              const SizedBox(height: 10),
                              Text(
                                cls.name.toUpperCase(),
                                style: const TextStyle(
                                  fontWeight: FontWeight.w900,
                                  fontSize: 16,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                'Pengajar: ${cls.teacherName}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: AppColors.textMuted,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              if (cls.description.isNotEmpty) ...[
                                const SizedBox(height: 6),
                                Text(
                                  cls.description,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontSize: 12.5),
                                ),
                              ],
                              const SizedBox(height: 12),
                              Container(
                                padding: const EdgeInsets.only(top: 10),
                                decoration: const BoxDecoration(
                                  border: Border(
                                    top: BorderSide(color: AppColors.borderBlack, width: 1.5),
                                  ),
                                ),
                                child: Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Row(
                                      children: [
                                        const Icon(Icons.groups_outlined, size: 15),
                                        const SizedBox(width: 4),
                                        Text('${cls.memberCount}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                                        const SizedBox(width: 14),
                                        const Icon(Icons.menu_book_outlined, size: 15),
                                        const SizedBox(width: 4),
                                        Text('${cls.materialCount}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                                        const SizedBox(width: 14),
                                        const Icon(Icons.storage_outlined, size: 15),
                                        const SizedBox(width: 4),
                                        Text('${cls.datasetCount}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                                      ],
                                    ),
                                    const Text(
                                      'BUKA →',
                                      style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
      ),
    );
  }
}
