import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants/api_endpoints.dart';
import '../../core/constants/app_colors.dart';
import '../../core/widgets/brutalist_card.dart';
import '../../providers/ai_tutor_provider.dart';
import '../../providers/auth_provider.dart';
import '../../providers/classroom_provider.dart';
import '../../providers/history_provider.dart';
import '../../providers/learning_provider.dart';
import '../../providers/navigation_provider.dart';
import '../../providers/playground_provider.dart';

class ProfileTab extends StatelessWidget {
  const ProfileTab({super.key});

  void _showEditProfileDialog(BuildContext context, String currentName) {
    final nameController = TextEditingController(text: currentName);
    String? dialogError;
    bool isSaving = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: AppColors.cardWhite,
          shape: const RoundedRectangleBorder(
            side: BorderSide(color: AppColors.borderBlack, width: 2),
          ),
          title: const Text(
            'UBAH NAMA PROFIL',
            style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Masukkan nama lengkap baru Anda:',
                style: TextStyle(fontSize: 12, color: AppColors.textMuted),
              ),
              const SizedBox(height: 10),
              if (dialogError != null) ...[
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(8),
                  margin: const EdgeInsets.only(bottom: 10),
                  color: AppColors.errorRedLight,
                  child: Text(
                    dialogError!,
                    style: const TextStyle(fontSize: 12, color: AppColors.errorRed, fontWeight: FontWeight.bold),
                  ),
                ),
              ],
              TextField(
                controller: nameController,
                decoration: InputDecoration(
                  hintText: 'Minimal 2 karakter',
                  filled: true,
                  fillColor: AppColors.backgroundLight,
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
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: isSaving ? null : () => Navigator.pop(ctx),
              child: const Text('Batal', style: TextStyle(color: AppColors.borderBlack)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primaryYellow,
                foregroundColor: AppColors.borderBlack,
                side: const BorderSide(color: AppColors.borderBlack, width: 2),
                shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
              ),
              onPressed: isSaving
                  ? null
                  : () async {
                      final newName = nameController.text.trim();
                      if (newName.length < 2) {
                        setDialogState(() {
                          dialogError = 'Nama lengkap minimal 2 karakter.';
                        });
                        return;
                      }
                      setDialogState(() {
                        isSaving = true;
                        dialogError = null;
                      });
                      final auth = context.read<AuthProvider>();
                      final messenger = ScaffoldMessenger.of(context);
                      final navigator = Navigator.of(ctx);
                      final ok = await auth.updateProfileName(newName);
                      if (ok) {
                        navigator.pop();
                        messenger.showSnackBar(
                          const SnackBar(
                            content: Text('Nama profil berhasil diperbarui.'),
                            backgroundColor: AppColors.successGreenDark,
                          ),
                        );
                      } else {
                        setDialogState(() {
                          isSaving = false;
                          dialogError = auth.errorMessage ?? 'Gagal memperbarui nama.';
                        });
                      }
                    },
              child: isSaving
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.borderBlack),
                    )
                  : const Text('Simpan', style: TextStyle(fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
    );
  }

  void _showChangePasswordDialog(BuildContext context) {
    final currentController = TextEditingController();
    final newController = TextEditingController();
    final confirmController = TextEditingController();
    bool obscureCurrent = true;
    bool obscureNew = true;
    bool obscureConfirm = true;
    bool isSaving = false;
    String? dialogError;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: AppColors.cardWhite,
          shape: const RoundedRectangleBorder(
            side: BorderSide(color: AppColors.borderBlack, width: 2),
          ),
          title: const Text(
            'GANTI PASSWORD',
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
                    color: AppColors.errorRedLight,
                    child: Text(
                      dialogError!,
                      style: const TextStyle(fontSize: 12, color: AppColors.errorRed, fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
                const Text('Password Saat Ini', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900)),
                const SizedBox(height: 4),
                TextField(
                  controller: currentController,
                  obscureText: obscureCurrent,
                  decoration: InputDecoration(
                    hintText: 'Minimal 6 karakter',
                    filled: true,
                    fillColor: AppColors.backgroundLight,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                    suffixIcon: IconButton(
                      icon: Icon(obscureCurrent ? Icons.visibility_outlined : Icons.visibility_off_outlined, size: 18),
                      onPressed: () => setDialogState(() => obscureCurrent = !obscureCurrent),
                    ),
                    border: const OutlineInputBorder(borderSide: BorderSide(color: AppColors.borderBlack, width: 2), borderRadius: BorderRadius.zero),
                    enabledBorder: const OutlineInputBorder(borderSide: BorderSide(color: AppColors.borderBlack, width: 2), borderRadius: BorderRadius.zero),
                  ),
                ),
                const SizedBox(height: 10),
                const Text('Password Baru', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900)),
                const SizedBox(height: 4),
                TextField(
                  controller: newController,
                  obscureText: obscureNew,
                  decoration: InputDecoration(
                    hintText: 'Minimal 8 karakter',
                    filled: true,
                    fillColor: AppColors.backgroundLight,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                    suffixIcon: IconButton(
                      icon: Icon(obscureNew ? Icons.visibility_outlined : Icons.visibility_off_outlined, size: 18),
                      onPressed: () => setDialogState(() => obscureNew = !obscureNew),
                    ),
                    border: const OutlineInputBorder(borderSide: BorderSide(color: AppColors.borderBlack, width: 2), borderRadius: BorderRadius.zero),
                    enabledBorder: const OutlineInputBorder(borderSide: BorderSide(color: AppColors.borderBlack, width: 2), borderRadius: BorderRadius.zero),
                  ),
                ),
                const SizedBox(height: 10),
                const Text('Konfirmasi Password Baru', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900)),
                const SizedBox(height: 4),
                TextField(
                  controller: confirmController,
                  obscureText: obscureConfirm,
                  decoration: InputDecoration(
                    hintText: 'Ulangi password baru',
                    filled: true,
                    fillColor: AppColors.backgroundLight,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                    suffixIcon: IconButton(
                      icon: Icon(obscureConfirm ? Icons.visibility_outlined : Icons.visibility_off_outlined, size: 18),
                      onPressed: () => setDialogState(() => obscureConfirm = !obscureConfirm),
                    ),
                    border: const OutlineInputBorder(borderSide: BorderSide(color: AppColors.borderBlack, width: 2), borderRadius: BorderRadius.zero),
                    enabledBorder: const OutlineInputBorder(borderSide: BorderSide(color: AppColors.borderBlack, width: 2), borderRadius: BorderRadius.zero),
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: isSaving ? null : () => Navigator.pop(ctx),
              child: const Text('Batal', style: TextStyle(color: AppColors.borderBlack)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primaryYellow,
                foregroundColor: AppColors.borderBlack,
                side: const BorderSide(color: AppColors.borderBlack, width: 2),
                shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
              ),
              onPressed: isSaving
                  ? null
                  : () async {
                      final curr = currentController.text;
                      final next = newController.text;
                      final confirm = confirmController.text;

                      if (curr.length < 6) {
                        setDialogState(() => dialogError = 'Password saat ini minimal 6 karakter.');
                        return;
                      }
                      if (next.length < 8) {
                        setDialogState(() => dialogError = 'Password baru minimal 8 karakter.');
                        return;
                      }
                      if (next != confirm) {
                        setDialogState(() => dialogError = 'Konfirmasi password baru tidak cocok.');
                        return;
                      }

                      setDialogState(() {
                        isSaving = true;
                        dialogError = null;
                      });

                      final auth = context.read<AuthProvider>();
                      final messenger = ScaffoldMessenger.of(context);
                      final navigator = Navigator.of(ctx);
                      final message = await auth.changePassword(
                        currentPassword: curr,
                        newPassword: next,
                      );
                      if (message != null) {
                        navigator.pop();
                        messenger.showSnackBar(
                          SnackBar(
                            content: Text(message),
                            backgroundColor: AppColors.successGreenDark,
                          ),
                        );
                      } else {
                        setDialogState(() {
                          isSaving = false;
                          dialogError = auth.errorMessage ?? 'Gagal mengganti password.';
                        });
                      }
                    },
              child: isSaving
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.borderBlack),
                    )
                  : const Text('Simpan', style: TextStyle(fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
    );
  }

  void _showServerSettingsDialog(BuildContext context) {
    final urlController = TextEditingController(text: ApiEndpoints.baseUrl);
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.cardWhite,
        shape: const RoundedRectangleBorder(
          side: BorderSide(color: AppColors.borderBlack, width: 2),
        ),
        title: const Text(
          'PENGATURAN SERVER BACKEND',
          style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
        ),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Pilih preset atau masukkan URL backend sesuai perangkat Anda:',
                style: TextStyle(fontSize: 12, color: AppColors.textMuted),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  GestureDetector(
                    onTap: () => urlController.text = 'https://sqlens-final.onrender.com/v1',
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      color: AppColors.primaryYellow,
                      child: const Text('Render (Cloud)', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ),
                  GestureDetector(
                    onTap: () => urlController.text = 'http://127.0.0.1:8000/v1',
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      color: AppColors.backgroundLight,
                      child: const Text('127.0.0.1 (USB)', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ),
                  GestureDetector(
                    onTap: () => urlController.text = 'http://192.168.1.7:8000/v1',
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      color: AppColors.backgroundLight,
                      child: const Text('192.168.1.7 (Wi-Fi)', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ),
                  GestureDetector(
                    onTap: () => urlController.text = 'http://10.0.2.2:8000/v1',
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      color: AppColors.backgroundLight,
                      child: const Text('10.0.2.2 (Emulator)', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              TextField(
                controller: urlController,
                decoration: InputDecoration(
                  filled: true,
                  fillColor: AppColors.backgroundLight,
                  border: OutlineInputBorder(
                    borderSide: const BorderSide(color: AppColors.borderBlack, width: 2),
                    borderRadius: BorderRadius.zero,
                  ),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                ),
                style: const TextStyle(fontSize: 13, fontFamily: 'monospace'),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Batal', style: TextStyle(color: AppColors.borderBlack)),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.primaryYellow,
              foregroundColor: AppColors.borderBlack,
              side: const BorderSide(color: AppColors.borderBlack, width: 2),
              shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
            ),
            onPressed: () async {
              final rawUrl = urlController.text.trim();
              final messenger = ScaffoldMessenger.of(context);
              final navigator = Navigator.of(ctx);
              try {
                await context.read<AuthProvider>().setCustomBaseUrl(rawUrl);
                navigator.pop();
                messenger.showSnackBar(
                  SnackBar(content: Text('Server disetel ke: ${ApiEndpoints.baseUrl}')),
                );
              } on ArgumentError catch (e) {
                messenger.showSnackBar(
                  SnackBar(
                    content: Text(e.message?.toString() ?? 'URL server tidak valid.'),
                    backgroundColor: AppColors.errorRed,
                  ),
                );
              } catch (_) {
                messenger.showSnackBar(
                  const SnackBar(
                    content: Text('Gagal menyimpan URL server.'),
                    backgroundColor: AppColors.errorRed,
                  ),
                );
              }
            },
            child: const Text('Simpan', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  Future<void> _refresh(BuildContext context) async {
    await context.read<AuthProvider>().initSession();
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Profil berhasil disegarkan.'),
          duration: Duration(seconds: 1),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: AppColors.cardWhite,
        elevation: 0,
        title: const Text(
          'PROFIL MAHASISWA',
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
            tooltip: 'Segarkan Profil',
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
            // User Card
            BrutalistCard(
              backgroundColor: AppColors.cardWhite,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 52,
                        height: 52,
                        decoration: BoxDecoration(
                          color: AppColors.primaryYellow,
                          border: Border.all(color: AppColors.borderBlack, width: 2),
                        ),
                        child: Center(
                          child: Text(
                            user != null && user.name.isNotEmpty ? user.name[0].toUpperCase() : 'M',
                            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 24),
                          ),
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              user?.name ?? 'Nama Pengguna',
                              style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 17),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              user?.email ?? 'email@sqlens.edu',
                              style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                            ),
                            const SizedBox(height: 4),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              color: AppColors.backgroundLight,
                              child: Text(
                                'PERAN: ${user?.role.toUpperCase() ?? "MAHASISWA"}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w900,
                                  fontSize: 10,
                                  fontFamily: 'monospace',
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Account Management Card
            BrutalistCard(
              backgroundColor: AppColors.cardWhite,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text(
                    'KELOLA AKUN',
                    style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 0.5),
                  ),
                  const SizedBox(height: 10),
                  OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.borderBlack,
                      side: const BorderSide(color: AppColors.borderBlack, width: 1.5),
                      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
                      alignment: Alignment.centerLeft,
                    ),
                    icon: const Icon(Icons.edit_outlined, size: 18),
                    label: const Text('UBAH NAMA PROFIL', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12)),
                    onPressed: () => _showEditProfileDialog(context, user?.name ?? ''),
                  ),
                  const SizedBox(height: 8),
                  OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.borderBlack,
                      side: const BorderSide(color: AppColors.borderBlack, width: 1.5),
                      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
                      alignment: Alignment.centerLeft,
                    ),
                    icon: const Icon(Icons.lock_outline, size: 18),
                    label: const Text('GANTI PASSWORD', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12)),
                    onPressed: () => _showChangePasswordDialog(context),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Server Connection Info
            BrutalistCard(
              backgroundColor: AppColors.cardWhite,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'KONEKSI SERVER BACKEND',
                        style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 0.5),
                      ),
                      GestureDetector(
                        onTap: () => _showServerSettingsDialog(context),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          color: AppColors.primaryYellow,
                          child: const Text('UBAH URL', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 10)),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(10),
                    color: AppColors.backgroundLight,
                    child: Text(
                      ApiEndpoints.baseUrl,
                      style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
                    ),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Pilih IP Wi-Fi PC (192.168.1.7) atau USB (127.0.0.1) untuk HP fisik.',
                    style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Logout Button
            BrutalistButton(
              text: 'KELUAR DARI APLIKASI',
              backgroundColor: AppColors.errorRedLight,
              textColor: AppColors.errorRed,
              icon: const Icon(Icons.logout, size: 16, color: AppColors.errorRed),
              onPressed: () {
                showDialog(
                  context: context,
                  builder: (ctx) => AlertDialog(
                    title: const Text('Konfirmasi Logout'),
                    content: const Text('Apakah Anda yakin ingin keluar dari akun SQLens?'),
                    actions: [
                      TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Batal')),
                      TextButton(
                        onPressed: () {
                          Navigator.pop(ctx);
                          context.read<PlaygroundProvider>().resetState();
                          context.read<HistoryProvider>().resetState();
                          context.read<LearningProvider>().resetState();
                          context.read<ClassroomProvider>().resetState();
                          context.read<NavigationProvider>().reset();
                          context.read<AiTutorProvider>().resetOnLogout();
                          auth.logout();
                        },
                        child: const Text('Keluar', style: TextStyle(color: AppColors.errorRed)),
                      ),
                    ],
                  ),
                );
              },
            ),
          ],
        ),
      ),
    ),
  );
}
}
