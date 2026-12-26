import 'package:material_ui/material_ui.dart';

import '../domain.dart';
import '../models.dart';
import 'account.dart';
import 'approvals.dart';
import 'catalog.dart';
import 'files.dart';
import 'home.dart';
import 'payments.dart';
import 'widgets.dart';

enum ClientTab {
  home('home'),
  approvals('checkCircle'),
  files('image'),
  payments('card'),
  catalog('tag');

  const ClientTab(this.icon);
  final String icon;
}

/// A signed-in client: five tabs at the bottom, account at the top.
class ClientShell extends StatefulWidget {
  const ClientShell({super.key});

  @override
  State<ClientShell> createState() => _ClientShellState();
}

class _ClientShellState extends State<ClientShell> {
  ClientTab _tab = ClientTab.home;
  void _go(ClientTab tab) => setState(() => _tab = tab);

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    final t = app.t;
    final project = app.project;
    return Scaffold(
      backgroundColor: paper,
      appBar: TopBar(
        onLogo: () => _go(ClientTab.home),
        actions: [
          IconButton(
            tooltip: t('account.title'),
            onPressed: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => const AccountScreen())),
            icon: const Icon(Icons.person_outline, color: night),
          ),
        ],
      ),
      body: Column(children: [
        if (app.isDemo)
          Container(
            color: night,
            padding: const EdgeInsets.fromLTRB(20, 4, 8, 4),
            child: Row(children: [
              Expanded(child: Text(t('app.demoNote'), style: const TextStyle(fontSize: 12.5, color: Colors.white))),
              TextButton(style: TextButton.styleFrom(foregroundColor: mint), onPressed: app.signOut, child: Text(t('app.exitDemo'))),
            ]),
          ),
        Expanded(child: _body(app, project)),
      ]),
      bottomNavigationBar: project == null
          ? null
          : NavigationBarTheme(
              data: NavigationBarThemeData(
                backgroundColor: Colors.white,
                surfaceTintColor: Colors.transparent,
                indicatorColor: const Color(0xFFDCFBF6),
                labelTextStyle: WidgetStateProperty.resolveWith((s) => TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 10.5,
                      fontWeight: FontWeight.w500,
                      color: s.contains(WidgetState.selected) ? tealDeep : mute,
                    )),
              ),
              child: NavigationBar(
                height: 68,
                selectedIndex: _tab.index,
                onDestinationSelected: (i) => _go(ClientTab.values[i]),
                destinations: [
                  for (final tab in ClientTab.values)
                    NavigationDestination(
                      label: t('nav.${tab.name}'),
                      icon: Badge(
                        isLabelVisible: tab == ClientTab.approvals && project.pendingApprovals.isNotEmpty,
                        label: Text('${project.pendingApprovals.length}'),
                        backgroundColor: rose,
                        child: AppIcon(tab.icon, size: 24, color: tab == _tab ? tealDeep : mute),
                      ),
                    ),
                ],
              ),
            ),
    );
  }

  Widget _body(AppState app, Project? project) {
    if (project == null) {
      if (app.loading) return const Center(child: CircularProgressIndicator(color: teal));
      if (app.loadError != null) return LoadProblem(code: app.loadError!, onRetry: app.reload);
      return PageBody(onRefresh: app.reload, children: [
        const SizedBox(height: 60),
        Text(app.t('portal.noProject'), textAlign: TextAlign.center),
        const SizedBox(height: 20),
        WhatsAppButton(label: app.t('common.whatsapp'), onPressed: () => openWhatsApp(app.session?.email ?? '')),
      ]);
    }
    return switch (_tab) {
      ClientTab.home => HomeTab(project: project, onGo: _go),
      ClientTab.approvals => ApprovalsTab(project: project),
      ClientTab.files => FilesTab(project: project),
      ClientTab.payments => PaymentsTab(project: project),
      ClientTab.catalog => CatalogTab(project: project),
    };
  }
}

/// Rimai Labs' own account: its panel is still on the web.
class AdminScreen extends StatelessWidget {
  const AdminScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    return Scaffold(
      appBar: TopBar(onLogo: () {}),
      body: PageBody(children: [
        const SizedBox(height: 30),
        PageTitle(app.t('app.adminTitle'), lead: app.t('app.adminLead')),
        FilledButton(onPressed: () => openUrl(Uri.parse('$portalUrl/admin')), child: Text(app.t('app.adminOpen'))),
        const SizedBox(height: 28),
        const LanguagePanel(),
        TextButton(onPressed: app.signOut, child: Text(app.t('common.signOut'))),
      ]),
    );
  }
}
