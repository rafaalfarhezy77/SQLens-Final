import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants/app_colors.dart';
import '../../core/widgets/brutalist_card.dart';
import '../../providers/auth_provider.dart';
import '../../providers/classroom_provider.dart';
import '../../providers/history_provider.dart';
import '../../providers/learning_provider.dart';
import '../classrooms/classrooms_screen.dart';
import '../learning/learning_materials_screen.dart';

class HomeTab extends StatelessWidget {
  final Function(int tabIndex) onNavigateToTab;

  const HomeTab({super.key, required this.onNavigateToTab});

  Future<void> _refresh(BuildContext context) async {
    await Future.wait([
      context.read<AuthProvider>().initSession(),
      context.read<HistoryProvider>().fetchHistory(),
      context.read<LearningProvider>().fetchLearningData(),
      context.read<ClassroomProvider>().fetchClassrooms(),
    ]);
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Dashboard berhasil disegarkan.'),
          duration: Duration(seconds: 1),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final learning = context.watch<LearningProvider>();
    final classroomProvider = context.watch<ClassroomProvider>();
    final user = auth.user;
    final progressValue =
        learning.totalCount == 0 ? 0.0 : learning.completedCount / learning.totalCount;

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: AppColors.cardWhite,
        elevation: 0,
        title: Row(
          children: [
            Container(
              width: 32,
              height: 32,
              margin: const EdgeInsets.only(right: 8),
              decoration: BoxDecoration(
                color: AppColors.primaryYellow,
                border: Border.all(color: AppColors.borderBlack, width: 2),
              ),
              child: ClipRect(
                child: Transform.scale(
                  scale: 1.1,
                  child: Image.asset('assets/images/logo.png', fit: BoxFit.contain),
                ),
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              color: AppColors.primaryYellow,
              child: const Text(
                'SQLENS',
                style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16, letterSpacing: 1),
              ),
            ),
            const SizedBox(width: 8),
            const Text(
              'DASHBOARD',
              style: TextStyle(fontWeight: FontWeight.w900, fontSize: 15),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.borderBlack),
            tooltip: 'Segarkan Dashboard',
            onPressed: () => _refresh(context),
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
        onRefresh: () => _refresh(context),
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
            // Welcome Card
            BrutalistCard(
              backgroundColor: AppColors.primaryYellow,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'SELAMAT BELAJAR,',
                    style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12, letterSpacing: 0.5),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    user?.name.toUpperCase() ?? 'MAHASISWA',
                    style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 20),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Kuasai cara kerja database relasional secara visual melalui pemrosesan bertahap.',
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
                  ),
                  const SizedBox(height: 14),
                  BrutalistButton(
                    text: 'BUKA WORKSPACE PLAYGROUND',
                    backgroundColor: AppColors.cardWhite,
                    icon: const Icon(Icons.code, size: 16),
                    onPressed: () => onNavigateToTab(1), // Go to Playground
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Classrooms Quick Access Card
            BrutalistCard(
              backgroundColor: AppColors.cardWhite,
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => ClassroomsScreen(
                      onOpenPlayground: () => onNavigateToTab(1),
                    ),
                  ),
                );
              },
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: AppColors.primaryYellow,
                      border: Border.all(color: AppColors.borderBlack, width: 2),
                    ),
                    child: const Icon(Icons.groups_outlined, size: 22, color: AppColors.borderBlack),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'KELAS SAYA',
                          style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 0.4),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          classroomProvider.classrooms.isEmpty
                              ? (user?.role == 'dosen'
                                  ? 'Buat kelas & bagikan kode ke mahasiswa.'
                                  : 'Gabung kelas menggunakan kode dari dosen.')
                              : '${classroomProvider.classrooms.length} kelas aktif',
                          style: const TextStyle(
                            fontSize: 12,
                            color: AppColors.textMuted,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.arrow_forward_ios, size: 14, color: AppColors.borderBlack),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Learning Progress Quick Access Card
            BrutalistCard(
              backgroundColor: AppColors.cardWhite,
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => LearningMaterialsScreen(
                      onOpenPlayground: () => onNavigateToTab(1),
                    ),
                  ),
                );
              },
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.menu_book_outlined, size: 22, color: AppColors.borderBlack),
                          SizedBox(width: 8),
                          Text(
                            'MATERI & PROGRES BELAJAR',
                            style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 0.4),
                          ),
                        ],
                      ),
                      const Icon(Icons.arrow_forward_ios, size: 14, color: AppColors.borderBlack),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    learning.totalCount == 0
                        ? 'Pelajari modul SQL dasar hingga lanjut.'
                        : '${learning.completedCount} / ${learning.totalCount} modul selesai',
                    style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted, fontWeight: FontWeight.w600),
                  ),
                  if (learning.totalCount > 0) ...[
                    const SizedBox(height: 8),
                    LinearProgressIndicator(
                      value: progressValue,
                      minHeight: 7,
                      backgroundColor: AppColors.backgroundLight,
                      color: AppColors.successGreen,
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Feature Quick Action Cards
            const Text(
              'FITUR PEMBELAJARAN',
              style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 0.5),
            ),
            const SizedBox(height: 10),

            Row(
              children: [
                Expanded(
                  child: BrutalistCard(
                    padding: const EdgeInsets.all(14),
                    onTap: () => onNavigateToTab(1),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: const [
                        Icon(Icons.terminal, size: 28, color: AppColors.borderBlack),
                        SizedBox(height: 8),
                        Text(
                          'SQL EDITOR',
                          style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13),
                        ),
                        SizedBox(height: 4),
                        Text(
                          'Tulis dan uji query SQL interaktif.',
                          style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: BrutalistCard(
                    padding: const EdgeInsets.all(14),
                    onTap: () => onNavigateToTab(2), // Go to AI Tutor
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: const [
                        Icon(Icons.psychology, size: 28, color: AppColors.borderBlack),
                        SizedBox(height: 8),
                        Text(
                          'AI TUTOR',
                          style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13),
                        ),
                        SizedBox(height: 4),
                        Text(
                          'Bimbingan konsep query tanpa spoiler.',
                          style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),

            Row(
              children: [
                Expanded(
                  child: BrutalistCard(
                    padding: const EdgeInsets.all(14),
                    onTap: () => onNavigateToTab(3), // Go to History
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: const [
                        Icon(Icons.history, size: 28, color: AppColors.borderBlack),
                        SizedBox(height: 8),
                        Text(
                          'RIWAYAT QUERY',
                          style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13),
                        ),
                        SizedBox(height: 4),
                        Text(
                          'Catatan aktivitas eksekusi tersinkron.',
                          style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: BrutalistCard(
                    padding: const EdgeInsets.all(14),
                    onTap: () => onNavigateToTab(4), // Go to Profile
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: const [
                        Icon(Icons.person_outline, size: 28, color: AppColors.borderBlack),
                        SizedBox(height: 8),
                        Text(
                          'PROFIL AKUN',
                          style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13),
                        ),
                        SizedBox(height: 4),
                        Text(
                          'Identitas akademik dan sesi login.',
                          style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    ),
  );
  }
}
