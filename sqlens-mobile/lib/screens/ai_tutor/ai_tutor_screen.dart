import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/constants/app_colors.dart';
import '../../core/widgets/brutalist_card.dart';
import '../../providers/ai_tutor_provider.dart';
import '../../providers/playground_provider.dart';
import 'ai_tutor_history_screen.dart';
import 'widgets/tutor_message_bubble.dart';

class AiTutorScreen extends StatefulWidget {
  const AiTutorScreen({super.key});

  @override
  State<AiTutorScreen> createState() => _AiTutorScreenState();
}

class _AiTutorScreenState extends State<AiTutorScreen> {
  final _promptController = TextEditingController();
  final ScrollController _scrollController = ScrollController();

  @override
  void dispose() {
    _promptController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _showResetConfirmation(BuildContext context, AiTutorProvider aiTutor) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.cardWhite,
        shape: const RoundedRectangleBorder(
          side: BorderSide(color: AppColors.borderBlack, width: 2),
        ),
        title: const Text(
          'MULAI ULANG PERCAKAPAN?',
          style: TextStyle(fontWeight: FontWeight.w900, fontSize: 16),
        ),
        content: const Text(
          'Percakapan saat ini akan otomatis disimpan ke Riwayat AI Tutor dan layar chat akan dikembalikan ke awal. Apakah Anda ingin melanjutkan?',
          style: TextStyle(fontSize: 13, color: AppColors.borderBlack),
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
            onPressed: () {
              Navigator.pop(ctx);
              aiTutor.resetConversation();
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Sesi diarsipkan ke Riwayat dan percakapan di-reset.'),
                  duration: Duration(seconds: 1),
                ),
              );
            },
            child: const Text(
              'Mulai Ulang',
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _buildScenarioChips(AiTutorProvider aiTutor, PlaygroundProvider playground) {
    final contextLabel = 'Studi kasus: ${playground.currentActiveTitle}';
    final chips = <({String label, String? query})>[];

    if (!playground.isCustomMode && playground.activeSharedId == null) {
      if (playground.activeCaseId == 'academic') {
        chips.add((label: 'Mengapa baris tidak muncul?', query: playground.queryController.text));
      } else if (playground.activeCaseId == 'ecommerce') {
        chips.add((label: 'Cara JOIN orders & customers?', query: playground.queryController.text));
      } else if (playground.activeCaseId == 'library') {
        chips.add((label: 'Cek keterlambatan peminjaman?', query: playground.queryController.text));
      } else {
        chips.add((label: 'Jelaskan query saya ini', query: playground.queryController.text));
      }
    } else {
      chips.add((label: 'Jelaskan query saya ini', query: playground.queryController.text));
    }

    chips.add((label: 'Cara kerja INNER JOIN?', query: null));
    chips.add((label: 'WHERE vs HAVING?', query: null));

    return [
      for (var i = 0; i < chips.length; i++) ...[
        if (i > 0) const SizedBox(width: 8),
        _buildScenarioChip(
          aiTutor,
          chips[i].label,
          query: chips[i].query,
          contextLabel: contextLabel,
        ),
      ],
    ];
  }

  Future<void> _sendPrompt(AiTutorProvider aiTutor, PlaygroundProvider playground) async {
    final text = _promptController.text.trim();
    if (text.isEmpty) return;
    if (text.length < 3) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Pertanyaan minimal 3 karakter.'),
          duration: Duration(seconds: 2),
        ),
      );
      return;
    }
    _promptController.clear();
    await aiTutor.askQuestion(
      prompt: text,
      query: playground.queryController.text,
      context: 'Studi kasus: ${playground.currentActiveTitle}',
    );
    _scrollToBottom();
  }

  @override
  Widget build(BuildContext context) {
    final aiTutor = context.watch<AiTutorProvider>();
    final playground = context.watch<PlaygroundProvider>();

    return Scaffold(
      backgroundColor: AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: AppColors.cardWhite,
        elevation: 0,
        title: Row(
          children: [
            Container(
              width: 30,
              height: 30,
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
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
              color: AppColors.primaryYellow,
              child: const Text(
                'AI',
                style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13),
              ),
            ),
            const SizedBox(width: 8),
            const Text(
              'SQLENS TUTOR',
              style: TextStyle(
                fontWeight: FontWeight.w900,
                fontSize: 16,
                color: AppColors.borderBlack,
                letterSpacing: 0.5,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.history, color: AppColors.borderBlack),
            tooltip: 'Riwayat Percakapan',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const AiTutorHistoryScreen()),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.refresh, color: AppColors.borderBlack),
            tooltip: 'Mulai Ulang Percakapan',
            onPressed: () => _showResetConfirmation(context, aiTutor),
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(2),
          child: Container(color: AppColors.borderBlack, height: 2),
        ),
      ),
      body: Column(
        children: [
          // Chat message list
          Expanded(
            child: ListView.separated(
              controller: _scrollController,
              padding: const EdgeInsets.all(16.0),
              itemCount: aiTutor.messages.length,
              separatorBuilder: (context, index) => const SizedBox(height: 14),
              itemBuilder: (context, index) {
                final msg = aiTutor.messages[index];
                if (msg.isUser) {
                  return _buildUserBubble(msg.question);
                } else if (msg.isError) {
                  return _buildErrorBubble(msg, aiTutor, playground);
                } else {
                  return TutorMessageBubble(msg: msg);
                }
              },
            ),
          ),

          // Starter Scenario Chips
          SizedBox(
            height: 46,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              children: _buildScenarioChips(aiTutor, playground),
            ),
          ),
          const SizedBox(height: 8),

          // Input Bar
          Container(
            padding: const EdgeInsets.all(12),
            decoration: const BoxDecoration(
              color: AppColors.cardWhite,
              border: Border(top: BorderSide(color: AppColors.borderBlack, width: 2)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _promptController,
                    textInputAction: TextInputAction.send,
                    onSubmitted: (_) {
                      if (!aiTutor.isLoading) {
                        _sendPrompt(aiTutor, playground);
                      }
                    },
                    style: const TextStyle(fontSize: 15),
                    decoration: InputDecoration(
                      hintText: 'Tanya konsep SQL singkat...',
                      hintStyle: const TextStyle(fontSize: 14, color: AppColors.textMuted),
                      filled: true,
                      fillColor: AppColors.backgroundLight,
                      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      border: OutlineInputBorder(
                        borderSide: const BorderSide(color: AppColors.borderBlack, width: 1.5),
                        borderRadius: BorderRadius.zero,
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderSide: const BorderSide(color: AppColors.borderBlack, width: 1.5),
                        borderRadius: BorderRadius.zero,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                GestureDetector(
                  onTap: aiTutor.isLoading ? null : () => _sendPrompt(aiTutor, playground),
                  child: Container(
                    width: 46,
                    height: 46,
                    decoration: BoxDecoration(
                      color: aiTutor.isLoading ? Colors.grey[300] : AppColors.primaryYellow,
                      border: Border.all(color: AppColors.borderBlack, width: 2),
                      boxShadow: const [BoxShadow(color: AppColors.borderBlack, offset: Offset(2, 2))],
                    ),
                    child: aiTutor.isLoading
                        ? const Center(
                            child: SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.borderBlack),
                            ),
                          )
                        : const Icon(Icons.send, size: 20, color: AppColors.borderBlack),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildScenarioChip(
    AiTutorProvider provider,
    String text, {
    String? query,
    String? contextLabel,
  }) {
    return GestureDetector(
      onTap: provider.isLoading
          ? null
          : () async {
              await provider.askQuestion(
                prompt: text,
                query: query,
                context: contextLabel,
              );
              _scrollToBottom();
            },
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: AppColors.cardWhite,
          border: Border.all(color: AppColors.borderBlack, width: 1.5),
        ),
        child: Text(
          text,
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12.5, color: AppColors.borderBlack),
        ),
      ),
    );
  }

  Widget _buildUserBubble(String question) {
    return Align(
      alignment: Alignment.centerRight,
      child: Container(
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.85),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: AppColors.primaryYellow,
          border: Border.all(color: AppColors.borderBlack, width: 2),
          boxShadow: AppColors.brutalistShadow(offset: 2),
        ),
        child: Text(
          question,
          style: const TextStyle(
            fontWeight: FontWeight.w700,
            fontSize: 14.5,
            height: 1.4,
            color: AppColors.borderBlack,
          ),
        ),
      ),
    );
  }

  Widget _buildErrorBubble(AiChatMessage msg, AiTutorProvider aiTutor, PlaygroundProvider playground) {
    return Align(
      alignment: Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.9),
        child: BrutalistCard(
          backgroundColor: AppColors.errorRedLight,
          borderColor: AppColors.errorRed,
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    color: AppColors.errorRed,
                    child: const Text(
                      'AI TUTOR ERROR',
                      style: TextStyle(fontWeight: FontWeight.w900, fontSize: 11, color: Colors.white),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                msg.errorMessage ?? 'Gagal memproses pertanyaan ke server AI Tutor.',
                style: const TextStyle(fontSize: 13.5, color: AppColors.errorRed, fontWeight: FontWeight.bold, height: 1.4),
              ),
              const SizedBox(height: 10),
              GestureDetector(
                onTap: () async {
                  await aiTutor.retryMessage(
                    msg,
                    query: playground.queryController.text,
                    context: 'Studi kasus: ${playground.currentActiveTitle}',
                  );
                  _scrollToBottom();
                },
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: AppColors.cardWhite,
                    border: Border.all(color: AppColors.borderBlack, width: 1.5),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: const [
                      Icon(Icons.refresh, size: 16, color: AppColors.borderBlack),
                      SizedBox(width: 6),
                      Text('Coba Lagi', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12.5)),
                    ],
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
