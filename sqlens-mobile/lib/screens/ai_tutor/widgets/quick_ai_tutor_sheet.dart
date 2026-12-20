import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/widgets/brutalist_card.dart';
import '../../../providers/ai_tutor_provider.dart';
import '../../../providers/navigation_provider.dart';
import '../../../providers/playground_provider.dart';
import 'tutor_message_bubble.dart';

class QuickAiTutorSheet extends StatefulWidget {
  final String selectedText;
  final String sourceLabel;

  const QuickAiTutorSheet({
    super.key,
    required this.selectedText,
    required this.sourceLabel,
  });

  static void show(
    BuildContext context, {
    required String selectedText,
    required String sourceLabel,
  }) {
    final cleaned = selectedText.trim();
    if (cleaned.isEmpty) return;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.cardWhite,
      shape: const RoundedRectangleBorder(
        side: BorderSide(color: AppColors.borderBlack, width: 2),
      ),
      builder: (_) => QuickAiTutorSheet(
        selectedText: cleaned,
        sourceLabel: sourceLabel,
      ),
    );
  }

  @override
  State<QuickAiTutorSheet> createState() => _QuickAiTutorSheetState();
}

class _QuickAiTutorSheetState extends State<QuickAiTutorSheet> {
  final TextEditingController _inputController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  late final int _sessionStartIndex;

  String get _snippet {
    final collapsed = widget.selectedText.replaceAll(RegExp(r'\s+'), ' ').trim();
    return collapsed.length > 300 ? '${collapsed.substring(0, 300)}...' : collapsed;
  }

  bool get _isErrorSource => widget.sourceLabel.toLowerCase().contains('error');

  @override
  void initState() {
    super.initState();
    _sessionStartIndex = context.read<AiTutorProvider>().messages.length;
  }

  @override
  void dispose() {
    _inputController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 260),
          curve: Curves.easeOut,
        );
      }
    });
  }

  String _buildContextLabel(PlaygroundProvider playground) {
    final combined = '${widget.sourceLabel} | ${playground.currentActiveTitle}';
    return combined.length > 100 ? combined.substring(0, 100) : combined;
  }

  Future<void> _sendPrompt(String prompt) async {
    final aiTutor = context.read<AiTutorProvider>();
    final playground = context.read<PlaygroundProvider>();
    if (aiTutor.isLoading) return;

    await aiTutor.askQuestion(
      prompt: prompt,
      query: playground.queryController.text,
      context: _buildContextLabel(playground),
    );
    _scrollToBottom();
  }

  Future<void> _submitCustomQuestion() async {
    final raw = _inputController.text.trim();
    if (raw.isEmpty) return;
    if (raw.length < 3) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Pertanyaan minimal 3 karakter.'),
          duration: Duration(seconds: 2),
        ),
      );
      return;
    }

    _inputController.clear();
    await _sendPrompt('Terkait "$_snippet": $raw');
  }

  @override
  Widget build(BuildContext context) {
    final aiTutor = context.watch<AiTutorProvider>();
    final playground = context.read<PlaygroundProvider>();
    final startIdx = _sessionStartIndex.clamp(0, aiTutor.messages.length);
    final sheetMessages = aiTutor.messages.sublist(startIdx);

    final whyLabel = _isErrorSource ? 'Kenapa ini error?' : 'Kenapa ini terjadi?';
    final whyPrompt = _isErrorSource
        ? 'Kenapa error ini terjadi dan bagaimana cara memperbaikinya: "$_snippet"?'
        : 'Mengapa hal ini terjadi atau digunakan pada SQL: "$_snippet"?';

    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: DraggableScrollableSheet(
        initialChildSize: 0.78,
        minChildSize: 0.5,
        maxChildSize: 0.95,
        expand: false,
        builder: (_, sheetScrollController) => Column(
          children: [
            // Header Bar
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
              decoration: const BoxDecoration(
                color: AppColors.primaryYellow,
                border: Border(bottom: BorderSide(color: AppColors.borderBlack, width: 2)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.psychology, size: 20, color: AppColors.borderBlack),
                  const SizedBox(width: 8),
                  const Text(
                    'TANYA AI TUTOR',
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      fontSize: 14,
                      letterSpacing: 0.5,
                      color: AppColors.borderBlack,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.cardWhite,
                          border: Border.all(color: AppColors.borderBlack, width: 1.2),
                        ),
                        child: Text(
                          widget.sourceLabel,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                            color: AppColors.borderBlack,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  GestureDetector(
                    onTap: () => Navigator.pop(context),
                    child: const Icon(Icons.close, size: 20, color: AppColors.borderBlack),
                  ),
                ],
              ),
            ),

            // Selected Text Quote Card
            Container(
              width: double.infinity,
              margin: const EdgeInsets.fromLTRB(14, 12, 14, 8),
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.backgroundLight,
                border: Border.all(color: AppColors.borderBlack, width: 1.5),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'TEKS YANG DIPILIH',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.5,
                      color: AppColors.textMuted,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    widget.selectedText,
                    maxLines: 4,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontFamily: 'monospace',
                      fontSize: 12.5,
                      height: 1.35,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textMain,
                    ),
                  ),
                ],
              ),
            ),

            // Quick Action Chips
            SizedBox(
              height: 42,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                children: [
                  _buildQuickChip(
                    label: 'Jelaskan singkat',
                    disabled: aiTutor.isLoading,
                    onTap: () => _sendPrompt('Jelaskan singkat maksud bagian ini: "$_snippet"'),
                  ),
                  const SizedBox(width: 8),
                  _buildQuickChip(
                    label: whyLabel,
                    disabled: aiTutor.isLoading,
                    onTap: () => _sendPrompt(whyPrompt),
                  ),
                  const SizedBox(width: 8),
                  _buildQuickChip(
                    label: 'Contoh lain',
                    disabled: aiTutor.isLoading,
                    onTap: () => _sendPrompt('Berikan 1 contoh singkat penggunaan dari: "$_snippet"'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 6),
            const Divider(height: 1, thickness: 1.5, color: AppColors.borderBlack),

            // Response Area
            Expanded(
              child: Container(
                color: AppColors.backgroundLight,
                child: sheetMessages.isEmpty && !aiTutor.isLoading
                    ? const Center(
                        child: Padding(
                          padding: EdgeInsets.all(24.0),
                          child: Text(
                            'Pilih aksi cepat di atas atau ketik pertanyaanmu tentang teks yang dipilih.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 13.5,
                              height: 1.45,
                              color: AppColors.textMuted,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                      )
                    : ListView.separated(
                        controller: _scrollController,
                        padding: const EdgeInsets.all(14),
                        itemCount: sheetMessages.length + (aiTutor.isLoading ? 1 : 0),
                        separatorBuilder: (_, _) => const SizedBox(height: 12),
                        itemBuilder: (_, index) {
                          if (index == sheetMessages.length) {
                            return Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: AppColors.cardWhite,
                                border: Border.all(color: AppColors.borderBlack, width: 1.5),
                              ),
                              child: const Row(
                                children: [
                                  SizedBox(
                                    width: 16,
                                    height: 16,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: AppColors.borderBlack,
                                    ),
                                  ),
                                  SizedBox(width: 10),
                                  Expanded(
                                    child: Text(
                                      'SQLens Tutor sedang menyiapkan jawaban singkat...',
                                      style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                                    ),
                                  ),
                                ],
                              ),
                            );
                          }

                          final msg = sheetMessages[index];
                          if (msg.isUser) {
                            return Align(
                              alignment: Alignment.centerRight,
                              child: Container(
                                constraints: BoxConstraints(
                                  maxWidth: MediaQuery.of(context).size.width * 0.84,
                                ),
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                decoration: BoxDecoration(
                                  color: AppColors.primaryYellow,
                                  border: Border.all(color: AppColors.borderBlack, width: 2),
                                  boxShadow: AppColors.brutalistShadow(offset: 2),
                                ),
                                child: Text(
                                  msg.question,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                    fontSize: 13.5,
                                    height: 1.35,
                                    color: AppColors.borderBlack,
                                  ),
                                ),
                              ),
                            );
                          } else if (msg.isError) {
                            return Align(
                              alignment: Alignment.centerLeft,
                              child: BrutalistCard(
                                backgroundColor: AppColors.errorRedLight,
                                borderColor: AppColors.errorRed,
                                padding: const EdgeInsets.all(12),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      msg.errorMessage ?? 'Gagal memproses pertanyaan.',
                                      style: const TextStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.bold,
                                        color: AppColors.errorRed,
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    GestureDetector(
                                      onTap: () async {
                                        await aiTutor.retryMessage(
                                          msg,
                                          query: playground.queryController.text,
                                          context: _buildContextLabel(playground),
                                        );
                                        _scrollToBottom();
                                      },
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                        decoration: BoxDecoration(
                                          color: AppColors.cardWhite,
                                          border: Border.all(color: AppColors.borderBlack, width: 1.5),
                                        ),
                                        child: const Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: [
                                            Icon(Icons.refresh, size: 14, color: AppColors.borderBlack),
                                            SizedBox(width: 4),
                                            Text(
                                              'Coba Lagi',
                                              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            );
                          } else {
                            return TutorMessageBubble(msg: msg);
                          }
                        },
                      ),
              ),
            ),

            // Custom Question Input Bar
            Container(
              padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
              decoration: const BoxDecoration(
                color: AppColors.cardWhite,
                border: Border(top: BorderSide(color: AppColors.borderBlack, width: 2)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _inputController,
                      textInputAction: TextInputAction.send,
                      onSubmitted: (_) => _submitCustomQuestion(),
                      style: const TextStyle(fontSize: 14.5),
                      decoration: const InputDecoration(
                        hintText: 'Tanya soal teks ini...',
                        hintStyle: TextStyle(fontSize: 14, color: AppColors.textMuted),
                        filled: true,
                        fillColor: AppColors.backgroundLight,
                        contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        border: OutlineInputBorder(
                          borderSide: BorderSide(color: AppColors.borderBlack, width: 1.5),
                          borderRadius: BorderRadius.zero,
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderSide: BorderSide(color: AppColors.borderBlack, width: 1.5),
                          borderRadius: BorderRadius.zero,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  GestureDetector(
                    onTap: aiTutor.isLoading ? null : _submitCustomQuestion,
                    child: Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: aiTutor.isLoading ? Colors.grey[300] : AppColors.primaryYellow,
                        border: Border.all(color: AppColors.borderBlack, width: 2),
                        boxShadow: const [BoxShadow(color: AppColors.borderBlack, offset: Offset(2, 2))],
                      ),
                      child: const Icon(Icons.send, size: 19, color: AppColors.borderBlack),
                    ),
                  ),
                ],
              ),
            ),

            // Continue in AI Tutor Tab Footer
            Container(
              width: double.infinity,
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
              color: AppColors.cardWhite,
              child: OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.borderBlack,
                  backgroundColor: AppColors.backgroundLight,
                  side: const BorderSide(color: AppColors.borderBlack, width: 1.5),
                  shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                  padding: const EdgeInsets.symmetric(vertical: 10),
                ),
                icon: const Icon(Icons.open_in_new, size: 16),
                label: const Text(
                  'LANJUT DI TAB AI TUTOR',
                  style: TextStyle(fontWeight: FontWeight.w900, fontSize: 12, letterSpacing: 0.4),
                ),
                onPressed: () {
                  context.read<NavigationProvider>().goToAiTutor();
                  Navigator.of(context).popUntil((route) => route.isFirst);
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildQuickChip({
    required String label,
    required bool disabled,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: disabled ? null : onTap,
      child: Opacity(
        opacity: disabled ? 0.5 : 1.0,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.primaryYellow,
            border: Border.all(color: AppColors.borderBlack, width: 1.5),
            boxShadow: const [BoxShadow(color: AppColors.borderBlack, offset: Offset(1.5, 1.5))],
          ),
          child: Text(
            label,
            style: const TextStyle(
              fontWeight: FontWeight.w900,
              fontSize: 12,
              color: AppColors.borderBlack,
            ),
          ),
        ),
      ),
    );
  }
}
