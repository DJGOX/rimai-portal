import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import 'i18n.dart';
import 'ui/shell.dart';
import 'ui/welcome.dart';
import 'ui/widgets.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Strings.loadAll();
  final state = AppState();
  runApp(RimaiApp(state: state));
  await state.start();
}

class RimaiApp extends StatelessWidget {
  const RimaiApp({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) => AppScope(
        state: state,
        child: MaterialApp(
          title: 'Rimai Labs',
          debugShowCheckedModeBanner: false,
          theme: appTheme(),
          home: const AnnotatedRegion<SystemUiOverlayStyle>(value: SystemUiOverlayStyle.dark, child: _Root()),
        ),
      );
}

class _Root extends StatelessWidget {
  const _Root();

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    if (!app.ready) return const Scaffold(body: Center(child: Logo(height: 34)));
    if (app.needsRetry) return Scaffold(body: LoadProblem(code: app.loadError ?? 'offline', onRetry: app.retryStart));
    final session = app.session;
    if (session == null) return const WelcomeScreen();
    return session.isAdmin ? const AdminScreen() : const ClientShell();
  }
}
