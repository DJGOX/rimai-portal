import 'package:url_launcher/url_launcher.dart';

const siteUrl = 'https://rimailabs-web.vercel.app';
const portalUrl = 'https://rimai-portal.vercel.app';
const _whatsappNumber = '16176508046';

Future<void> openWhatsApp(String text) => openUrl(Uri.https('wa.me', '/$_whatsappNumber', {'text': text}));

Future<void> openUrl(Uri uri) async => launchUrl(uri, mode: LaunchMode.externalApplication);

/// The free check-up: same questions and weights as src/lib/domain.ts (they add up to 100).
const diagnosisItems = {
  'google_profile': 16,
  'maps_visible': 12,
  'website': 16,
  'mobile': 10,
  'reviews': 12,
  'whatsapp': 12,
  'social': 8,
  'catalog': 8,
  'email': 6,
};

int diagnosisScore(Map<String, bool> answers) =>
    diagnosisItems.entries.fold(0, (sum, item) => sum + (answers[item.key] == true ? item.value : 0));
