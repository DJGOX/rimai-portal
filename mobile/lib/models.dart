/// Same shapes as src/lib/types.ts in the portal.
typedef Json = Map<String, dynamic>;

/// Plain dates ("2027-01-15") are read at noon so no time zone moves them to another day.
DateTime? _date(dynamic v) => v == null ? null : DateTime.parse((v as String).length == 10 ? '${v}T12:00:00' : v);

class Session {
  const Session({required this.email, required this.name, required this.isAdmin, required this.clientId});
  factory Session.fromJson(Json j) => Session(
        email: j['email'] as String,
        name: j['name'] as String,
        isAdmin: j['role'] == 'admin',
        clientId: j['clientId'] as String?,
      );
  final String email;
  final String name;
  final bool isAdmin;
  final String? clientId;
}

enum StageStatus {
  pending('pending'),
  inProgress('in_progress'),
  done('done');

  const StageStatus(this.key);
  final String key;
}

class Stage {
  const Stage({required this.key, required this.status, this.note = '', this.doneAt});
  factory Stage.fromJson(Json j) => Stage(
        key: j['key'] as String,
        status: StageStatus.values.firstWhere((s) => s.key == j['status']),
        note: j['note'] as String,
        doneAt: _date(j['doneAt']),
      );
  final String key;
  final StageStatus status;
  final String note;
  final DateTime? doneAt;
}

enum ApprovalStatus { pending, approved, changes }

class Approval {
  const Approval({
    required this.id,
    required this.title,
    required this.status,
    required this.createdAt,
    this.description = '',
    this.link = '',
    this.feedback = '',
    this.respondedAt,
  });
  factory Approval.fromJson(Json j) => Approval(
        id: j['id'] as String,
        title: j['title'] as String,
        description: j['description'] as String,
        link: j['link'] as String,
        status: ApprovalStatus.values.byName(j['status'] as String),
        feedback: j['feedback'] as String,
        createdAt: _date(j['createdAt'])!,
        respondedAt: _date(j['respondedAt']),
      );
  final String id, title, description, link, feedback;
  final ApprovalStatus status;
  final DateTime createdAt;
  final DateTime? respondedAt;
}

enum FileKind { photo, logo, document, other }

class ProjectFile {
  const ProjectFile({
    required this.id,
    required this.name,
    required this.kind,
    required this.url,
    required this.fromClient,
    required this.createdAt,
    this.note = '',
  });
  factory ProjectFile.fromJson(Json j) => ProjectFile(
        id: j['id'] as String,
        name: j['name'] as String,
        kind: FileKind.values.byName(j['kind'] as String),
        url: j['url'] as String,
        note: j['note'] as String,
        fromClient: j['uploadedBy'] == 'client',
        createdAt: _date(j['createdAt'])!,
      );
  final String id, name, url, note;
  final FileKind kind;
  final bool fromClient;
  final DateTime createdAt;

  bool get isImage => RegExp(r'\.(jpe?g|png|webp|gif|heic)$', caseSensitive: false).hasMatch(name);
}

class Payment {
  const Payment({required this.label, required this.amountCents, required this.paid, this.dueDate, this.paidAt});
  factory Payment.fromJson(Json j) => Payment(
        label: j['label'] as String,
        amountCents: j['amountCents'] as int,
        paid: j['status'] == 'paid',
        dueDate: _date(j['dueDate']),
        paidAt: _date(j['paidAt']),
      );
  final String label;
  final int amountCents;
  final bool paid;
  final DateTime? dueDate, paidAt;
}

class CatalogItem {
  const CatalogItem({
    required this.id,
    required this.name,
    this.description = '',
    this.category = '',
    this.priceCents,
    this.available = true,
    required this.updatedAt,
  });
  factory CatalogItem.fromJson(Json j) => CatalogItem(
        id: j['id'] as String,
        name: j['name'] as String,
        description: j['description'] as String,
        category: j['category'] as String,
        priceCents: j['priceCents'] as int?,
        available: j['available'] as bool,
        updatedAt: _date(j['updatedAt'])!,
      );
  final String id, name, description, category;
  final int? priceCents;
  final bool available;
  final DateTime updatedAt;

  CatalogItem withAvailable(bool value) => CatalogItem(
        id: id,
        name: name,
        description: description,
        category: category,
        priceCents: priceCents,
        available: value,
        updatedAt: updatedAt,
      );

  Json toJson() => {
        'name': name,
        'description': description,
        'category': category,
        'priceCents': priceCents,
        'available': available,
      };
}

/// Everything the client sees about their project.
class Project {
  const Project({
    required this.id,
    required this.title,
    required this.businessName,
    required this.contactName,
    required this.packageId,
    required this.monthlyCents,
    required this.siteUrl,
    required this.dueDate,
    required this.stages,
    required this.approvals,
    required this.files,
    required this.payments,
    required this.catalog,
  });

  /// Null when the client has no project yet.
  static Project? fromJson(Json j) {
    final bundle = j['bundle'] as Json?;
    if (bundle == null) return null;
    final client = bundle['client'] as Json, project = bundle['project'] as Json;
    List<T> list<T>(dynamic v, T Function(Json) f) => (v as List).map((e) => f(e as Json)).toList();
    return Project(
      id: project['id'] as String,
      title: project['title'] as String,
      siteUrl: project['siteUrl'] as String,
      dueDate: _date(project['dueDate']),
      businessName: client['businessName'] as String,
      contactName: client['contactName'] as String,
      packageId: client['packageId'] as String,
      monthlyCents: j['monthlyCents'] as int,
      stages: list(bundle['stages'], Stage.fromJson),
      approvals: list(bundle['approvals'], Approval.fromJson),
      files: list(bundle['files'], ProjectFile.fromJson),
      payments: list(bundle['payments'], Payment.fromJson),
      catalog: list(j['catalog'], CatalogItem.fromJson),
    );
  }

  final String id, title, businessName, contactName, packageId, siteUrl;
  final int monthlyCents;
  final DateTime? dueDate;
  final List<Stage> stages;
  final List<Approval> approvals;
  final List<ProjectFile> files;
  final List<Payment> payments;
  final List<CatalogItem> catalog;

  String get firstName => contactName.split(' ').first;
  List<Approval> get pendingApprovals => approvals.where((a) => a.status == ApprovalStatus.pending).toList();
  Payment? get nextPayment => payments.where((p) => !p.paid).firstOrNull;
  int get totalCents => payments.fold(0, (s, p) => s + p.amountCents);
  int get paidCents => payments.where((p) => p.paid).fold(0, (s, p) => s + p.amountCents);

  Stage? get currentStage =>
      stages.where((s) => s.status == StageStatus.inProgress).firstOrNull ??
      stages.where((s) => s.status == StageStatus.pending).firstOrNull;

  /// 0 to 100: finished stages, plus half of the one in progress (same sum as the portal).
  int get progress {
    if (stages.isEmpty) return 0;
    final done = stages.where((s) => s.status == StageStatus.done).length;
    final half = stages.any((s) => s.status == StageStatus.inProgress) ? 0.5 : 0;
    return ((done + half) / stages.length * 100).round();
  }
}
