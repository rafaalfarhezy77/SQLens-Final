import 'package:flutter/material.dart';
import '../core/constants/api_endpoints.dart';
import '../core/network/api_client.dart';
import '../core/network/api_exception.dart';
import '../data/models/classroom_model.dart';
import '../data/models/custom_dataset_model.dart';
import '../data/models/learning_material_model.dart';

class ClassroomProvider extends ChangeNotifier {
  final ApiClient _apiClient = ApiClient();

  List<ClassroomSummaryModel> _classrooms = [];
  ClassroomDetailModel? _activeDetail;
  List<LearningMaterialModel> _classMaterials = [];
  List<SharedDatasetModel> _classDatasets = [];
  bool _isLoading = false;
  bool _isSubmitting = false;
  String? _errorMessage;

  List<ClassroomSummaryModel> get classrooms => _classrooms;
  ClassroomDetailModel? get activeDetail => _activeDetail;
  List<LearningMaterialModel> get classMaterials => _classMaterials;
  List<SharedDatasetModel> get classDatasets => _classDatasets;
  bool get isLoading => _isLoading;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }

  Future<void> fetchClassrooms() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _apiClient.get(ApiEndpoints.classrooms);
      final data = res.data;
      if (data is Map && data['items'] is List) {
        _classrooms = (data['items'] as List)
            .map((item) =>
                ClassroomSummaryModel.fromJson(Map<String, dynamic>.from(item as Map)))
            .toList();
      } else {
        _classrooms = [];
      }
    } on ApiException catch (e) {
      _errorMessage = e.message;
    } catch (_) {
      _errorMessage = 'Gagal memuat daftar kelas. Periksa koneksi server Anda.';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> loadClassroomWorkspace(String classroomId) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final results = await Future.wait([
        _apiClient.get(ApiEndpoints.classroomDetail(classroomId)),
        _apiClient.get(
          ApiEndpoints.materials,
          queryParameters: {'classroomId': classroomId},
        ),
        _apiClient.get(
          ApiEndpoints.sharedDatasets,
          queryParameters: {'classroomId': classroomId},
        ),
      ]);

      if (results[0].data is Map) {
        _activeDetail = ClassroomDetailModel.fromJson(
          Map<String, dynamic>.from(results[0].data as Map),
        );
      } else {
        _activeDetail = null;
      }

      final matData = results[1].data;
      if (matData is Map && matData['items'] is List) {
        _classMaterials = (matData['items'] as List)
            .map((item) =>
                LearningMaterialModel.fromJson(Map<String, dynamic>.from(item as Map)))
            .toList();
      } else {
        _classMaterials = [];
      }

      final dsData = results[2].data;
      if (dsData is Map && dsData['items'] is List) {
        _classDatasets = (dsData['items'] as List)
            .map((item) =>
                SharedDatasetModel.fromJson(Map<String, dynamic>.from(item as Map)))
            .toList();
      } else {
        _classDatasets = [];
      }

      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      return false;
    } catch (_) {
      _errorMessage = 'Gagal memuat ruang kelas.';
      return false;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<ClassroomDetailModel?> createClassroom({
    required String name,
    String courseCode = '',
    String description = '',
  }) async {
    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _apiClient.post(
        ApiEndpoints.classrooms,
        data: {
          'name': name.trim(),
          'courseCode': courseCode.trim(),
          'description': description.trim(),
        },
      );
      if (res.data is Map) {
        final created = ClassroomDetailModel.fromJson(
          Map<String, dynamic>.from(res.data as Map),
        );
        _classrooms = [created, ..._classrooms.where((c) => c.id != created.id)];
        _activeDetail = created;
        return created;
      }
      return null;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      return null;
    } catch (_) {
      _errorMessage = 'Gagal membuat kelas baru.';
      return null;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<ClassroomDetailModel?> joinClassroom(String joinCode) async {
    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _apiClient.post(
        ApiEndpoints.joinClassroom,
        data: {'joinCode': joinCode.trim().toUpperCase()},
      );
      if (res.data is Map) {
        final joined = ClassroomDetailModel.fromJson(
          Map<String, dynamic>.from(res.data as Map),
        );
        _classrooms = [joined, ..._classrooms.where((c) => c.id != joined.id)];
        _activeDetail = joined;
        return joined;
      }
      return null;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      return null;
    } catch (_) {
      _errorMessage = 'Gagal bergabung ke kelas.';
      return null;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<ClassroomDetailModel?> resetJoinCode(String classroomId) async {
    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _apiClient.post(
        ApiEndpoints.classroomResetCode(classroomId),
      );
      if (res.data is Map) {
        final updated = ClassroomDetailModel.fromJson(
          Map<String, dynamic>.from(res.data as Map),
        );
        _activeDetail = updated;
        _classrooms = _classrooms
            .map((c) => c.id == updated.id ? updated : c)
            .toList();
        return updated;
      }
      return null;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      return null;
    } catch (_) {
      _errorMessage = 'Gagal mereset kode kelas.';
      return null;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<bool> deleteClassroom(String classroomId) async {
    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await _apiClient.delete(ApiEndpoints.classroomDetail(classroomId));
      _classrooms = _classrooms.where((c) => c.id != classroomId).toList();
      if (_activeDetail?.id == classroomId) {
        _activeDetail = null;
      }
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      return false;
    } catch (_) {
      _errorMessage = 'Gagal menghapus kelas.';
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<bool> leaveClassroom(String classroomId) async {
    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await _apiClient.delete(ApiEndpoints.classroomLeave(classroomId));
      _classrooms = _classrooms.where((c) => c.id != classroomId).toList();
      if (_activeDetail?.id == classroomId) {
        _activeDetail = null;
      }
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      return false;
    } catch (_) {
      _errorMessage = 'Gagal keluar dari kelas.';
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<bool> removeMember(String classroomId, String memberUserId) async {
    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await _apiClient.delete(
        ApiEndpoints.classroomRemoveMember(classroomId, memberUserId),
      );
      if (_activeDetail != null && _activeDetail!.id == classroomId) {
        final remaining = _activeDetail!.members
            .where((m) => m.userId != memberUserId)
            .toList();
        _activeDetail = ClassroomDetailModel(
          id: _activeDetail!.id,
          name: _activeDetail!.name,
          description: _activeDetail!.description,
          courseCode: _activeDetail!.courseCode,
          joinCode: _activeDetail!.joinCode,
          teacherId: _activeDetail!.teacherId,
          teacherName: _activeDetail!.teacherName,
          memberCount: remaining.length,
          materialCount: _activeDetail!.materialCount,
          datasetCount: _activeDetail!.datasetCount,
          createdAt: _activeDetail!.createdAt,
          members: remaining,
        );
        _classrooms = _classrooms
            .map((c) => c.id == classroomId ? _activeDetail! : c)
            .toList();
      }
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      return false;
    } catch (_) {
      _errorMessage = 'Gagal mengeluarkan anggota.';
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  void resetState() {
    _classrooms = [];
    _activeDetail = null;
    _classMaterials = [];
    _classDatasets = [];
    _isLoading = false;
    _isSubmitting = false;
    _errorMessage = null;
    notifyListeners();
  }
}
