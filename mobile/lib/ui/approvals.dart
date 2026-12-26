import 'package:material_ui/material_ui.dart';

import '../domain.dart';
import '../models.dart';
import 'widgets.dart';

class ApprovalsTab extends StatelessWidget {
  const ApprovalsTab({super.key, required this.project});
  final Project project;

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    final t = app.t;
    final answered = project.approvals.where((a) => a.status != ApprovalStatus.pending);
    return PageBody(onRefresh: app.reload, children: [
      PageTitle(t('approvals.title'), lead: t('approvals.lead')),
      if (project.approvals.isEmpty) Text(t('common.none'), style: const TextStyle(color: mute)),
      for (final a in project.pendingApprovals) _ApprovalCard(key: ValueKey(a.id), approval: a),
      if (answered.isNotEmpty) ...[
        const SizedBox(height: 10),
        Text(t('approvals.history'), style: h2),
        const SizedBox(height: 12),
        for (final a in answered) _ApprovalCard(key: ValueKey(a.id), approval: a),
      ],
    ]);
  }
}

class _ApprovalCard extends StatefulWidget {
  const _ApprovalCard({super.key, required this.approval});
  final Approval approval;

  @override
  State<_ApprovalCard> createState() => _ApprovalCardState();
}

class _ApprovalCardState extends State<_ApprovalCard> {
  final _feedback = TextEditingController();
  bool _busy = false, _missing = false;

  @override
  void dispose() {
    _feedback.dispose();
    super.dispose();
  }

  Future<void> _respond(bool approve) async {
    final feedback = _feedback.text.trim();
    if (!approve && feedback.isEmpty) {
      setState(() => _missing = true);
      return;
    }
    setState(() => _busy = true);
    await perform(
      context,
      (b) => b.respondApproval(widget.approval.id, approve: approve, feedback: feedback),
      done: AppState.of(context).t('approvals.thanks'),
    );
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final t = AppState.of(context).t;
    final a = widget.approval, pending = a.status == ApprovalStatus.pending;
    return Panel(
      highlight: pending ? const Color(0xFF8FEBDC) : null,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Align(
          alignment: Alignment.centerLeft,
          child: switch (a.status) {
            ApprovalStatus.pending => Tag(t('approvals.pending'), tone: Tone.night),
            ApprovalStatus.approved => Tag(t('approvals.approved'), tone: Tone.teal),
            ApprovalStatus.changes => Tag(t('approvals.changes'), tone: Tone.amber),
          },
        ),
        const SizedBox(height: 10),
        Text(a.title, style: h2),
        if (a.description.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text(a.description, style: const TextStyle(color: mute))),
        if (a.link.isNotEmpty)
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              style: TextButton.styleFrom(padding: EdgeInsets.zero),
              onPressed: () => openUrl(Uri.parse(a.link)),
              icon: const AppIcon('external', size: 18, color: tealDeep),
              label: Text(t('approvals.preview')),
            ),
          ),
        const SizedBox(height: 8),
        Text(
          [
            '${t('approvals.sentOn')} ${t.date(a.createdAt)}',
            if (a.respondedAt != null) '${t('approvals.answeredOn')} ${t.date(a.respondedAt)}',
          ].join(' · '),
          style: small,
        ),
        if (a.feedback.isNotEmpty)
          Container(
            margin: const EdgeInsets.only(top: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: paper, borderRadius: BorderRadius.circular(12)),
            child: Text(a.feedback),
          ),
        if (pending) ...[
          const Divider(height: 34, color: line),
          Labeled(
            label: t('approvals.feedback'),
            child: TextField(
              controller: _feedback,
              minLines: 2,
              maxLines: 5,
              textCapitalization: TextCapitalization.sentences,
              decoration: InputDecoration(
                hintText: t('approvals.feedbackPlaceholder'),
                hintMaxLines: 3,
                errorText: _missing ? t('approvals.feedbackRequired') : null,
              ),
              onChanged: (_) {
                if (_missing) setState(() => _missing = false);
              },
            ),
          ),
          FilledButton(onPressed: _busy ? null : () => _respond(true), child: Text(t('approvals.approve'))),
          const SizedBox(height: 10),
          OutlinedButton(onPressed: _busy ? null : () => _respond(false), child: Text(t('approvals.requestChanges'))),
        ],
      ]),
    );
  }
}
