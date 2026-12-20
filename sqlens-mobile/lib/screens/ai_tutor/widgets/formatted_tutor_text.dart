import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';

class FormattedTutorText extends StatelessWidget {
  final String text;
  final double fontSize;
  final double height;
  final Color? textColor;

  const FormattedTutorText({
    super.key,
    required this.text,
    this.fontSize = 15,
    this.height = 1.5,
    this.textColor,
  });

  static final RegExp _numberedPrefix = RegExp(r'^(\d+)\.\s+(.*)$');
  static final RegExp _inlineTokenPattern = RegExp(r'\*\*(.+?)\*\*|`([^`]+)`');

  @override
  Widget build(BuildContext context) {
    final baseStyle = TextStyle(
      fontSize: fontSize,
      height: height,
      color: textColor ?? AppColors.textMain,
      fontWeight: FontWeight.w500,
    );

    final lines = text
        .split('\n')
        .map((l) => l.trim())
        .where((l) => l.isNotEmpty)
        .toList();

    if (lines.isEmpty) {
      return const SizedBox.shrink();
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (var i = 0; i < lines.length; i++) ...[
          if (i > 0) const SizedBox(height: 6),
          _buildLine(lines[i], baseStyle),
        ],
      ],
    );
  }

  Widget _buildLine(String line, TextStyle baseStyle) {
    // Bullet item: "- ...", "• ...", or "* ..."
    if (line.startsWith('- ') || line.startsWith('• ') || line.startsWith('* ')) {
      final content = line.substring(2).trim();
      return Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 7,
            height: 7,
            margin: EdgeInsets.only(top: (fontSize * height) * 0.36, right: 9),
            decoration: BoxDecoration(
              color: AppColors.primaryYellow,
              border: Border.all(color: AppColors.borderBlack, width: 1.2),
            ),
          ),
          Expanded(
            child: Text.rich(
              TextSpan(children: _parseInlineSpans(content, baseStyle)),
            ),
          ),
        ],
      );
    }

    // Numbered item: "1. ..."
    final numMatch = _numberedPrefix.firstMatch(line);
    if (numMatch != null) {
      final number = numMatch.group(1)!;
      final content = numMatch.group(2)!.trim();
      return Row(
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
              number,
              style: const TextStyle(
                fontSize: 10.5,
                fontWeight: FontWeight.w900,
                color: AppColors.borderBlack,
              ),
            ),
          ),
          Expanded(
            child: Text.rich(
              TextSpan(children: _parseInlineSpans(content, baseStyle)),
            ),
          ),
        ],
      );
    }

    return Text.rich(
      TextSpan(children: _parseInlineSpans(line, baseStyle)),
    );
  }

  List<InlineSpan> _parseInlineSpans(String input, TextStyle baseStyle) {
    final spans = <InlineSpan>[];
    var cursor = 0;

    for (final match in _inlineTokenPattern.allMatches(input)) {
      if (match.start > cursor) {
        spans.add(TextSpan(
          text: input.substring(cursor, match.start),
          style: baseStyle,
        ));
      }

      final boldText = match.group(1);
      final codeText = match.group(2);

      if (boldText != null) {
        spans.add(TextSpan(
          text: boldText,
          style: baseStyle.copyWith(
            fontWeight: FontWeight.w900,
            color: AppColors.borderBlack,
            backgroundColor: AppColors.primaryYellow.withValues(alpha: 0.45),
          ),
        ));
      } else if (codeText != null) {
        spans.add(TextSpan(
          text: ' $codeText ',
          style: baseStyle.copyWith(
            fontFamily: 'monospace',
            fontWeight: FontWeight.w800,
            fontSize: (baseStyle.fontSize ?? 14) - 1,
            color: AppColors.accentBlue,
            backgroundColor: AppColors.accentBlueLight,
          ),
        ));
      }

      cursor = match.end;
    }

    if (cursor < input.length) {
      spans.add(TextSpan(
        text: input.substring(cursor),
        style: baseStyle,
      ));
    }

    if (spans.isEmpty) {
      spans.add(TextSpan(text: input, style: baseStyle));
    }

    return spans;
  }
}
