import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import '../../screens/ai_tutor/widgets/quick_ai_tutor_sheet.dart';

class AiSelectableArea extends StatefulWidget {
  final Widget child;
  final String sourceLabel;

  const AiSelectableArea({
    super.key,
    required this.child,
    required this.sourceLabel,
  });

  @override
  State<AiSelectableArea> createState() => _AiSelectableAreaState();
}

class _AiSelectableAreaState extends State<AiSelectableArea> {
  String _selectedText = '';

  @override
  Widget build(BuildContext context) {
    return SelectionArea(
      onSelectionChanged: (SelectedContent? content) {
        _selectedText = content?.plainText.trim() ?? '';
      },
      contextMenuBuilder: (ctx, SelectableRegionState selectableRegionState) {
        final buttonItems = List<ContextMenuButtonItem>.from(
          selectableRegionState.contextMenuButtonItems,
        );
        final capturedText = _selectedText;
        if (capturedText.isNotEmpty) {
          buttonItems.insert(
            0,
            ContextMenuButtonItem(
              label: 'Tanya AI Tutor',
              onPressed: () {
                ContextMenuController.removeAny();
                selectableRegionState.clearSelection();
                QuickAiTutorSheet.show(
                  context,
                  selectedText: capturedText,
                  sourceLabel: widget.sourceLabel,
                );
              },
            ),
          );
        }

        return AdaptiveTextSelectionToolbar.buttonItems(
          anchors: selectableRegionState.contextMenuAnchors,
          buttonItems: buttonItems,
        );
      },
      child: widget.child,
    );
  }
}

Widget buildAiTextFieldContextMenu(
  BuildContext context,
  EditableTextState editableTextState, {
  String sourceLabel = 'SQL Editor',
}) {
  final value = editableTextState.textEditingValue;
  final selection = value.selection;
  final selectedText = (selection.isValid && !selection.isCollapsed)
      ? selection.textInside(value.text).trim()
      : '';

  final buttonItems = List<ContextMenuButtonItem>.from(
    editableTextState.contextMenuButtonItems,
  );
  if (selectedText.isNotEmpty) {
    buttonItems.insert(
      0,
      ContextMenuButtonItem(
        label: 'Tanya AI Tutor',
        onPressed: () {
          editableTextState.hideToolbar();
          QuickAiTutorSheet.show(
            context,
            selectedText: selectedText,
            sourceLabel: sourceLabel,
          );
        },
      ),
    );
  }

  return AdaptiveTextSelectionToolbar.buttonItems(
    anchors: editableTextState.contextMenuAnchors,
    buttonItems: buttonItems,
  );
}
