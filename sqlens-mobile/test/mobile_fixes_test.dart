import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:sqlens_mobile/core/widgets/ai_selectable_area.dart';
import 'package:sqlens_mobile/data/models/learning_material_model.dart';
import 'package:sqlens_mobile/data/models/query_execution_model.dart';
import 'package:sqlens_mobile/data/models/query_history_model.dart';
import 'package:sqlens_mobile/data/models/study_case_model.dart';
import 'package:sqlens_mobile/providers/ai_tutor_provider.dart';
import 'package:sqlens_mobile/providers/navigation_provider.dart';
import 'package:sqlens_mobile/providers/playground_provider.dart';
import 'package:sqlens_mobile/screens/ai_tutor/widgets/formatted_tutor_text.dart';
import 'package:sqlens_mobile/screens/ai_tutor/widgets/quick_ai_tutor_sheet.dart';
import 'package:sqlens_mobile/screens/playground/widgets/query_flow_graph.dart';
import 'package:sqlens_mobile/screens/playground/widgets/visualization_stepper_widget.dart';

void main() {
  test('QueryHistoryItemModel parses errorMessage from backend JSON', () {
    final model = QueryHistoryItemModel.fromJson({
      'id': 'h-1',
      'query': 'SELECT * FROM missing_table;',
      'status': 'error',
      'executedAt': '2026-12-19T10:00:00Z',
      'errorMessage': 'Tabel "missing_table" tidak ditemukan.',
    });

    expect(model.status, 'error');
    expect(model.errorMessage, 'Tabel "missing_table" tidak ditemukan.');
  });

  test('PlaygroundProvider defaults to Editor tab (1) and previewTableQuery switches to Editor', () {
    final provider = PlaygroundProvider();
    addTearDown(provider.dispose);

    expect(provider.activeTabIndex, 1);

    provider.setActiveTab(0);
    expect(provider.activeTabIndex, 0);

    provider.previewTableQuery('customers');
    expect(provider.activeTabIndex, 1);
    expect(provider.queryController.text, 'SELECT * FROM customers LIMIT 10;');
  });

  test('PlaygroundProvider validates min and max query length before executing', () async {
    final provider = PlaygroundProvider();
    addTearDown(provider.dispose);

    provider.setQuery('SEL');
    final shortOk = await provider.executeCurrentQuery();
    expect(shortOk, isFalse);
    expect(provider.errorMessage, contains('minimal 5'));

    provider.setQuery('A' * 501);
    final longOk = await provider.executeCurrentQuery();
    expect(longOk, isFalse);
    expect(provider.errorMessage, contains('500'));
  });

  test('ChallengeVerifyResultModel parses camelCase backend response', () {
    final model = ChallengeVerifyResultModel.fromJson({
      'passed': true,
      'message': 'Jawaban benar!',
      'expectedRowCount': 4,
      'actualRowCount': 4,
      'hint': null,
    });

    expect(model.passed, isTrue);
    expect(model.message, 'Jawaban benar!');
    expect(model.expectedRowCount, 4);
    expect(model.actualRowCount, 4);
    expect(model.hint, isNull);
  });

  test('LearningMaterialModel and ModuleProgressModel parse backend JSON', () {
    final material = LearningMaterialModel.fromJson({
      'id': 'mod-1',
      'title': 'Dasar SELECT',
      'topic': 'DQL',
      'difficulty': 'Dasar',
      'content': 'Gunakan SELECT untuk mengambil data dari tabel.',
      'sampleSql': 'SELECT * FROM students;',
      'status': 'published',
    });

    final progress = ModuleProgressModel.fromJson({
      'moduleId': 'mod-1',
      'status': 'completed',
      'quizScore': 8,
      'quizTotal': 10,
      'startedAt': '2026-12-19T10:00:00Z',
      'completedAt': '2026-12-19T10:15:00Z',
      'updatedAt': '2026-12-19T10:15:00Z',
    });

    expect(material.id, 'mod-1');
    expect(material.sampleSql, 'SELECT * FROM students;');
    expect(progress.moduleId, 'mod-1');
    expect(progress.status, 'completed');
    expect(progress.quizScore, 8);
    expect(progress.quizTotal, 10);
  });

  test('NavigationProvider switches tabs and resets cleanly', () {
    final nav = NavigationProvider();
    expect(nav.currentIndex, 0);

    nav.goToPlayground();
    expect(nav.currentIndex, 1);

    nav.goToAiTutor();
    expect(nav.currentIndex, 2);

    nav.reset();
    expect(nav.currentIndex, 0);
  });

  testWidgets('QuickAiTutorSheet renders quote, error chips, and continue button', (tester) async {
    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider(create: (_) => AiTutorProvider()),
          ChangeNotifierProvider(create: (_) => PlaygroundProvider()),
          ChangeNotifierProvider(create: (_) => NavigationProvider()),
        ],
        child: const MaterialApp(
          home: Scaffold(
            body: QuickAiTutorSheet(
              selectedText: 'relation "orders" does not exist',
              sourceLabel: 'Error SQL',
            ),
          ),
        ),
      ),
    );
    await tester.pump();

    expect(find.text('TANYA AI TUTOR'), findsOneWidget);
    expect(find.text('Error SQL'), findsOneWidget);
    expect(find.text('relation "orders" does not exist'), findsOneWidget);
    expect(find.text('Jelaskan singkat'), findsOneWidget);
    expect(find.text('Kenapa ini error?'), findsOneWidget);
    expect(find.text('LANJUT DI TAB AI TUTOR'), findsOneWidget);
  });

  testWidgets('AiSelectableArea wraps child without errors', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: AiSelectableArea(
            sourceLabel: 'Info Database',
            child: Text('Tabel students menyimpan data mahasiswa.'),
          ),
        ),
      ),
    );
    await tester.pump();

    expect(find.text('Tabel students menyimpan data mahasiswa.'), findsOneWidget);
  });

  testWidgets('FormattedTutorText renders bold, code, and bullets cleanly', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: FormattedTutorText(
            text:
                'Gunakan **filter baris** di `WHERE`.\n- Hanya baris `TRUE` yang lolos.\n- Cek **operator** pembanding.',
          ),
        ),
      ),
    );
    await tester.pump();

    // Raw markdown markers should not appear in rendered text
    expect(find.textContaining('**'), findsNothing);
    expect(find.textContaining('`'), findsNothing);
    // Highlighted phrases and SQL tokens should be rendered inside Text.rich
    expect(find.textContaining('filter baris', findRichText: true), findsOneWidget);
    expect(find.textContaining('WHERE', findRichText: true), findsOneWidget);
    expect(find.textContaining('TRUE', findRichText: true), findsOneWidget);
    expect(find.textContaining('operator', findRichText: true), findsOneWidget);
  });

  test('buildQueryFlowGraph builds parallel TABLE branches for JOIN queries', () {
    final steps = [
      QueryStepModel(
        stepNumber: 1,
        clause: 'FROM',
        title: 'Ambil tabel students',
        badge: 'SOURCE',
        description: 'Membaca data mahasiswa',
        explanation: 'Mengambil baris dari tabel students.',
        rowsBeforeCount: 0,
        rowsAfterCount: 8,
        rowEvaluations: const [],
      ),
      QueryStepModel(
        stepNumber: 2,
        clause: 'INNER JOIN',
        title: 'Gabung scores',
        badge: 'JOIN',
        description: 'Menggabungkan nilai',
        explanation: 'Mencocokkan students.id dengan scores.student_id.',
        rowsBeforeCount: 8,
        rowsAfterCount: 6,
        rowEvaluations: const [],
        joinDetails: JoinDetailsModel(
          leftTable: 'students',
          rightTable: 'scores',
          leftKey: 'id',
          rightKey: 'student_id',
          joinType: 'INNER JOIN',
        ),
      ),
      QueryStepModel(
        stepNumber: 3,
        clause: 'WHERE',
        title: 'Filter score >= 80',
        badge: 'FILTER',
        description: 'Saring nilai',
        explanation: 'Menyaring baris dengan score >= 80.',
        rowsBeforeCount: 6,
        rowsAfterCount: 3,
        rowEvaluations: const [],
      ),
      QueryStepModel(
        stepNumber: 4,
        clause: 'SELECT',
        title: 'Proyeksi kolom',
        badge: 'PROJECTION',
        description: 'Pilih kolom hasil',
        explanation: 'Memilih name dan score.',
        rowsBeforeCount: 3,
        rowsAfterCount: 3,
        rowEvaluations: const [],
      ),
    ];

    final graph = buildQueryFlowGraph(steps);
    expect(graph.nodes.any((n) => n.label == 'TABLE: students'), isTrue);
    expect(graph.nodes.any((n) => n.label == 'TABLE: scores'), isTrue);
    expect(graph.nodes.any((n) => n.type == QueryFlowNodeType.join), isTrue);
    expect(graph.nodes.any((n) => n.type == QueryFlowNodeType.where), isTrue);
    expect(graph.nodes.any((n) => n.type == QueryFlowNodeType.select), isTrue);
    expect(graph.nodes.last.type, QueryFlowNodeType.result);
    expect(graph.edges.length, 5);
  });

  testWidgets('VisualizationStepperWidget renders TOPOLOGI and DAFTAR RINCI toggle', (tester) async {
    final steps = [
      QueryStepModel(
        stepNumber: 1,
        clause: 'FROM',
        title: 'Tabel students',
        badge: 'SOURCE',
        description: 'Sumber',
        explanation: 'Membaca tabel students.',
        rowsBeforeCount: 0,
        rowsAfterCount: 5,
        rowEvaluations: const [],
      ),
      QueryStepModel(
        stepNumber: 2,
        clause: 'SELECT',
        title: 'Pilih nama',
        badge: 'PROJECTION',
        description: 'Proyeksi',
        explanation: 'Memilih kolom name.',
        rowsBeforeCount: 5,
        rowsAfterCount: 5,
        rowEvaluations: const [],
      ),
    ];

    await tester.pumpWidget(
      ChangeNotifierProvider(
        create: (_) => PlaygroundProvider(),
        child: MaterialApp(
          home: Scaffold(
            body: VisualizationStepperWidget(steps: steps),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('TOPOLOGI'), findsOneWidget);
    expect(find.text('DAFTAR RINCI'), findsOneWidget);
    expect(find.text('PUTAR'), findsOneWidget);
    expect(find.text('RESULT: Hasil Akhir'), findsWidgets);
  });
}
