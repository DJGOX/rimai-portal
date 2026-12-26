import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:intl/intl.dart';

const languages = ['es', 'en', 'pt'];
const _locales = {'es': 'es_US', 'en': 'en_US', 'pt': 'pt_BR'};

/// Texts of one language. They come from the portal's dictionaries: edit src/lib/i18n
/// and run `npm run i18n:export`, never the JSON files.
class Strings {
  Strings._(this.lang, this._dict);
  final String lang;
  final Map<String, dynamic> _dict;

  static final _all = <String, Strings>{};

  static Future<void> loadAll() async {
    await initializeDateFormatting();
    for (final lang in languages) {
      final raw = await rootBundle.loadString('assets/i18n/$lang.json');
      _all[lang] = Strings._(lang, jsonDecode(raw) as Map<String, dynamic>);
    }
  }

  static Strings of(String lang) => _all[lang] ?? _all['en']!;

  /// The phone's first language that we support; English for everything else.
  static String deviceLanguage() => WidgetsBinding.instance.platformDispatcher.locales
      .map((l) => l.languageCode)
      .firstWhere(languages.contains, orElse: () => 'en');

  /// Text at a path such as 'login.title', with {name} style values filled in.
  String call(String path, [Map<String, Object> values = const {}]) {
    dynamic node = _dict;
    for (final key in path.split('.')) {
      node = node is Map ? node[key] : null;
    }
    assert(node is String, 'Missing text: $lang $path');
    if (node is! String) return path;
    return values.entries.fold(node, (s, e) => s.replaceAll('{${e.key}}', '${e.value}'));
  }

  String date(DateTime? d) => d == null ? '—' : DateFormat.yMMMd(_locales[lang]).format(d.toLocal());

  String money(int cents) => NumberFormat.currency(
        locale: _locales[lang],
        symbol: r'$',
        decimalDigits: cents % 100 == 0 ? 0 : 2,
        customPattern: '¤#,##0.00',
      ).format(cents / 100);
}
