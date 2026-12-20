class ClassroomMemberModel {
  final String id;
  final String userId;
  final String name;
  final String email;
  final String role;
  final String joinedAt;

  ClassroomMemberModel({
    required this.id,
    required this.userId,
    required this.name,
    required this.email,
    required this.role,
    required this.joinedAt,
  });

  factory ClassroomMemberModel.fromJson(Map<String, dynamic> json) {
    return ClassroomMemberModel(
      id: json['id']?.toString() ?? '',
      userId: json['userId']?.toString() ?? json['user_id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      role: json['role']?.toString() ?? 'mahasiswa',
      joinedAt: json['joinedAt']?.toString() ?? json['joined_at']?.toString() ?? '',
    );
  }
}

class ClassroomSummaryModel {
  final String id;
  final String name;
  final String description;
  final String courseCode;
  final String joinCode;
  final String teacherId;
  final String teacherName;
  final int memberCount;
  final int materialCount;
  final int datasetCount;
  final String createdAt;

  ClassroomSummaryModel({
    required this.id,
    required this.name,
    required this.description,
    required this.courseCode,
    required this.joinCode,
    required this.teacherId,
    required this.teacherName,
    required this.memberCount,
    required this.materialCount,
    required this.datasetCount,
    required this.createdAt,
  });

  factory ClassroomSummaryModel.fromJson(Map<String, dynamic> json) {
    return ClassroomSummaryModel(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      courseCode: json['courseCode']?.toString() ?? json['course_code']?.toString() ?? '',
      joinCode: json['joinCode']?.toString() ?? json['join_code']?.toString() ?? '',
      teacherId: json['teacherId']?.toString() ?? json['teacher_id']?.toString() ?? '',
      teacherName: json['teacherName']?.toString() ?? json['teacher_name']?.toString() ?? 'Dosen',
      memberCount: (json['memberCount'] as num?)?.toInt() ??
          (json['member_count'] as num?)?.toInt() ??
          0,
      materialCount: (json['materialCount'] as num?)?.toInt() ??
          (json['material_count'] as num?)?.toInt() ??
          0,
      datasetCount: (json['datasetCount'] as num?)?.toInt() ??
          (json['dataset_count'] as num?)?.toInt() ??
          0,
      createdAt: json['createdAt']?.toString() ?? json['created_at']?.toString() ?? '',
    );
  }
}

class ClassroomDetailModel extends ClassroomSummaryModel {
  final List<ClassroomMemberModel> members;

  ClassroomDetailModel({
    required super.id,
    required super.name,
    required super.description,
    required super.courseCode,
    required super.joinCode,
    required super.teacherId,
    required super.teacherName,
    required super.memberCount,
    required super.materialCount,
    required super.datasetCount,
    required super.createdAt,
    required this.members,
  });

  factory ClassroomDetailModel.fromJson(Map<String, dynamic> json) {
    final rawMembers = json['members'] as List<dynamic>? ?? [];
    return ClassroomDetailModel(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      courseCode: json['courseCode']?.toString() ?? json['course_code']?.toString() ?? '',
      joinCode: json['joinCode']?.toString() ?? json['join_code']?.toString() ?? '',
      teacherId: json['teacherId']?.toString() ?? json['teacher_id']?.toString() ?? '',
      teacherName: json['teacherName']?.toString() ?? json['teacher_name']?.toString() ?? 'Dosen',
      memberCount: (json['memberCount'] as num?)?.toInt() ??
          (json['member_count'] as num?)?.toInt() ??
          rawMembers.length,
      materialCount: (json['materialCount'] as num?)?.toInt() ??
          (json['material_count'] as num?)?.toInt() ??
          0,
      datasetCount: (json['datasetCount'] as num?)?.toInt() ??
          (json['dataset_count'] as num?)?.toInt() ??
          0,
      createdAt: json['createdAt']?.toString() ?? json['created_at']?.toString() ?? '',
      members: rawMembers
          .map((m) => ClassroomMemberModel.fromJson(Map<String, dynamic>.from(m as Map)))
          .toList(),
    );
  }
}
