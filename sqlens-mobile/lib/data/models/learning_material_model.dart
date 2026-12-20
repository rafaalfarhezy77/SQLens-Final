class LearningMaterialModel {
  final String id;
  final String title;
  final String topic;
  final String difficulty;
  final String content;
  final String sampleSql;
  final String status;
  final String? classroomId;

  LearningMaterialModel({
    required this.id,
    required this.title,
    required this.topic,
    required this.difficulty,
    required this.content,
    required this.sampleSql,
    required this.status,
    this.classroomId,
  });

  factory LearningMaterialModel.fromJson(Map<String, dynamic> json) {
    return LearningMaterialModel(
      id: json['id']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      topic: json['topic']?.toString() ?? 'SQL',
      difficulty: json['difficulty']?.toString() ?? 'Dasar',
      content: json['content']?.toString() ?? '',
      sampleSql: json['sampleSql']?.toString() ??
          json['sample_sql']?.toString() ??
          'SELECT * FROM students;',
      status: json['status']?.toString() ?? 'published',
      classroomId: json['classroomId']?.toString() ??
          json['classroom_id']?.toString(),
    );
  }
}

class ModuleProgressModel {
  final String moduleId;
  final String status; // 'not_started', 'in_progress', 'completed'
  final int? quizScore;
  final int? quizTotal;
  final String startedAt;
  final String? completedAt;
  final String updatedAt;

  ModuleProgressModel({
    required this.moduleId,
    required this.status,
    this.quizScore,
    this.quizTotal,
    required this.startedAt,
    this.completedAt,
    required this.updatedAt,
  });

  factory ModuleProgressModel.fromJson(Map<String, dynamic> json) {
    return ModuleProgressModel(
      moduleId: json['moduleId']?.toString() ??
          json['module_id']?.toString() ??
          '',
      status: json['status']?.toString() ?? 'not_started',
      quizScore: (json['quizScore'] as num?)?.toInt() ??
          (json['quiz_score'] as num?)?.toInt(),
      quizTotal: (json['quizTotal'] as num?)?.toInt() ??
          (json['quiz_total'] as num?)?.toInt(),
      startedAt: json['startedAt']?.toString() ??
          json['started_at']?.toString() ??
          '',
      completedAt: json['completedAt']?.toString() ??
          json['completed_at']?.toString(),
      updatedAt: json['updatedAt']?.toString() ??
          json['updated_at']?.toString() ??
          '',
    );
  }
}
