import 'dart:typed_data';

import 'backend.dart';
import 'models.dart';

/// Fictional project kept in memory, so anyone can try the app without an account.
/// The amounts are made up on purpose: package prices are never public.
class DemoBackend implements Backend {
  DemoBackend(this._lang);
  final String Function() _lang;

  /// The sample texts in English and Portuguese. What the visitor types stays as typed.
  static const _translations = <String, (String, String)>{
    'Página de inicio, versión 2': ('Home page, version 2', 'Página inicial, versão 2'),
    'Cambiamos la foto principal y el botón de WhatsApp quedó arriba, como pediste.': (
      'We changed the main photo and moved the WhatsApp button to the top, as you asked.',
      'Trocamos a foto principal e o botão do WhatsApp ficou no topo, como você pediu.',
    ),
    'Paleta de colores y logo': ('Color palette and logo', 'Paleta de cores e logo'),
    'Dorado y café con letra redonda.': ('Gold and brown with rounded lettering.', 'Dourado e marrom com letra arredondada.'),
    '¡Me encanta!': ('I love it!', 'Adorei!'),
    'Pan francés (6)': ('French rolls (6)', 'Pão francês (6)'),
    'Recién horneado cada mañana': ('Freshly baked every morning', 'Assado na hora toda manhã'),
    'Panes': ('Breads', 'Pães'),
    'Torta tres leches': ('Tres leches cake', 'Bolo três leites'),
    'Porción individual': ('Single slice', 'Porção individual'),
    'Postres': ('Desserts', 'Sobremesas'),
    'Empanada de pollo': ('Chicken empanada', 'Empanada de frango'),
    'Salados': ('Savory', 'Salgados'),
    'Web + Google Maps + catálogo': ('Website + Google Maps + catalog', 'Site + Google Maps + catálogo'),
    'Panadería Sol de Oro': ('Golden Sun Bakery', 'Padaria Sol de Ouro'),
    'Página de inicio y menú listos. Falta la sección de pedidos.': (
      'Home page and menu are ready. The orders section is next.',
      'Página inicial e cardápio prontos. Falta a seção de pedidos.',
    ),
  };

  String _t(String text) => switch ((_lang(), _translations[text])) {
        ('en', (final en, _)) => en,
        ('pt', (_, final pt)) => pt,
        _ => text,
      };

  static final _now = DateTime.now();
  static DateTime _day(int offset) => _now.add(Duration(days: offset));

  static const session = Session(email: 'ana@example.com', name: 'Ana Ejemplo', isAdmin: false, clientId: 'demo');

  /// Photos picked in the demo, by file id: they never leave the phone.
  static final photos = <String, Uint8List>{};

  final _approvals = [
    Approval(
      id: 'a1',
      title: 'Página de inicio, versión 2',
      description: 'Cambiamos la foto principal y el botón de WhatsApp quedó arriba, como pediste.',
      status: ApprovalStatus.pending,
      createdAt: _day(-1),
    ),
    Approval(
      id: 'a2',
      title: 'Paleta de colores y logo',
      description: 'Dorado y café con letra redonda.',
      status: ApprovalStatus.approved,
      feedback: '¡Me encanta!',
      createdAt: _day(-10),
      respondedAt: _day(-9),
    ),
  ];
  final _files = <ProjectFile>[];
  final _catalog = [
    CatalogItem(id: 'i1', name: 'Pan francés (6)', description: 'Recién horneado cada mañana', category: 'Panes', priceCents: 450, updatedAt: _day(-3)),
    CatalogItem(id: 'i2', name: 'Torta tres leches', description: 'Porción individual', category: 'Postres', priceCents: 525, updatedAt: _day(-3)),
    CatalogItem(id: 'i3', name: 'Empanada de pollo', category: 'Salados', priceCents: 375, available: false, updatedAt: _day(-5)),
  ];

  @override
  Future<Project?> project() async => Project(
        id: 'demo',
        title: _t('Web + Google Maps + catálogo'),
        businessName: _t('Panadería Sol de Oro'),
        contactName: 'Ana Ejemplo',
        packageId: 'plus',
        monthlyCents: 3000,
        siteUrl: '',
        dueDate: _day(12),
        stages: [
          for (final (i, key) in ['kickoff', 'content', 'design', 'build', 'review', 'launch', 'support'].indexed)
            Stage(
              key: key,
              status: i < 3 ? StageStatus.done : (i == 3 ? StageStatus.inProgress : StageStatus.pending),
              note: i == 3 ? _t('Página de inicio y menú listos. Falta la sección de pedidos.') : '',
              doneAt: i < 3 ? _day(-(3 - i) * 4) : null,
            ),
        ],
        approvals: [
          for (final a in _approvals)
            Approval(
              id: a.id,
              title: _t(a.title),
              description: _t(a.description),
              status: a.status,
              feedback: _t(a.feedback),
              createdAt: a.createdAt,
              respondedAt: a.respondedAt,
            ),
        ],
        files: List.of(_files),
        payments: [
          Payment(label: '1/3', amountCents: 25000, paid: true, dueDate: _day(-20), paidAt: _day(-20)),
          Payment(label: '2/3', amountCents: 25000, paid: false, dueDate: _day(5)),
          Payment(label: '3/3', amountCents: 25000, paid: false, dueDate: _day(20)),
        ],
        catalog: [
          for (final c in _catalog)
            CatalogItem(
              id: c.id,
              name: _t(c.name),
              description: _t(c.description),
              category: _t(c.category),
              priceCents: c.priceCents,
              available: c.available,
              updatedAt: c.updatedAt,
            ),
        ],
      );

  @override
  Future<void> respondApproval(String id, {required bool approve, required String feedback}) async {
    final i = _approvals.indexWhere((a) => a.id == id);
    final a = _approvals[i];
    _approvals[i] = Approval(
      id: a.id,
      title: a.title,
      description: a.description,
      status: approve ? ApprovalStatus.approved : ApprovalStatus.changes,
      feedback: feedback,
      createdAt: a.createdAt,
      respondedAt: DateTime.now(),
    );
  }

  @override
  Future<void> uploadFile(String projectId,
      {required String name, required Uint8List bytes, required FileKind kind, required String note}) async {
    final id = 'f${DateTime.now().microsecondsSinceEpoch}';
    photos[id] = bytes;
    _files.insert(0, ProjectFile(id: id, name: name, kind: kind, url: '', note: note, fromClient: true, createdAt: DateTime.now()));
  }

  @override
  Future<void> deleteFile(String id) async {
    photos.remove(id);
    _files.removeWhere((f) => f.id == id);
  }

  @override
  Future<Uri> fileUrl(ProjectFile file) async => throw const ApiError('demo');

  @override
  Future<void> saveCatalogItem(CatalogItem item) async {
    final i = _catalog.indexWhere((c) => c.id == item.id);
    i < 0 ? _catalog.add(item) : _catalog[i] = item;
  }

  @override
  Future<void> deleteCatalogItem(String id) async => _catalog.removeWhere((c) => c.id == id);

  @override
  Future<void> signOut() async => photos.clear();

  @override
  Future<void> deleteAccount() async => photos.clear();
}
