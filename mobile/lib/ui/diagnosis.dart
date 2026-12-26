import 'package:material_ui/material_ui.dart';

import '../backend.dart';
import '../domain.dart';
import 'widgets.dart';

/// Free check-up: 9 questions, a score, what is missing and a form that reaches Rimai Labs.
class DiagnosisScreen extends StatefulWidget {
  const DiagnosisScreen({super.key});

  @override
  State<DiagnosisScreen> createState() => _DiagnosisScreenState();
}

class _DiagnosisScreenState extends State<DiagnosisScreen> {
  static final _keys = diagnosisItems.keys.toList();
  final _answers = <String, String>{};
  final _fields = {for (final f in ['business', 'name', 'phone', 'email', 'city', 'industry']) f: TextEditingController()};
  int _index = 0;
  bool _busy = false, _sent = false;
  String? _error;

  bool get _finished => _index >= _keys.length;
  Map<String, bool> get _yes => {for (final k in _keys) k: _answers[k] == 'yes'};

  @override
  void dispose() {
    for (final c in _fields.values) {
      c.dispose();
    }
    super.dispose();
  }

  String _value(String field) => _fields[field]!.text.trim();

  Future<void> _send() async {
    final app = AppState.of(context);
    final digits = _value('phone').replaceAll(RegExp(r'\D'), '');
    if (_value('business').isEmpty || _value('name').isEmpty || digits.length < 7) {
      setState(() => _error = app.t('diagnosis.required'));
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await app.remote.sendLead(Lead(
        businessName: _value('business'),
        contactName: _value('name'),
        phone: _value('phone'),
        email: _value('email'),
        city: _value('city'),
        industry: _value('industry'),
        answers: _yes,
        lang: app.lang,
      ));
      if (mounted) setState(() => _sent = true);
    } on ApiError catch (e) {
      if (mounted) setState(() => _error = errorText(app.t, e.code));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: TopBar(onLogo: () => Navigator.pop(context)),
        body: PageBody(
          key: ValueKey(_sent ? 'sent' : _index),
          children: _sent ? _thanks() : (_finished ? _result() : _question()),
        ),
      );

  List<Widget> _question() {
    final t = AppState.of(context).t;
    final key = _keys[_index];
    return [
      Row(children: [
        TextButton(
          style: TextButton.styleFrom(foregroundColor: mute, padding: EdgeInsets.zero),
          onPressed: () => _index == 0 ? Navigator.pop(context) : setState(() => _index--),
          child: Text(t('common.back')),
        ),
        const Spacer(),
        Text('${_index + 1} ${t('diagnosis.of')} ${_keys.length}', style: small),
      ]),
      ClipRRect(
        borderRadius: BorderRadius.circular(9),
        child: LinearProgressIndicator(value: _index / _keys.length, minHeight: 6, color: teal, backgroundColor: line),
      ),
      const SizedBox(height: 36),
      Semantics(header: true, child: Text(t('diagnosis.questions.$key'), style: h1)),
      const SizedBox(height: 32),
      for (final (value, label) in [('yes', 'yes'), ('no', 'no'), ('unsure', 'notSure')])
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: OutlinedButton(
            style: OutlinedButton.styleFrom(
              minimumSize: const Size.fromHeight(62),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
              backgroundColor: _answers[key] == value ? const Color(0xFFDCFBF6) : null,
              textStyle: const TextStyle(fontFamily: 'Poppins', fontSize: 17, fontWeight: FontWeight.w500),
            ),
            onPressed: () => setState(() {
              _answers[key] = value;
              _index++;
            }),
            child: Text(t('diagnosis.$label')),
          ),
        ),
    ];
  }

  List<Widget> _result() {
    final t = AppState.of(context).t;
    final score = diagnosisScore(_yes);
    final missing = _keys.where((k) => !_yes[k]!), have = _keys.where((k) => _yes[k]!);
    Widget field(String name, {bool optional = false, TextInputType? type, String? hint}) => Labeled(
          label: t('diagnosis.$name'),
          optional: optional,
          color: Colors.white,
          child: TextField(
            controller: _fields[name],
            keyboardType: type,
            autofillHints: hint == null ? null : [hint],
            textInputAction: TextInputAction.next,
            style: const TextStyle(color: night),
          ),
        );
    return [
      Panel(
        child: Row(children: [
          ProgressRing(value: score, label: '$score'),
          const SizedBox(width: 20),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t('diagnosis.resultTitle'), style: small),
              Text(t('diagnosis.levels.${score < 40 ? 'low' : score < 75 ? 'mid' : 'high'}'), style: h2),
            ]),
          ),
        ]),
      ),
      if (missing.isNotEmpty)
        Panel(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(t('diagnosis.missingTitle'), style: h2),
            for (final k in missing) ...[
              const SizedBox(height: 14),
              Text(t('diagnosis.short.$k'), style: const TextStyle(fontWeight: FontWeight.w600)),
              Text(t('diagnosis.fixes.$k'), style: const TextStyle(color: mute)),
            ],
          ]),
        ),
      if (have.isNotEmpty)
        Panel(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(t('diagnosis.okTitle'), style: h2),
            const SizedBox(height: 12),
            Wrap(spacing: 8, runSpacing: 8, children: [for (final k in have) Tag(t('diagnosis.short.$k'), tone: Tone.teal)]),
          ]),
        ),
      Panel(
        dark: true,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(t('diagnosis.formTitle'), style: h2),
          const SizedBox(height: 4),
          Text(t('diagnosis.formLead'), style: const TextStyle(color: Colors.white70)),
          const SizedBox(height: 20),
          field('business'),
          field('name', hint: AutofillHints.name),
          field('phone', type: TextInputType.phone, hint: AutofillHints.telephoneNumber),
          field('email', optional: true, type: TextInputType.emailAddress, hint: AutofillHints.email),
          field('city', optional: true),
          field('industry', optional: true),
          if (_error != null) Padding(padding: const EdgeInsets.only(bottom: 14), child: Text(_error!, style: const TextStyle(color: Color(0xFFFFB3C0)))),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: mint, foregroundColor: night, disabledBackgroundColor: Colors.white24),
            onPressed: _busy ? null : _send,
            child: Text(t(_busy ? 'diagnosis.submitting' : 'diagnosis.submit')),
          ),
          const SizedBox(height: 14),
          Text(t('diagnosis.privacy'), style: const TextStyle(fontSize: 12, color: Colors.white60)),
        ]),
      ),
    ];
  }

  List<Widget> _thanks() {
    final t = AppState.of(context).t;
    return [
      const SizedBox(height: 60),
      const Center(child: AppIcon('checkCircle', size: 72, color: teal)),
      const SizedBox(height: 24),
      Text(t('diagnosis.thanks'), style: h1, textAlign: TextAlign.center),
      const SizedBox(height: 10),
      Text(t('diagnosis.thanksLead'), style: const TextStyle(color: mute), textAlign: TextAlign.center),
      const SizedBox(height: 28),
      WhatsAppButton(
        label: t('common.whatsapp'),
        onPressed: () => openWhatsApp(t('diagnosis.waMessage', {'business': _value('business'), 'score': diagnosisScore(_yes)})),
      ),
    ];
  }
}
