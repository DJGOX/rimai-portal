import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../domain.dart';
import '../models.dart';
import 'diagnosis.dart';
import 'login.dart';
import 'widgets.dart';

/// Start screen for anyone: free check-up, sign-in, services and work. No prices here.
class WelcomeScreen extends StatefulWidget {
  const WelcomeScreen({super.key});

  @override
  State<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends State<WelcomeScreen> {
  static final _site = rootBundle.loadString('assets/site.json').then((s) => jsonDecode(s) as Json);
  final _scroll = ScrollController();

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _open(Widget screen) => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => screen));

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    final t = app.t;
    return Scaffold(
      appBar: TopBar(
        onLogo: () => _scroll.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut),
      ),
      floatingActionButton: FloatingActionButton(
        backgroundColor: whatsAppGreen,
        foregroundColor: night,
        shape: const CircleBorder(),
        tooltip: t('common.whatsapp'),
        onPressed: () => openWhatsApp('Rimai Labs'),
        child: const AppIcon('whatsApp', size: 28, color: night),
      ),
      body: PrimaryScrollController(
        controller: _scroll,
        child: FutureBuilder(
          future: _site,
          builder: (context, snapshot) {
            final services = (snapshot.data?['services'] as List? ?? []).cast<Json>();
            final work = (snapshot.data?['work'] as List? ?? []).cast<Json>();
            return PageBody(bottom: 110, children: [
              const SizedBox(height: 14),
              Semantics(header: true, child: Text(t('app.welcome'), style: h1.copyWith(fontSize: 36))),
              const SizedBox(height: 12),
              Text(t('app.welcomeLead'), style: const TextStyle(fontSize: 16, color: mute)),
              const SizedBox(height: 24),
              FilledButton(onPressed: () => _open(const DiagnosisScreen()), child: Text(t('diagnosis.eyebrow'))),
              const SizedBox(height: 10),
              OutlinedButton(onPressed: () => _open(const LoginScreen()), child: Text(t('app.clientEntry'))),
              Center(child: TextButton(onPressed: app.startDemo, child: Text(t('app.demo')))),
              const SizedBox(height: 26),
              Text(t('app.services'), style: h2),
              const SizedBox(height: 12),
              for (final s in services)
                Panel(
                  padding: const EdgeInsets.fromLTRB(12, 10, 18, 10),
                  onTap: () => openUrl(Uri.parse('$siteUrl/${(s['path'] as Json)[app.lang]}')),
                  child: Row(children: [
                    Image.asset('assets/services/${s['key']}.webp', width: 76, height: 76, fit: BoxFit.contain, excludeFromSemantics: true),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text((s['name'] as Json)[app.lang] as String, style: const TextStyle(fontWeight: FontWeight.w600)),
                        Text((s['short'] as Json)[app.lang] as String, style: small),
                      ]),
                    ),
                  ]),
                ),
              const SizedBox(height: 18),
              Text(t('app.work'), style: h2),
              const SizedBox(height: 12),
              for (final w in work)
                Panel(
                  padding: EdgeInsets.zero,
                  onTap: () => openUrl(Uri.parse(w['url'] as String)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    AspectRatio(
                      aspectRatio: 16 / 9,
                      child: Image.asset('assets/work/${w['image']}', fit: BoxFit.cover, alignment: Alignment.topCenter, excludeFromSemantics: true),
                    ),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(18, 14, 18, 16),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(w['name'] as String, style: const TextStyle(fontWeight: FontWeight.w600)),
                        Text((w['type'] as Json)[app.lang] as String, style: small),
                      ]),
                    ),
                  ]),
                ),
              Center(
                child: TextButton(
                  onPressed: () => openUrl(Uri.parse(app.lang == 'es' ? siteUrl : '$siteUrl/${app.lang}')),
                  child: Text(t('app.seeAll')),
                ),
              ),
            ]);
          },
        ),
      ),
    );
  }
}
