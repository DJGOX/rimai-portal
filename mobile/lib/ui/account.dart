import 'package:material_ui/material_ui.dart';

import '../backend.dart';
import 'widgets.dart';

/// Language, sign-out and account deletion.
class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  bool _busy = false;

  Future<void> _delete() async {
    final app = AppState.of(context);
    final navigator = Navigator.of(context), messenger = ScaffoldMessenger.of(context);
    final yes = await confirm(context, title: app.t('account.deleteTitle'), body: app.t('account.deleteAsk'), action: app.t('account.deleteConfirm'));
    if (!yes || !mounted) return;
    setState(() => _busy = true);
    var message = app.t('account.deleted');
    try {
      await app.deleteAccount();
      navigator.popUntil((r) => r.isFirst);
    } on ApiError catch (e) {
      message = errorText(app.t, e.code);
      if (mounted) setState(() => _busy = false);
    }
    messenger.showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    final t = app.t;
    void home() => Navigator.popUntil(context, (r) => r.isFirst);
    return Scaffold(
      backgroundColor: paper,
      appBar: TopBar(onLogo: home, actions: [
        IconButton(tooltip: t('common.close'), onPressed: home, icon: const Icon(Icons.close, color: night)),
      ]),
      body: PageBody(children: [
        PageTitle(t('account.title')),
        Panel(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(app.session?.name ?? '', style: h2),
            Text(app.session?.email ?? '', style: const TextStyle(color: mute)),
          ]),
        ),
        const SizedBox(height: 14),
        const LanguagePanel(),
        const SizedBox(height: 8),
        OutlinedButton(
          onPressed: _busy
              ? null
              : () {
                  home();
                  app.signOut();
                },
          child: Text(t('common.signOut')),
        ),
        const SizedBox(height: 36),
        Text(t('account.deleteTitle'), style: h2),
        const SizedBox(height: 6),
        Text(t('account.deleteWhat'), style: small),
        const SizedBox(height: 6),
        Text(t('account.deleteKeep'), style: small),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            style: TextButton.styleFrom(foregroundColor: rose, padding: EdgeInsets.zero),
            onPressed: _busy ? null : _delete,
            child: Text(t(_busy ? 'account.deleting' : 'account.delete')),
          ),
        ),
      ]),
    );
  }
}
