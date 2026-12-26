import 'dart:math';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../models.dart';
import 'widgets.dart';

/// Random UUID v4, the id format the server expects for a new product.
String newId() {
  final random = Random.secure();
  final b = List.generate(16, (_) => random.nextInt(256));
  b[6] = b[6] & 0x0f | 0x40;
  b[8] = b[8] & 0x3f | 0x80;
  final hex = b.map((x) => x.toRadixString(16).padLeft(2, '0')).join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

/// "4.50", "4,50" or "4" in cents; null when empty. Throws FormatException for anything else.
int? parsePrice(String text) {
  final clean = text.trim().replaceAll(',', '.');
  if (clean.isEmpty) return null;
  if (!RegExp(r'^\d{1,5}(\.\d{1,2})?$').hasMatch(clean)) throw const FormatException('price');
  return (double.parse(clean) * 100).round();
}

class CatalogTab extends StatelessWidget {
  const CatalogTab({super.key, required this.project});
  final Project project;

  void _edit(BuildContext context, CatalogItem? item) => Navigator.push(
        context,
        MaterialPageRoute<void>(fullscreenDialog: true, builder: (_) => _ItemScreen(item: item)),
      );

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    final t = app.t;
    final groups = <String, List<CatalogItem>>{};
    for (final i in project.catalog) {
      groups.putIfAbsent(i.category, () => []).add(i);
    }
    return PageBody(onRefresh: app.reload, children: [
      PageTitle(t('catalog.title'), lead: t('catalog.lead')),
      FilledButton.icon(
        onPressed: () => _edit(context, null),
        icon: const AppIcon('plus', size: 20, color: Colors.white),
        label: Text(t('catalog.add')),
      ),
      const SizedBox(height: 24),
      if (project.catalog.isEmpty) Text(t('catalog.empty'), textAlign: TextAlign.center, style: const TextStyle(color: mute)),
      for (final MapEntry(key: category, value: items) in groups.entries) ...[
        if (category.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(category, style: h2)),
        for (final i in items)
          Panel(
            padding: const EdgeInsets.fromLTRB(18, 14, 10, 14),
            onTap: () => _edit(context, i),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(i.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                  Text(i.priceCents == null ? t('catalog.noPrice') : t.money(i.priceCents!), style: const TextStyle(color: tealDeep, fontWeight: FontWeight.w500)),
                  if (i.description.isNotEmpty) Text(i.description, maxLines: 1, overflow: TextOverflow.ellipsis, style: small),
                ]),
              ),
              Column(children: [
                Semantics(
                  label: '${i.name}: ${t('catalog.available')}',
                  child: Switch(
                    value: i.available,
                    activeTrackColor: teal,
                    onChanged: (v) => perform(context, (b) => b.saveCatalogItem(i.withAvailable(v))),
                  ),
                ),
                Text(t(i.available ? 'catalog.available' : 'catalog.soldOut'), style: small.copyWith(fontSize: 11.5, color: i.available ? tealDeep : rose)),
              ]),
            ]),
          ),
        const SizedBox(height: 8),
      ],
    ]);
  }
}

class _ItemScreen extends StatefulWidget {
  const _ItemScreen({this.item});
  final CatalogItem? item;

  @override
  State<_ItemScreen> createState() => _ItemScreenState();
}

class _ItemScreenState extends State<_ItemScreen> {
  late final _id = widget.item?.id ?? newId();
  late final _name = TextEditingController(text: widget.item?.name);
  late final _category = TextEditingController(text: widget.item?.category);
  late final _description = TextEditingController(text: widget.item?.description);
  late final _price = TextEditingController(
    text: widget.item?.priceCents == null ? '' : (widget.item!.priceCents! / 100).toStringAsFixed(2),
  );
  late bool _available = widget.item?.available ?? true;
  bool _busy = false, _badPrice = false;

  @override
  void dispose() {
    for (final c in [_name, _category, _description, _price]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    final int? cents;
    try {
      cents = parsePrice(_price.text);
    } on FormatException {
      setState(() => _badPrice = true);
      return;
    }
    if (_name.text.trim().isEmpty) return;
    setState(() => _busy = true);
    final item = CatalogItem(
      id: _id,
      name: _name.text.trim(),
      category: _category.text.trim(),
      description: _description.text.trim(),
      priceCents: cents,
      available: _available,
      updatedAt: DateTime.now(),
    );
    final ok = await perform(context, (b) => b.saveCatalogItem(item), done: AppState.of(context).t('common.saved'));
    if (!mounted) return;
    ok ? Navigator.pop(context) : setState(() => _busy = false);
  }

  Future<void> _delete() async {
    final t = AppState.of(context).t;
    if (!await confirm(context, title: t('catalog.confirmDelete'), action: t('common.delete')) || !mounted) return;
    setState(() => _busy = true);
    final ok = await perform(context, (b) => b.deleteCatalogItem(_id));
    if (!mounted) return;
    ok ? Navigator.pop(context) : setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final t = AppState.of(context).t;
    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        title: Text(widget.item == null ? t('catalog.add') : t('common.edit'), style: h2),
      ),
      body: PageBody(children: [
        Labeled(
          label: t('catalog.name'),
          child: TextField(
            controller: _name,
            autofocus: widget.item == null,
            textCapitalization: TextCapitalization.sentences,
            inputFormatters: [LengthLimitingTextInputFormatter(120)],
            onChanged: (_) => setState(() {}),
          ),
        ),
        Labeled(
          label: t('catalog.price'),
          optional: true,
          child: TextField(
            controller: _price,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[\d.,]'))],
            decoration: InputDecoration(prefixText: r'$ ', hintText: '0.00', errorText: _badPrice ? t('catalog.price') : null),
            onChanged: (_) {
              if (_badPrice) setState(() => _badPrice = false);
            },
          ),
        ),
        Labeled(
          label: t('catalog.category'),
          optional: true,
          child: TextField(controller: _category, textCapitalization: TextCapitalization.sentences, inputFormatters: [LengthLimitingTextInputFormatter(60)]),
        ),
        Labeled(
          label: t('catalog.description'),
          optional: true,
          child: TextField(
            controller: _description,
            minLines: 2,
            maxLines: 4,
            textCapitalization: TextCapitalization.sentences,
            inputFormatters: [LengthLimitingTextInputFormatter(500)],
          ),
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          activeTrackColor: teal,
          title: Text(t('catalog.available')),
          value: _available,
          onChanged: (v) => setState(() => _available = v),
        ),
        const SizedBox(height: 12),
        FilledButton(onPressed: _busy || _name.text.trim().isEmpty ? null : _save, child: Text(t(_busy ? 'common.saving' : 'common.save'))),
        if (widget.item != null)
          TextButton(
            style: TextButton.styleFrom(foregroundColor: rose),
            onPressed: _busy ? null : _delete,
            child: Text(t('common.delete')),
          ),
      ]),
    );
  }
}
