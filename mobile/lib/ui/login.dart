import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../backend.dart';
import '../domain.dart';
import 'widgets.dart';

/// Sign-in with a 6-digit code sent by email, like in the portal.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _email = TextEditingController(), _code = TextEditingController();
  bool _codeSent = false, _busy = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    _code.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy) return;
    final email = _email.text.trim();
    final app = AppState.of(context);
    if (!RegExp(r'^\S+@\S+\.\S+$').hasMatch(email) || (_codeSent && _code.text.length != 6)) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      if (_codeSent) {
        await app.signIn(email, _code.text);
        if (mounted) Navigator.popUntil(context, (r) => r.isFirst);
        return;
      }
      await app.remote.sendCode(email);
      if (mounted) setState(() => _codeSent = true);
    } on ApiError catch (e) {
      if (mounted) setState(() => _error = errorText(app.t, e.code));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = AppState.of(context).t;
    return Scaffold(
      appBar: TopBar(onLogo: () => Navigator.pop(context)),
      body: PageBody(children: [
        const SizedBox(height: 10),
        PageTitle(t('login.title'), lead: t('login.lead')),
        if (!_codeSent)
          Labeled(
            label: t('login.email'),
            child: TextField(
              controller: _email,
              autofocus: true,
              autocorrect: false,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              textInputAction: TextInputAction.send,
              decoration: InputDecoration(hintText: t('login.emailPlaceholder')),
              onSubmitted: (_) => _submit(),
            ),
          )
        else ...[
          Text('${t('login.codeSent')} ${_email.text.trim()}'),
          const SizedBox(height: 16),
          Labeled(
            label: t('login.code'),
            child: TextField(
              controller: _code,
              autofocus: true,
              keyboardType: TextInputType.number,
              autofillHints: const [AutofillHints.oneTimeCode],
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 26, letterSpacing: 10, fontWeight: FontWeight.w600),
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
              onChanged: (v) {
                if (v.length == 6) _submit();
              },
            ),
          ),
        ],
        if (_error != null)
          Container(
            margin: const EdgeInsets.only(bottom: 14),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: roseSoft, borderRadius: BorderRadius.circular(14)),
            child: Text(_error!, style: const TextStyle(color: rose)),
          ),
        FilledButton(
          onPressed: _busy ? null : _submit,
          child: Text(_codeSent ? t(_busy ? 'login.verifying' : 'login.verify') : t(_busy ? 'login.sending' : 'login.sendCode')),
        ),
        if (_codeSent)
          TextButton(
            onPressed: () => setState(() {
              _codeSent = false;
              _code.clear();
              _error = null;
            }),
            child: Text(t('login.otherEmail')),
          ),
        const SizedBox(height: 28),
        Text(t('login.noAccount'), style: small),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            style: TextButton.styleFrom(padding: EdgeInsets.zero),
            onPressed: () => openWhatsApp(_email.text.trim()),
            child: Text(t('common.whatsapp')),
          ),
        ),
      ]),
    );
  }
}
