import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import '../core/constants/api_endpoints.dart';
import '../core/network/api_client.dart';
import '../core/network/api_exception.dart';
import '../core/storage/token_storage.dart';
import '../data/models/user_model.dart';

class AuthProvider extends ChangeNotifier {
  final ApiClient _apiClient = ApiClient();
  UserModel? _user;
  bool _isLoading = false;
  String? _errorMessage;

  UserModel? get user => _user;
  bool get isAuthenticated => _user != null;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }

  AuthProvider() {
    ApiClient.onUnauthorized = () {
      if (_user != null) {
        logout();
      }
    };
    initSession();
  }

  Future<void> initSession() async {
    _isLoading = true;
    notifyListeners();

    try {
      final customUrl = await TokenStorage.getCustomBaseUrl();
      if (customUrl != null && customUrl.isNotEmpty) {
        ApiEndpoints.baseUrl = customUrl;
      }

      final sessionData = await TokenStorage.getUserData();
      final token = sessionData['token'];
      if (token != null && token.isNotEmpty) {
        _user = UserModel(
          id: sessionData['id'] ?? '',
          name: sessionData['name'] ?? '',
          email: sessionData['email'] ?? '',
          role: sessionData['role'] ?? 'mahasiswa',
          accessToken: token,
        );
      }
    } catch (_) {
      // Ignored on startup
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> login(String email, String password) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final response = await _apiClient.post(
        ApiEndpoints.login,
        data: {'email': email.trim(), 'password': password},
      );

      final data = response.data as Map<String, dynamic>;
      final user = UserModel.fromJson(data);

      if (user.accessToken != null) {
        await TokenStorage.saveSession(
          token: user.accessToken!,
          userId: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        );
      }

      _user = user;
      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } on DioException catch (e) {
      _errorMessage = ApiClient.transformDioError(e).message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (_) {
      _errorMessage = 'Terjadi kendala saat memproses login. Silakan periksa koneksi internet Anda dan coba lagi.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> register({
    required String name,
    required String email,
    required String password,
    String role = 'mahasiswa',
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final response = await _apiClient.post(
        ApiEndpoints.register,
        data: {
          'name': name.trim(),
          'email': email.trim(),
          'password': password,
          'role': role,
        },
      );

      final data = response.data as Map<String, dynamic>;
      final user = UserModel.fromJson(data);

      if (user.accessToken != null) {
        await TokenStorage.saveSession(
          token: user.accessToken!,
          userId: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        );
      }

      _user = user;
      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } on DioException catch (e) {
      _errorMessage = ApiClient.transformDioError(e).message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (_) {
      _errorMessage = 'Terjadi kendala saat memproses registrasi. Silakan coba beberapa saat lagi.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> updateProfileName(String name) async {
    final cleanName = name.trim();
    if (cleanName.length < 2) {
      _errorMessage = 'Nama lengkap minimal 2 karakter.';
      notifyListeners();
      return false;
    }

    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final response = await _apiClient.patch(
        ApiEndpoints.profile,
        data: {'name': cleanName},
      );

      final data = response.data as Map<String, dynamic>;
      final parsedUser = UserModel.fromJson(data);
      final preservedToken = parsedUser.accessToken ?? _user?.accessToken;
      final updatedUser = UserModel(
        id: parsedUser.id.isNotEmpty ? parsedUser.id : (_user?.id ?? ''),
        name: parsedUser.name.isNotEmpty ? parsedUser.name : cleanName,
        email: parsedUser.email.isNotEmpty ? parsedUser.email : (_user?.email ?? ''),
        role: parsedUser.role.isNotEmpty ? parsedUser.role : (_user?.role ?? 'mahasiswa'),
        accessToken: preservedToken,
      );

      if (preservedToken != null && preservedToken.isNotEmpty) {
        await TokenStorage.saveSession(
          token: preservedToken,
          userId: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role,
        );
      }

      _user = updatedUser;
      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } on DioException catch (e) {
      _errorMessage = ApiClient.transformDioError(e).message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (_) {
      _errorMessage = 'Gagal memperbarui nama profil. Silakan coba lagi.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<String?> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final response = await _apiClient.post(
        ApiEndpoints.changePassword,
        data: {
          'currentPassword': currentPassword,
          'newPassword': newPassword,
        },
      );
      final data = response.data is Map ? Map<String, dynamic>.from(response.data as Map) : <String, dynamic>{};
      final message = data['message']?.toString() ?? 'Kata sandi berhasil diperbarui.';
      _isLoading = false;
      notifyListeners();
      return message;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _isLoading = false;
      notifyListeners();
      return null;
    } on DioException catch (e) {
      _errorMessage = ApiClient.transformDioError(e).message;
      _isLoading = false;
      notifyListeners();
      return null;
    } catch (_) {
      _errorMessage = 'Gagal mengganti password. Silakan coba lagi.';
      _isLoading = false;
      notifyListeners();
      return null;
    }
  }

  Future<void> logout() async {
    await TokenStorage.clearSession();
    _user = null;
    notifyListeners();
  }

  Future<void> setCustomBaseUrl(String url) async {
    var cleanUrl = url.trim().replaceAll(RegExp(r'/+$'), '');
    if (!cleanUrl.endsWith('/v1')) {
      cleanUrl = '$cleanUrl/v1';
    }
    final parsed = Uri.tryParse(cleanUrl);
    if (parsed == null ||
        !parsed.hasAuthority ||
        (parsed.scheme != 'http' && parsed.scheme != 'https')) {
      throw ArgumentError('URL server tidak valid. Gunakan format http:// atau https://');
    }
    if (ApiEndpoints.baseUrl != cleanUrl) {
      await TokenStorage.clearSession();
      _user = null;
    }
    ApiEndpoints.baseUrl = cleanUrl;
    await TokenStorage.saveCustomBaseUrl(cleanUrl);
    notifyListeners();
  }
}
