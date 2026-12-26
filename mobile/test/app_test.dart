import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:rimai_labs/app_state.dart';
import 'package:rimai_labs/backend.dart';
import 'package:rimai_labs/domain.dart';
import 'package:rimai_labs/i18n.dart';
import 'package:rimai_labs/main.dart';
import 'package:rimai_labs/ui/catalog.dart';

Future<AppState> open(WidgetTester tester, {Future<http.Response> Function(http.Request)? server, String lang = 'es', Size size = const Size(390, 844)}) async {
  tester.view
    ..physicalSize = size
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  final state = AppState(remote: RemoteBackend(client: MockClient(server ?? (_) async => http.Response('{}', 500))));
  await tester.pumpWidget(RimaiApp(state: state));
  await state.start();
  await state.setLang(lang);
  await tester.pumpAndSettle();
  return state;
}

/// Long pages build as they scroll, so what is far below does not exist yet.
Future<void> scrollTo(WidgetTester tester, Finder target) async {
  for (var i = 0; i < 30 && target.evaluate().isEmpty; i++) {
    await tester.drag(find.byType(ListView).first, const Offset(0, -300));
    await tester.pumpAndSettle();
  }
}

Future<void> tapText(WidgetTester tester, String text) async {
  await scrollTo(tester, find.text(text));
  final target = find.text(text).last;
  await tester.ensureVisible(target);
  await tester.pumpAndSettle();
  await tester.tap(target);
  await tester.pumpAndSettle();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await Strings.loadAll();
    // The real font: the test one is much wider and reports false overflows.
    final poppins = FontLoader('Poppins');
    for (final weight in ['Regular', 'Medium', 'SemiBold', 'Bold']) {
      poppins.addFont(rootBundle.load('assets/fonts/Poppins-$weight.ttf'));
    }
    await poppins.load();
  });
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('prices accept a comma or a point and refuse anything else', () {
    expect(parsePrice('4,50'), 450);
    expect(parsePrice('19.99'), 1999);
    expect(parsePrice(' '), isNull);
    expect(() => parsePrice('1.234,50'), throwsFormatException);
  });

  test('the check-up adds up to 100', () {
    expect(diagnosisScore({for (final k in diagnosisItems.keys) k: true}), 100);
  });

  test('the three languages have the same texts', () {
    for (final key in ['app.demo', 'account.deleteKeep', 'diagnosis.questions.email']) {
      expect({for (final l in languages) Strings.of(l)(key)}, hasLength(3));
    }
  });

  for (final lang in languages) {
    for (final (size, scale) in const [(Size(320, 640), 1.0), (Size(390, 844), 1.0), (Size(390, 844), 1.5), (Size(1024, 1366), 1.0)]) {
      testWidgets('demo tabs fit in $lang at ${size.width.toInt()} with text x$scale', (tester) async {
        tester.platformDispatcher.textScaleFactorTestValue = scale;
        addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
        final app = await open(tester, lang: lang, size: size);
        await tapText(tester, app.t('app.demo'));
        for (final tab in ['approvals', 'files', 'payments', 'catalog', 'home']) {
          await tapText(tester, app.t('nav.$tab'));
          expect(tester.takeException(), isNull);
        }
      });
    }
  }

  testWidgets('asking for changes needs a comment; then it moves to the history', (tester) async {
    final app = await open(tester);
    await tapText(tester, app.t('app.demo'));
    await tapText(tester, app.t('nav.approvals'));
    await tapText(tester, app.t('approvals.requestChanges'));
    expect(find.text(app.t('approvals.feedbackRequired')), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'La foto más grande');
    await tapText(tester, app.t('approvals.requestChanges'));
    expect(app.project!.pendingApprovals, isEmpty);
    expect(find.text('La foto más grande'), findsOneWidget);
  });

  testWidgets('the demo follows the language: no Spanish left in English or Portuguese', (tester) async {
    final app = await open(tester);
    await app.startDemo();
    String texts() {
      final p = app.project!;
      return [
        p.title, p.businessName,
        for (final s in p.stages) s.note,
        for (final a in p.approvals) ...[a.title, a.description, a.feedback],
        for (final c in p.catalog) ...[c.name, c.description, c.category],
      ].where((s) => s.isNotEmpty).join('|');
    }

    final es = texts().split('|');
    for (final lang in ['en', 'pt']) {
      await app.setLang(lang);
      final now = texts().split('|');
      expect([for (final (i, s) in now.indexed) if (s == es[i]) s], isEmpty);
    }
    await tester.pumpAndSettle();
  });

  testWidgets('the language is changed in the account, for the whole app', (tester) async {
    final app = await open(tester);
    await tapText(tester, app.t('app.demo'));
    await tester.tap(find.byTooltip(app.t('account.title')));
    await tester.pumpAndSettle();
    await tapText(tester, 'English');
    expect(find.text('My account'), findsOneWidget);
    await tester.tap(find.bySemanticsLabel('Rimai Labs').last);
    await tester.pumpAndSettle();
    expect(find.text('Hi, Ana'), findsOneWidget);
  });

  testWidgets('the logo goes back to the first tab', (tester) async {
    final app = await open(tester);
    await tapText(tester, app.t('app.demo'));
    await tapText(tester, app.t('nav.payments'));
    await tester.tap(find.bySemanticsLabel('Rimai Labs').first);
    await tester.pumpAndSettle();
    expect(find.text('Hola, Ana'), findsOneWidget);
  });

  testWidgets('sign-in: a wrong code is explained and the token stays out of the way', (tester) async {
    final app = await open(tester, server: (r) async {
      if (r.url.path.endsWith('login/code')) return http.Response('{"ok":true}', 200);
      return http.Response('{"error":"bad_code"}', 401);
    });
    await tapText(tester, app.t('app.clientEntry'));
    await tester.enterText(find.byType(TextField), 'ana@example.com');
    await tapText(tester, app.t('login.sendCode'));
    await tester.enterText(find.byType(TextField), '123456');
    await tester.pumpAndSettle();
    expect(find.text(app.t('login.invalid')), findsOneWidget);
    expect(app.session, isNull);
    expect(app.remote.token, isNull);
  });

  testWidgets('no signal at start keeps the session and offers to retry', (tester) async {
    FlutterSecureStorage.setMockInitialValues({'session_token': 'saved'});
    var online = false;
    final app = await open(tester, server: (r) async {
      if (!online) throw http.ClientException('offline');
      if (r.url.path.endsWith('/me')) return http.Response(jsonEncode({'email': 'a@b.c', 'name': 'A', 'role': 'client', 'clientId': '1'}), 200);
      return http.Response('{"bundle":null,"catalog":[],"monthlyCents":0}', 200);
    });
    expect(find.text(app.t('app.offline')), findsOneWidget);
    online = true;
    await tapText(tester, app.t('app.retry'));
    expect(find.text(app.t('portal.noProject')), findsOneWidget);
  });

  testWidgets('an expired session returns to the start and forgets the token', (tester) async {
    FlutterSecureStorage.setMockInitialValues({'session_token': 'old'});
    final app = await open(tester, server: (_) async => http.Response('{"error":"signed_out"}', 401));
    expect(find.text(app.t('app.welcome')), findsOneWidget);
    expect(await const FlutterSecureStorage().read(key: 'session_token'), isNull);
  });

  testWidgets('the check-up sends the answers', (tester) async {
    Map<String, dynamic>? lead;
    final app = await open(tester, server: (r) async {
      lead = jsonDecode(r.body) as Map<String, dynamic>;
      return http.Response('{"ok":true}', 200);
    });
    await tapText(tester, app.t('diagnosis.eyebrow'));
    for (var i = 0; i < diagnosisItems.length; i++) {
      await tapText(tester, app.t(i == 0 ? 'diagnosis.yes' : 'diagnosis.no'));
    }
    expect(find.text('16'), findsOneWidget);
    await scrollTo(tester, find.text(app.t('diagnosis.submit')));
    final fields = find.byType(TextField, skipOffstage: false);
    for (final (i, text) in ['Panadería', 'Ana', '617 555 0101'].indexed) {
      await tester.ensureVisible(fields.at(i));
      await tester.enterText(fields.at(i), text);
    }
    await tapText(tester, app.t('diagnosis.submit'));
    expect(lead!['answers']['google_profile'], isTrue);
    expect(lead!['answers']['website'], isFalse);
    expect(find.text(app.t('diagnosis.thanks')), findsOneWidget);
  });
}
