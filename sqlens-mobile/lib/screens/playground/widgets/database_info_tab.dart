import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/widgets/ai_selectable_area.dart';
import '../../../core/widgets/brutalist_card.dart';
import '../../../data/models/custom_dataset_model.dart';
import '../../../data/models/study_case_model.dart';
import '../../../providers/playground_provider.dart';
import 'custom_dataset_bottom_sheet.dart';
import 'study_case_bottom_sheet.dart';

class DatabaseInfoTab extends StatelessWidget {
  const DatabaseInfoTab({super.key});

  @override
  Widget build(BuildContext context) {
    final playground = context.watch<PlaygroundProvider>();

    final String modeLabel = playground.isCustomMode
        ? 'DB KUSTOM'
        : playground.activeSharedId != null
            ? 'TUGAS DOSEN'
            : 'STUDI KASUS';

    final Color modeColor = playground.activeSharedId != null
        ? AppColors.successGreenLight
        : AppColors.primaryYellow;

    final String? description = playground.isCustomMode
        ? 'Skema sandbox pribadi yang diunggah dari CSV atau skrip DDL SQL.'
        : playground.activeSharedDetail != null
            ? playground.activeSharedDetail!.description
            : playground.activeCaseDetail?.description;

    final String? category = (!playground.isCustomMode && playground.activeSharedId == null)
        ? playground.activeCaseDetail?.category
        : null;

    final String? difficulty = (!playground.isCustomMode && playground.activeSharedId == null)
        ? playground.activeCaseDetail?.difficulty
        : null;

    final List<dynamic> tables = playground.isCustomMode
        ? (playground.customDatasetInfo?.tables ?? [])
        : playground.activeSharedDetail != null
            ? playground.activeSharedDetail!.tables
            : (playground.activeCaseDetail?.tables ?? []);

    return AiSelectableArea(
      sourceLabel: 'Info Database',
      child: RefreshIndicator(
        color: AppColors.borderBlack,
        backgroundColor: AppColors.primaryYellow,
        onRefresh: () => playground.initWorkspaceData(),
        child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        children: [
          // Active Database Overview Card
          BrutalistCard(
            backgroundColor: AppColors.cardWhite,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: modeColor,
                        border: Border.all(color: AppColors.borderBlack, width: 1.5),
                      ),
                      child: Text(
                        modeLabel,
                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900),
                      ),
                    ),
                    if (category != null && category.isNotEmpty) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                        color: AppColors.backgroundLight,
                        child: Text(
                          category,
                          style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                    if (difficulty != null && difficulty.isNotEmpty) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                        color: AppColors.accentBlueLight,
                        child: Text(
                          difficulty,
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: AppColors.accentBlue,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  playground.currentActiveTitle,
                  style: const TextStyle(
                    fontWeight: FontWeight.w900,
                    fontSize: 18,
                    color: AppColors.borderBlack,
                  ),
                ),
                if (description != null && description.trim().isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(
                    description,
                    style: const TextStyle(
                      fontSize: 13.5,
                      height: 1.45,
                      color: AppColors.textMuted,
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.borderBlack,
                        side: const BorderSide(color: AppColors.borderBlack, width: 1.5),
                        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                      ),
                      icon: const Icon(Icons.menu_book_outlined, size: 16),
                      label: const Text(
                        'Ganti Studi Kasus',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
                      ),
                      onPressed: () => StudyCaseBottomSheet.show(context),
                    ),
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: AppColors.borderBlack,
                        side: const BorderSide(color: AppColors.borderBlack, width: 1.5),
                        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.zero),
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                      ),
                      icon: const Icon(Icons.upload_file_outlined, size: 16),
                      label: const Text(
                        'Upload DB Kustom',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
                      ),
                      onPressed: () => CustomDatasetBottomSheet.show(context),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Section Header
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'DAFTAR TABEL (${tables.length})',
                style: const TextStyle(
                  fontWeight: FontWeight.w900,
                  fontSize: 13,
                  letterSpacing: 0.5,
                ),
              ),
              if (tables.isNotEmpty)
                const Text(
                  'Tap kolom untuk sisip ke Editor',
                  style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                ),
            ],
          ),
          const SizedBox(height: 10),

          if (playground.isLoadingData)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 40),
              child: Center(
                child: CircularProgressIndicator(color: AppColors.borderBlack),
              ),
            )
          else if (tables.isEmpty)
            BrutalistCard(
              backgroundColor: AppColors.cardWhite,
              child: Column(
                children: [
                  const Icon(Icons.storage_outlined, size: 42, color: AppColors.textMuted),
                  const SizedBox(height: 10),
                  const Text(
                    'INFORMASI DATABASE BELUM TERMUAT',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontWeight: FontWeight.w900, fontSize: 14),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Pastikan koneksi server aktif, lalu muat ulang agar daftar tabel dan contoh data muncul di sini.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13, color: AppColors.textMuted, height: 1.4),
                  ),
                  const SizedBox(height: 14),
                  BrutalistButton(
                    text: 'MUAT ULANG DATABASE',
                    icon: const Icon(Icons.refresh, size: 16, color: AppColors.borderBlack),
                    onPressed: () => playground.initWorkspaceData(),
                  ),
                ],
              ),
            )
          else
            ...tables.map((tbl) => _buildTableCard(context, playground, tbl)),
        ],
      ),
      ),
    );
  }

  Widget _buildTableCard(
    BuildContext context,
    PlaygroundProvider playground,
    dynamic tbl,
  ) {
    final String tableName = tbl.name as String;
    final List<String> columns = tbl.columns as List<String>;
    final List<Map<String, dynamic>> rows = tbl is StudyCaseTableModel
        ? tbl.sampleRows
        : (tbl as DatasetTableModel).rows;
    final String? tableDescription = tbl is StudyCaseTableModel
        ? tbl.description
        : (tbl as DatasetTableModel).relationship;

    final previewRows = rows.take(10).toList();

    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: BrutalistCard(
        backgroundColor: AppColors.cardWhite,
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Table Name & Row Count
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                  color: AppColors.borderBlack,
                  child: const Text(
                    'TABEL',
                    style: TextStyle(
                      color: AppColors.cardWhite,
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    tableName,
                    style: const TextStyle(
                      fontFamily: 'monospace',
                      fontWeight: FontWeight.w900,
                      fontSize: 16,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  color: AppColors.backgroundLight,
                  child: Text(
                    '${rows.length} baris',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textMuted,
                    ),
                  ),
                ),
              ],
            ),

            if (tableDescription != null && tableDescription.trim().isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                tableDescription,
                style: const TextStyle(
                  fontSize: 13,
                  height: 1.4,
                  color: AppColors.textMuted,
                ),
              ),
            ],

            const SizedBox(height: 10),
            const Text(
              'KOLOM:',
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.4),
            ),
            const SizedBox(height: 6),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: columns.map((col) {
                return GestureDetector(
                  onTap: () {
                    playground.insertKeyword(col);
                    ScaffoldMessenger.of(context).hideCurrentSnackBar();
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('Kolom "$col" disisipkan ke Editor.'),
                        duration: const Duration(seconds: 1),
                      ),
                    );
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.backgroundLight,
                      border: Border.all(color: AppColors.borderBlack, width: 1.2),
                    ),
                    child: Text(
                      col,
                      style: const TextStyle(
                        fontFamily: 'monospace',
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),

            if (previewRows.isNotEmpty) ...[
              const SizedBox(height: 12),
              const Text(
                'CONTOH ISI DATA:',
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.4),
              ),
              const SizedBox(height: 6),
              Container(
                decoration: BoxDecoration(
                  border: Border.all(color: AppColors.borderBlack, width: 1.5),
                ),
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: DataTable(
                    headingRowHeight: 34,
                    dataRowMinHeight: 30,
                    dataRowMaxHeight: 34,
                    headingRowColor: WidgetStateProperty.all(AppColors.primaryYellow),
                    border: TableBorder(
                      horizontalInside: BorderSide(
                        color: AppColors.borderBlack.withValues(alpha: 0.15),
                        width: 1,
                      ),
                      verticalInside: BorderSide(
                        color: AppColors.borderBlack.withValues(alpha: 0.15),
                        width: 1,
                      ),
                    ),
                    columns: columns.map((col) {
                      return DataColumn(
                        label: Text(
                          col,
                          style: const TextStyle(
                            fontFamily: 'monospace',
                            fontWeight: FontWeight.w900,
                            fontSize: 12,
                            color: AppColors.borderBlack,
                          ),
                        ),
                      );
                    }).toList(),
                    rows: previewRows.map((r) {
                      return DataRow(
                        cells: columns.map((col) {
                          final val = r[col];
                          return DataCell(
                            Text(
                              val == null ? 'NULL' : val.toString(),
                              style: TextStyle(
                                fontFamily: 'monospace',
                                fontSize: 12,
                                color: val == null ? Colors.grey : AppColors.textMain,
                                fontStyle: val == null ? FontStyle.italic : FontStyle.normal,
                              ),
                            ),
                          );
                        }).toList(),
                      );
                    }).toList(),
                  ),
                ),
              ),
            ],

            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: BrutalistButton(
                text: 'COBA QUERY TABEL INI',
                backgroundColor: AppColors.primaryYellow,
                icon: const Icon(Icons.play_arrow, size: 16, color: AppColors.borderBlack),
                onPressed: () => playground.previewTableQuery(tableName),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
