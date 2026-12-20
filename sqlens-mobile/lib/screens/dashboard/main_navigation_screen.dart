import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants/app_colors.dart';
import '../../providers/classroom_provider.dart';
import '../../providers/history_provider.dart';
import '../../providers/learning_provider.dart';
import '../../providers/navigation_provider.dart';
import '../../providers/playground_provider.dart';
import '../ai_tutor/ai_tutor_screen.dart';
import '../history/query_history_screen.dart';
import '../playground/playground_screen.dart';
import 'home_tab.dart';
import 'profile_tab.dart';

class MainNavigationScreen extends StatefulWidget {
  const MainNavigationScreen({super.key});

  @override
  State<MainNavigationScreen> createState() => _MainNavigationScreenState();
}

class _MainNavigationScreenState extends State<MainNavigationScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<PlaygroundProvider>().initWorkspaceData();
      context.read<HistoryProvider>().fetchHistory();
      context.read<LearningProvider>().fetchLearningData();
      context.read<ClassroomProvider>().fetchClassrooms();
    });
  }

  void _onTabTapped(int index) {
    context.read<NavigationProvider>().setTab(index);
    if (index == 3) {
      context.read<HistoryProvider>().fetchHistory();
    }
  }

  @override
  Widget build(BuildContext context) {
    final currentIndex = context.watch<NavigationProvider>().currentIndex;
    final List<Widget> screens = [
      HomeTab(onNavigateToTab: _onTabTapped),
      const PlaygroundScreen(),
      const AiTutorScreen(),
      QueryHistoryScreen(onNavigateToTab: _onTabTapped),
      const ProfileTab(),
    ];

    return Scaffold(
      body: IndexedStack(
        index: currentIndex,
        children: screens,
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          border: Border(
            top: BorderSide(color: AppColors.borderBlack, width: 2),
          ),
          color: AppColors.cardWhite,
        ),
        child: BottomNavigationBar(
          currentIndex: currentIndex,
          onTap: _onTabTapped,
          type: BottomNavigationBarType.fixed,
          backgroundColor: AppColors.cardWhite,
          selectedItemColor: AppColors.borderBlack,
          unselectedItemColor: AppColors.textMuted,
          selectedLabelStyle: const TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
          unselectedLabelStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 11),
          elevation: 0,
          items: const [
            BottomNavigationBarItem(
              icon: Icon(Icons.home_outlined),
              activeIcon: Icon(Icons.home),
              label: 'Beranda',
            ),
            BottomNavigationBarItem(
              icon: Icon(Icons.code_outlined),
              activeIcon: Icon(Icons.code),
              label: 'Playground',
            ),
            BottomNavigationBarItem(
              icon: Icon(Icons.psychology_outlined),
              activeIcon: Icon(Icons.psychology),
              label: 'AI Tutor',
            ),
            BottomNavigationBarItem(
              icon: Icon(Icons.history_outlined),
              activeIcon: Icon(Icons.history),
              label: 'Riwayat',
            ),
            BottomNavigationBarItem(
              icon: Icon(Icons.person_outline),
              activeIcon: Icon(Icons.person),
              label: 'Profil',
            ),
          ],
        ),
      ),
    );
  }
}
