import 'package:flutter/widgets.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'backend.dart';
import 'demo.dart';
import 'i18n.dart';
import 'models.dart';

/// Language, session and project. Screens read it with `AppState.of(context)`.
class AppState extends ChangeNotifier {
  AppState({RemoteBackend? remote, this._storage = const FlutterSecureStorage()}) : remote = remote ?? RemoteBackend();

  static const _tokenKey = 'session_token', _langKey = 'language';

  final RemoteBackend remote;
  final FlutterSecureStorage _storage;

  String lang = 'es';
  Strings get t => Strings.of(lang);

  /// False until we know whether there is a saved session.
  bool ready = false;
  Session? session;
  Project? project;

  /// Null while all is well; otherwise why the project could not be loaded.
  String? loadError;
  bool loading = false;
  DemoBackend? _demo;
  bool get isDemo => _demo != null;
  Backend get backend => _demo ?? remote;

  static AppState of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;

  Future<void> start() async {
    lang = await _read(_langKey) ?? Strings.deviceLanguage();
    remote.token = await _read(_tokenKey);
    if (remote.token != null) {
      try {
        session = await remote.me();
      } on ApiError catch (e) {
        if (e.code == 'signed_out') {
          await _forget();
        } else {
          loadError = e.code;
        }
      }
    }
    ready = true;
    notifyListeners();
    if (session != null) await reload();
  }

  Future<String?> _read(String key) async {
    try {
      return await _storage.read(key: key);
    } on Exception {
      return null; // unreadable storage (restored phone): start clean
    }
  }

  /// The start failed for lack of signal while a session was saved.
  bool get needsRetry => ready && session == null && remote.token != null;

  Future<void> retryStart() async {
    ready = false;
    loadError = null;
    notifyListeners();
    await start();
  }

  Future<void> setLang(String value) async {
    lang = value;
    notifyListeners();
    if (isDemo) await reload(); // the sample project changes language too
    await _storage.write(key: _langKey, value: value);
  }

  Future<void> signIn(String email, String code) async {
    final (who, token) = await remote.verifyCode(email, code);
    remote.token = token;
    await _storage.write(key: _tokenKey, value: token);
    session = who;
    notifyListeners();
    await reload();
  }

  Future<void> startDemo() async {
    _demo = DemoBackend(() => lang);
    session = DemoBackend.session;
    notifyListeners();
    await reload();
  }

  Future<void> reload() async {
    if (session == null || session!.isAdmin) return;
    loading = true;
    loadError = null;
    notifyListeners();
    try {
      project = await backend.project();
    } on ApiError catch (e) {
      if (e.code == 'signed_out') await _forget();
      loadError = e.code;
    }
    loading = false;
    notifyListeners();
  }

  Future<void> signOut() async {
    try {
      await backend.signOut();
    } on ApiError {
      // No signal: the phone still forgets the session.
    }
    await _forget();
    notifyListeners();
  }

  Future<void> deleteAccount() async {
    await backend.deleteAccount();
    await _forget();
    notifyListeners();
  }

  Future<void> _forget() async {
    session = null;
    project = null;
    loadError = null;
    if (isDemo) {
      _demo = null;
      return;
    }
    remote.token = null;
    await _storage.delete(key: _tokenKey);
  }
}

class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child}) : super(notifier: state);
}
