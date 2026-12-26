import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;

import 'models.dart';

/// What went wrong, as the API names it: signed_out, bad_code, busy, offline...
class ApiError implements Exception {
  const ApiError(this.code);
  final String code;
  @override
  String toString() => 'ApiError($code)';
}

/// The free check-up form, ready to send.
class Lead {
  const Lead({
    required this.businessName,
    required this.contactName,
    required this.phone,
    required this.email,
    required this.city,
    required this.industry,
    required this.answers,
    required this.lang,
  });
  final String businessName, contactName, phone, email, city, industry, lang;
  final Map<String, bool> answers;
}

abstract class Backend {
  /// Null when the client has no project yet.
  Future<Project?> project();
  Future<void> respondApproval(String id, {required bool approve, required String feedback});
  Future<void> uploadFile(String projectId, {required String name, required Uint8List bytes, required FileKind kind, required String note});
  Future<void> deleteFile(String id);
  Future<Uri> fileUrl(ProjectFile file);
  Future<void> saveCatalogItem(CatalogItem item);
  Future<void> deleteCatalogItem(String id);
  Future<void> signOut();
  Future<void> deleteAccount();
}

/// The real server: the portal's API for the app (src/app/api/app/v1).
class RemoteBackend implements Backend {
  RemoteBackend({http.Client? client, this.token}) : _http = client ?? http.Client();

  static const _base = String.fromEnvironment('API_URL', defaultValue: 'https://rimai-portal.vercel.app/api/app/v1');
  static const _timeout = Duration(seconds: 20);

  final http.Client _http;
  String? token;

  Future<Json> _call(String method, String path, [Json? body]) async {
    final request = http.Request(method, Uri.parse('$_base/$path'));
    if (token != null) request.headers['Authorization'] = 'Bearer $token';
    if (body != null) {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode(body);
    }
    final http.Response response;
    try {
      response = await http.Response.fromStream(await _http.send(request).timeout(_timeout)).timeout(_timeout);
    } on Exception {
      throw const ApiError('offline');
    }
    Json json;
    try {
      json = jsonDecode(utf8.decode(response.bodyBytes)) as Json;
    } on Object {
      throw const ApiError('server_error');
    }
    if (response.statusCode >= 400) throw ApiError(json['error'] as String? ?? 'server_error');
    return json;
  }

  Future<void> sendCode(String email) => _call('POST', 'login/code', {'email': email});

  Future<(Session, String)> verifyCode(String email, String code) async {
    final json = await _call('POST', 'login/verify', {'email': email, 'code': code});
    return (Session.fromJson(json['session'] as Json), json['token'] as String);
  }

  Future<Session> me() async => Session.fromJson(await _call('GET', 'me'));

  Future<void> sendLead(Lead lead) => _call('POST', 'leads', {
        'businessName': lead.businessName,
        'contactName': lead.contactName,
        'phone': lead.phone,
        'email': lead.email,
        'city': lead.city,
        'industry': lead.industry,
        'answers': lead.answers,
        'score': 0, // the server computes it from the answers
        'lang': lead.lang,
      });

  @override
  Future<Project?> project() async => Project.fromJson(await _call('GET', 'project'));

  @override
  Future<void> respondApproval(String id, {required bool approve, required String feedback}) =>
      _call('POST', 'approvals/$id', {'status': approve ? 'approved' : 'changes', 'feedback': feedback});

  @override
  Future<void> uploadFile(String projectId,
      {required String name, required Uint8List bytes, required FileKind kind, required String note}) async {
    final target = await _call('POST', 'files/upload-url', {'projectId': projectId, 'name': name, 'size': bytes.length});
    final http.Response stored;
    try {
      // Straight to storage, without our session token.
      stored = await _http.put(Uri.parse(target['url'] as String), body: bytes).timeout(const Duration(minutes: 3));
    } on Exception {
      throw const ApiError('offline');
    }
    if (stored.statusCode >= 400) throw const ApiError('upload_failed');
    await _call('POST', 'files', {
      'projectId': projectId,
      'url': (jsonDecode(stored.body) as Json)['url'],
      'name': name,
      'size': bytes.length,
      'kind': kind.name,
      'note': note,
    });
  }

  @override
  Future<void> deleteFile(String id) => _call('DELETE', 'files/$id');

  @override
  Future<Uri> fileUrl(ProjectFile file) async => Uri.parse((await _call('GET', 'files/${file.id}'))['url'] as String);

  @override
  Future<void> saveCatalogItem(CatalogItem item) => _call('PUT', 'catalog/${item.id}', item.toJson());

  @override
  Future<void> deleteCatalogItem(String id) => _call('DELETE', 'catalog/$id');

  @override
  Future<void> signOut() => _call('POST', 'logout');

  @override
  Future<void> deleteAccount() => _call('DELETE', 'me', {'confirm': true});
}
