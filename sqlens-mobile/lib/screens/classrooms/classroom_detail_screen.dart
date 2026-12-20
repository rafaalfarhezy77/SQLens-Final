import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../core/constants/app_colors.dart';
import '../../core/widgets/brutalist_card.dart';
import '../../data/models/learning_material_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/classroom_provider.dart';
import '../../providers/playground_provider.dart';

class ClassroomDetailScreen extends StatefulWidget {
  final String classroomId;
  final VoidCallback onOpenPlayground;

  const ClassroomDetailScreen({
    super.key,
    required this.classroomId,
    required this.onOpenPlayground,
  });

  @override
  State<ClassroomDetailScreen> createState() => _ClassroomDetailScreenState();
}

class _ClassroomDetailScreenState extends State<ClassroomDetailScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<ClassroomProvider>().loadClassroomWorkspace(widget.classroomId);
    });
  }

  Future<void> _refresh() async {
    await context.read<ClassroomProvider>().loadClassroomWorkspace(widget.classroomId);
  }

  void _copyCode(String code) {
    Clipboard.setData(ClipboardData(text: code));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Kode kelas "$code" disalin.'),
        backgroundColor: AppColors.successGreenDark,
        duration: const Duration(seconds: 2),
      ),
    );
  }

  void _showMaterialSheet(LearningMaterialModel mat) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.cardWhite,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.zero,
        side: BorderSide(color: AppColors.borderBlack, width: 2),
      ),
      builder: (ctx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.72,
        minChildSize: 0.45,
        maxChildSize: 0.92,
        builder: (ctx, scrollCtrl) => Padding(
          padding: const EdgeInsets.all(16),
          child: ListView(
            controller: scrollCtrl,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    color: AppColors.primaryYellow,
                    child: Text(
                      mat.topic,
                      style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: AppColors.backgroundLight,
                      border: Border.all(color: AppColors.borderBlack, width: 1.5),
                    ),
                    child: Text(
                      mat.difficulty,
                      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 11),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                mat.title,
                style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 19),
              ),
              const SizedBox(height: 12),
              Text(
                mat.content,
                style: const TextStyle(fontSize: 13.5, height: 1.5),
              ),
              const SizedBox(height: 16),
              const Text(
                'CONTOH QUERY SQL',
                style: TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
              ),
              const SizedBox(height: 6),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.backgroundLight,
                  border: Border.all(color: AppColors.borderBlack, width: 2),
                ),
                child: Text(
                  mat.sampleSql,
                  style: const TextStyle(fontFamily: 'monospace', fontSize: 12.5),
                ),
              ),
              const SizedBox(height: 16),
              BrutalistButton(
                text: 'COBA DI PLAYGROUND',
                icon: const Icon(Icons.play_arrow, size: 18),
                onPressed: () {
                  final playground = context.read<PlaygroundProvider>();
                  playground.setQuery(mat.sampleSql);
                  playground.setActiveTab(1);
                  Navigator.pop(ctx);
                  widget.onOpenPlayground();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _confirmResetCode() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Reset Kode Kelas?'),
        content: const Text('Kode lama tidak akan bisa dipakai lagi oleh mahasiswa baru.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Batal')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Reset', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    final updated = await context.read<ClassroomProvider>().resetJoinCode(widget.classroomId);
    if (!mounted) return;
    if (updated != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Kode kelas baru: ${updated.joinCode}')),
      );
    }
  }

  Future<void> _confirmDeleteClassroom(String className) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Hapus Kelas?'),
        content: Text('Hapus "$className"? Semua materi dan dataset khusus kelas ikut terhapus permanen.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Batal')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Hapus', style: TextStyle(color: AppColors.errorRed)),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    final ok = await context.read<ClassroomProvider>().deleteClassroom(widget.classroomId);
    if (!mounted) return;
    if (ok) Navigator.pop(context);
  }

  Future<void> _confirmLeaveClassroom(String className) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Keluar dari Kelas?'),
        content: Text('Anda dapat bergabung kembali ke "$className" menggunakan kode kelas.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Batal')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Keluar', style: TextStyle(color: AppColors.errorRed)),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    final ok = await context.read<ClassroomProvider>().leaveClassroom(widget.classroomId);
    if (!mounted) return;
    if (ok) Navigator.pop(context);
  }

  Future<void> _confirmRemoveMember(String memberUserId, String memberName) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Keluarkan Anggota?'),
        content: Text('Keluarkan $memberName dari kelas ini?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Batal')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Keluarkan', style: TextStyle(color: AppColors.errorRed)),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    await context.read<ClassroomProvider>().removeMember(widget.classroomId, memberUserId);
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final provider = context.watch<ClassroomProvider>();
    final cls = provider.activeDetail;
    final isOwner = user?.role == 'dosen' && cls != null && cls.teacherId == user?.id;

    return DefaultTabController(
      length: 3,
      child: Scaffold(
        backgroundColor: AppColors.backgroundLight,
        appBar: AppBar(
          backgroundColor: AppColors.cardWhite,
          elevation: 0,
          title: Text(
            cls?.name.toUpperCase() ?? 'RUANG KELAS',
            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15),
          ),
          actions: [
            IconButton(
              icon: const Icon(Icons.refresh, color: AppColors.borderBlack),
              onPressed: _refresh,
            ),
            if (cls != null && isOwner)
              IconButton(
                icon: const Icon(Icons.delete_outline, color: AppColors.errorRed),
                tooltip: 'Hapus Kelas',
                onPressed: () => _confirmDeleteClassroom(cls.name),
              )
            else if (cls != null)
              IconButton(
                icon: const Icon(Icons.logout, color: AppColors.errorRed),
                tooltip: 'Keluar Kelas',
                onPressed: () => _confirmLeaveClassroom(cls.name),
              ),
          ],
          bottom: const TabBar(
            labelColor: AppColors.borderBlack,
            unselectedLabelColor: AppColors.textMuted,
            indicatorColor: AppColors.borderBlack,
            indicatorWeight: 3,
            labelStyle: TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
            tabs: [
              Tab(text: 'MATERI'),
              Tab(text: 'DATASET'),
              Tab(text: 'ANGGOTA'),
            ],
          ),
        ),
        body: provider.isLoading && cls == null
            ? const Center(
                child: CircularProgressIndicator(color: AppColors.borderBlack),
              )
            : cls == null
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Text(
                        provider.errorMessage ?? 'Kelas tidak ditemukan.',
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  )
                : Column(
                    children: [
                      // Header Info Banner
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(14),
                        decoration: const BoxDecoration(
                          color: Color(0xFFFFF8CC),
                          border: Border(
                            bottom: BorderSide(color: AppColors.borderBlack, width: 2),
                          ),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (cls.courseCode.isNotEmpty)
                                    Text(
                                      cls.courseCode,
                                      style: const TextStyle(
                                        fontFamily: 'monospace',
                                        fontWeight: FontWeight.w900,
                                        fontSize: 11,
                                      ),
                                    ),
                                  Text(
                                    'Pengajar: ${cls.teacherName}',
                                    style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            if (isOwner)
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  InkWell(
                                    onTap: () => _copyCode(cls.joinCode),
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                      decoration: BoxDecoration(
                                        color: AppColors.cardWhite,
                                        border: Border.all(color: AppColors.borderBlack, width: 2),
                                      ),
                                      child: Row(
                                        children: [
                                          const Icon(Icons.copy, size: 13),
                                          const SizedBox(width: 4),
                                          Text(
                                            cls.joinCode,
                                            style: const TextStyle(
                                              fontFamily: 'monospace',
                                              fontWeight: FontWeight.w900,
                                              fontSize: 13,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 6),
                                  IconButton(
                                    onPressed: _confirmResetCode,
                                    tooltip: 'Reset Kode',
                                    icon: const Icon(Icons.refresh, size: 18),
                                    style: IconButton.styleFrom(
                                      backgroundColor: AppColors.cardWhite,
                                      side: const BorderSide(color: AppColors.borderBlack, width: 2),
                                      shape: const RoundedRectangleBorder(
                                        borderRadius: BorderRadius.zero,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                          ],
                        ),
                      ),
                      Expanded(
                        child: TabBarView(
                          children: [
                            // Tab 1: Materi
                            RefreshIndicator(
                              color: AppColors.borderBlack,
                              backgroundColor: AppColors.primaryYellow,
                              onRefresh: _refresh,
                              child: provider.classMaterials.isEmpty
                                  ? ListView(
                                      children: const [
                                        Padding(
                                          padding: EdgeInsets.all(24),
                                          child: Text(
                                            'Belum ada materi di kelas ini.',
                                            textAlign: TextAlign.center,
                                            style: TextStyle(color: AppColors.textMuted),
                                          ),
                                        ),
                                      ],
                                    )
                                  : ListView.builder(
                                      padding: const EdgeInsets.all(16),
                                      itemCount: provider.classMaterials.length,
                                      itemBuilder: (_, i) {
                                        final mat = provider.classMaterials[i];
                                        return Padding(
                                          padding: const EdgeInsets.only(bottom: 12),
                                          child: BrutalistCard(
                                            backgroundColor: AppColors.cardWhite,
                                            onTap: () => _showMaterialSheet(mat),
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Row(
                                                  children: [
                                                    Container(
                                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                      color: AppColors.primaryYellow,
                                                      child: Text(
                                                        mat.topic,
                                                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 10),
                                                      ),
                                                    ),
                                                    const SizedBox(width: 6),
                                                    Text(
                                                      mat.difficulty,
                                                      style: const TextStyle(fontSize: 11, color: AppColors.textMuted, fontWeight: FontWeight.w700),
                                                    ),
                                                  ],
                                                ),
                                                const SizedBox(height: 8),
                                                Text(
                                                  mat.title,
                                                  style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15),
                                                ),
                                                const SizedBox(height: 4),
                                                Text(
                                                  mat.content,
                                                  maxLines: 2,
                                                  overflow: TextOverflow.ellipsis,
                                                  style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted),
                                                ),
                                              ],
                                            ),
                                          ),
                                        );
                                      },
                                    ),
                            ),

                            // Tab 2: Dataset Kelas
                            RefreshIndicator(
                              color: AppColors.borderBlack,
                              backgroundColor: AppColors.primaryYellow,
                              onRefresh: _refresh,
                              child: provider.classDatasets.isEmpty
                                  ? ListView(
                                      children: const [
                                        Padding(
                                          padding: EdgeInsets.all(24),
                                          child: Text(
                                            'Belum ada dataset khusus di kelas ini.',
                                            textAlign: TextAlign.center,
                                            style: TextStyle(color: AppColors.textMuted),
                                          ),
                                        ),
                                      ],
                                    )
                                  : ListView.builder(
                                      padding: const EdgeInsets.all(16),
                                      itemCount: provider.classDatasets.length,
                                      itemBuilder: (_, i) {
                                        final ds = provider.classDatasets[i];
                                        return Padding(
                                          padding: const EdgeInsets.only(bottom: 12),
                                          child: BrutalistCard(
                                            backgroundColor: AppColors.cardWhite,
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  ds.title,
                                                  style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15),
                                                ),
                                                if (ds.description.isNotEmpty) ...[
                                                  const SizedBox(height: 4),
                                                  Text(
                                                    ds.description,
                                                    style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted),
                                                  ),
                                                ],
                                                const SizedBox(height: 8),
                                                Wrap(
                                                  spacing: 6,
                                                  runSpacing: 6,
                                                  children: ds.tableNames
                                                      .map(
                                                        (t) => Container(
                                                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                                          decoration: BoxDecoration(
                                                            color: AppColors.backgroundLight,
                                                            border: Border.all(color: AppColors.borderBlack),
                                                          ),
                                                          child: Text(
                                                            t,
                                                            style: const TextStyle(fontFamily: 'monospace', fontSize: 11, fontWeight: FontWeight.bold),
                                                          ),
                                                        ),
                                                      )
                                                      .toList(),
                                                ),
                                                const SizedBox(height: 12),
                                                BrutalistButton(
                                                  text: 'BUKA DI PLAYGROUND',
                                                  icon: const Icon(Icons.code, size: 16),
                                                  onPressed: () {
                                                    final playground = context.read<PlaygroundProvider>();
                                                    playground.selectSharedDataset(ds.id);
                                                    playground.setActiveTab(1);
                                                    widget.onOpenPlayground();
                                                  },
                                                ),
                                              ],
                                            ),
                                          ),
                                        );
                                      },
                                    ),
                            ),

                            // Tab 3: Anggota
                            RefreshIndicator(
                              color: AppColors.borderBlack,
                              backgroundColor: AppColors.primaryYellow,
                              onRefresh: _refresh,
                              child: ListView(
                                padding: const EdgeInsets.all(16),
                                children: [
                                  const Text(
                                    'PENGAJAR',
                                    style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
                                  ),
                                  const SizedBox(height: 8),
                                  BrutalistCard(
                                    backgroundColor: AppColors.cardWhite,
                                    child: Row(
                                      children: [
                                        const Icon(Icons.school, size: 22),
                                        const SizedBox(width: 10),
                                        Expanded(
                                          child: Text(
                                            cls.teacherName,
                                            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14),
                                          ),
                                        ),
                                        Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                          color: AppColors.primaryYellow,
                                          child: const Text(
                                            'DOSEN',
                                            style: TextStyle(fontWeight: FontWeight.w900, fontSize: 10),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(height: 16),
                                  Text(
                                    'MAHASISWA (${cls.members.length})',
                                    style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12),
                                  ),
                                  const SizedBox(height: 8),
                                  if (cls.members.isEmpty)
                                    const Text(
                                      'Belum ada mahasiswa tergabung.',
                                      style: TextStyle(color: AppColors.textMuted, fontSize: 12.5),
                                    )
                                  else
                                    ...cls.members.map(
                                      (m) => Padding(
                                        padding: const EdgeInsets.only(bottom: 10),
                                        child: BrutalistCard(
                                          backgroundColor: AppColors.cardWhite,
                                          child: Row(
                                            children: [
                                              const Icon(Icons.person_outline, size: 20),
                                              const SizedBox(width: 10),
                                              Expanded(
                                                child: Column(
                                                  crossAxisAlignment: CrossAxisAlignment.start,
                                                  children: [
                                                    Text(
                                                      m.name,
                                                      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5),
                                                    ),
                                                    Text(
                                                      m.email,
                                                      style: const TextStyle(fontSize: 11.5, color: AppColors.textMuted),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                              if (isOwner)
                                                IconButton(
                                                  icon: const Icon(Icons.person_remove_outlined, color: AppColors.errorRed),
                                                  tooltip: 'Keluarkan',
                                                  onPressed: () => _confirmRemoveMember(m.userId, m.name),
                                                ),
                                            ],
                                          ),
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
      ),
    );
  }
}
