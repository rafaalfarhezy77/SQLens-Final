import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/widgets/brutalist_card.dart';
import '../../../providers/ai_tutor_provider.dart';
import 'formatted_tutor_text.dart';

class TutorMessageBubble extends StatefulWidget {
  final AiChatMessage msg;

  const TutorMessageBubble({super.key, required this.msg});

  @override
  State<TutorMessageBubble> createState() => _TutorMessageBubbleState();
}

class _TutorMessageBubbleState extends State<TutorMessageBubble> {
  bool _showReasoning = false;

  @override
  Widget build(BuildContext context) {
    final res = widget.msg.response;
    final hasReasoning = res != null && res.reasoning.isNotEmpty;

    return Align(
      alignment: Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.92),
        child: BrutalistCard(
          backgroundColor: AppColors.cardWhite,
          padding: const EdgeInsets.all(15),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                    color: AppColors.primaryYellow,
                    child: const Text(
                      'TUTOR',
                      style: TextStyle(fontWeight: FontWeight.w900, fontSize: 11),
                    ),
                  ),
                  const SizedBox(width: 8),
                  if (res != null && res.sqlConcept.isNotEmpty)
                    Expanded(
                      child: Align(
                        alignment: Alignment.centerRight,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                          color: AppColors.accentBlueLight,
                          child: Text(
                            res.sqlConcept,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 11,
                              color: AppColors.accentBlue,
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              FormattedTutorText(
                text: res?.explanation ?? widget.msg.question,
                fontSize: 15,
                height: 1.5,
                textColor: AppColors.textMain,
              ),
              if (res != null && res.hint.trim().isNotEmpty) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  decoration: BoxDecoration(
                    color: AppColors.successGreenLight,
                    border: Border.all(color: AppColors.successGreen, width: 1.5),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.lightbulb_outline, size: 19, color: AppColors.successGreenDark),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'TIPS',
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.5,
                                color: AppColors.successGreenDark,
                              ),
                            ),
                            const SizedBox(height: 2),
                            FormattedTutorText(
                              text: res.hint,
                              fontSize: 13.5,
                              height: 1.45,
                              textColor: AppColors.successGreenDark,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              if (hasReasoning) ...[
                const SizedBox(height: 10),
                InkWell(
                  onTap: () {
                    setState(() {
                      _showReasoning = !_showReasoning;
                    });
                  },
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          _showReasoning ? Icons.expand_less : Icons.expand_more,
                          size: 18,
                          color: AppColors.accentBlue,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          _showReasoning
                              ? 'Sembunyikan langkah'
                              : 'Lihat langkah detail (${res.reasoning.length})',
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                            color: AppColors.accentBlue,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                if (_showReasoning) ...[
                  const SizedBox(height: 6),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.backgroundLight,
                      border: Border.all(color: AppColors.borderBlack, width: 1),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        for (var i = 0; i < res.reasoning.length; i++) ...[
                          if (i > 0) const SizedBox(height: 7),
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                width: 20,
                                height: 20,
                                margin: const EdgeInsets.only(top: 1, right: 8),
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  color: AppColors.primaryYellow,
                                  border: Border.all(color: AppColors.borderBlack, width: 1.2),
                                ),
                                child: Text(
                                  '${i + 1}',
                                  style: const TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w900,
                                    color: AppColors.borderBlack,
                                  ),
                                ),
                              ),
                              Expanded(
                                child: FormattedTutorText(
                                  text: res.reasoning[i].replaceFirst(RegExp(r'^\d+\.\s*'), ''),
                                  fontSize: 13.5,
                                  height: 1.45,
                                  textColor: AppColors.textMain,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ],
            ],
          ),
        ),
      ),
    );
  }
}
