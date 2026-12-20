import 'package:flutter_test/flutter_test.dart';
import 'package:sqlens_mobile/data/models/classroom_model.dart';
import 'package:sqlens_mobile/data/models/custom_dataset_model.dart';
import 'package:sqlens_mobile/data/models/learning_material_model.dart';

void main() {
  test('ClassroomSummaryModel and ClassroomDetailModel parse backend JSON', () {
    final detail = ClassroomDetailModel.fromJson({
      'id': 'cls-1',
      'name': 'Basis Data A',
      'description': 'Kelas pagi',
      'courseCode': 'IF201A',
      'joinCode': 'SQL7K9',
      'teacherId': 'dos-1',
      'teacherName': 'Dr. Dosen',
      'memberCount': 1,
      'materialCount': 2,
      'datasetCount': 1,
      'createdAt': '2026-12-20T06:00:00Z',
      'members': [
        {
          'id': 'mem-1',
          'userId': 'mhs-1',
          'name': 'Mahasiswa Satu',
          'email': 'mhs1@sqlens.edu',
          'role': 'mahasiswa',
          'joinedAt': '2026-12-20T06:05:00Z',
        },
      ],
    });

    expect(detail.id, 'cls-1');
    expect(detail.courseCode, 'IF201A');
    expect(detail.joinCode, 'SQL7K9');
    expect(detail.teacherName, 'Dr. Dosen');
    expect(detail.memberCount, 1);
    expect(detail.materialCount, 2);
    expect(detail.datasetCount, 1);
    expect(detail.members.length, 1);
    expect(detail.members.first.userId, 'mhs-1');
    expect(detail.members.first.email, 'mhs1@sqlens.edu');
  });

  test('LearningMaterialModel and SharedDatasetModel parse classroom metadata', () {
    final material = LearningMaterialModel.fromJson({
      'id': 'mat-1',
      'title': 'JOIN Dasar',
      'topic': 'JOIN',
      'difficulty': 'Menengah',
      'content': 'Materi JOIN kelas A.',
      'sampleSql': 'SELECT * FROM students;',
      'status': 'published',
      'classroomId': 'cls-1',
    });

    final dataset = SharedDatasetModel.fromJson({
      'id': 'ds-1',
      'title': 'Dataset Kelas A',
      'description': 'Latihan',
      'schemaName': 'shared_abc123',
      'tableNames': ['items_a'],
      'classroomId': 'cls-1',
      'classroomName': 'Basis Data A',
      'createdByName': 'Dr. Dosen',
      'createdAt': '2026-12-20T06:10:00Z',
    });

    expect(material.classroomId, 'cls-1');
    expect(dataset.classroomId, 'cls-1');
    expect(dataset.classroomName, 'Basis Data A');
  });
}
