import 'package:flutter/material.dart';
import '../core/constants/api_endpoints.dart';
import '../core/network/api_client.dart';
import '../core/network/api_exception.dart';
import '../data/models/learning_material_model.dart';

class LearningProvider extends ChangeNotifier {
  final ApiClient _apiClient = ApiClient();
  List<LearningMaterialModel> _materials = [];
  Map<String, ModuleProgressModel> _progressMap = {};
  bool _isLoading = false;
  String? _errorMessage;

  List<LearningMaterialModel> get materials => _materials;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  int get totalCount => _materials.length;

  int get completedCount => _materials
      .where((m) => _progressMap[m.id]?.status == 'completed')
      .length;

  String statusFor(String moduleId) =>
      _progressMap[moduleId]?.status ?? 'not_started';

  Future<void> fetchLearningData() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final results = await Future.wait([
        _apiClient.get(ApiEndpoints.materials),
        _apiClient.get(ApiEndpoints.learningProgress),
      ]);

      final matData = results[0].data;
      if (matData is Map && matData['items'] is List) {
        _materials = (matData['items'] as List)
            .map((item) => LearningMaterialModel.fromJson(
                  Map<String, dynamic>.from(item as Map),
                ))
            .toList();
      } else {
        _materials = [];
      }

      final progData = results[1].data;
      final newMap = <String, ModuleProgressModel>{};
      if (progData is Map && progData['items'] is List) {
        for (final item in progData['items'] as List) {
          final parsed = ModuleProgressModel.fromJson(
            Map<String, dynamic>.from(item as Map),
          );
          if (parsed.moduleId.isNotEmpty) {
            newMap[parsed.moduleId] = parsed;
          }
        }
      }
      _progressMap = newMap;
    } on ApiException catch (e) {
      _errorMessage = e.message;
    } catch (_) {
      _errorMessage = 'Gagal memuat materi belajar. Periksa koneksi server Anda.';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> markModuleStatus(String moduleId, String status) async {
    try {
      final res = await _apiClient.client.put(
        ApiEndpoints.learningModuleProgress(moduleId),
        data: {'status': status},
      );
      if (res.data is Map) {
        final updated = ModuleProgressModel.fromJson(
          Map<String, dynamic>.from(res.data as Map),
        );
        _progressMap[moduleId] = updated;
        notifyListeners();
      }
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      notifyListeners();
      return false;
    } catch (_) {
      return false;
    }
  }

  void resetState() {
    _materials = [];
    _progressMap = {};
    _isLoading = false;
    _errorMessage = null;
    notifyListeners();
  }
}
