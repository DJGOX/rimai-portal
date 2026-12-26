import 'package:material_ui/material_ui.dart';

import '../domain.dart';
import '../models.dart';
import 'shell.dart';
import 'widgets.dart';

class HomeTab extends StatelessWidget {
  const HomeTab({super.key, required this.project, required this.onGo});
  final Project project;
  final void Function(ClientTab) onGo;

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    final t = app.t;
    final p = project, pending = p.pendingApprovals.length, next = p.nextPayment, stage = p.currentStage;
    return PageBody(onRefresh: app.reload, children: [
      Text(p.businessName, style: const TextStyle(color: mute)),
      PageTitle('${t('portal.hello')}, ${p.firstName}'),
      Panel(
        child: Row(children: [
          ProgressRing(value: p.progress, label: '${p.progress}%'),
          const SizedBox(width: 18),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(p.title, style: const TextStyle(fontSize: 16, height: 1.35, fontWeight: FontWeight.w600)),
              if (stage != null) ...[
                const SizedBox(height: 10),
                Text(t('portal.currentStage'), style: small),
                const SizedBox(height: 4),
                Tag(t('stages.${stage.key}'), tone: Tone.teal),
              ],
              if (p.dueDate != null) ...[
                const SizedBox(height: 10),
                Text('${t('portal.due')}: ${t.date(p.dueDate)}', style: small),
              ],
            ]),
          ),
        ]),
      ),
      if (p.siteUrl.isNotEmpty)
        Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: OutlinedButton(onPressed: () => openUrl(Uri.parse(p.siteUrl)), child: Text(t('portal.viewSite'))),
        ),
      Panel(
        highlight: pending > 0 ? const Color(0xFFF0C98A) : null,
        onTap: pending > 0 ? () => onGo(ClientTab.approvals) : null,
        child: pending > 0
            ? Row(children: [
                Text('$pending', style: h1),
                const SizedBox(width: 16),
                Expanded(child: Text(t('portal.pendingApprovalsHint'))),
                const AppIcon('arrow', color: tealDeep),
              ])
            : Row(children: [
                const AppIcon('checkCircle', color: teal),
                const SizedBox(width: 12),
                Expanded(child: Text(t('portal.nothingPending'))),
              ]),
      ),
      Panel(
        onTap: () => onGo(ClientTab.payments),
        child: Row(children: [
          Expanded(
            child: next == null
                ? Text(t('portal.allPaid'))
                : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(t('portal.nextPayment'), style: small),
                    Text(t.money(next.amountCents), style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w600)),
                    if (next.dueDate != null) Text('${t('payments.dueOn')} ${t.date(next.dueDate)}', style: small),
                  ]),
          ),
          const AppIcon('arrow', color: tealDeep),
        ]),
      ),
      Panel(
        dark: true,
        onTap: () => onGo(ClientTab.files),
        child: Row(children: [
          const AppIcon('upload', size: 28, color: mint),
          const SizedBox(width: 16),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t('portal.sendPhotos'), style: const TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 2),
              Text(t('portal.sendPhotosHint'), style: small.copyWith(color: Colors.white70)),
            ]),
          ),
        ]),
      ),
      Panel(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(t('portal.timeline'), style: h2),
          const SizedBox(height: 16),
          for (final (i, s) in p.stages.indexed) _StageRow(stage: s, number: i + 1, last: i == p.stages.length - 1),
        ]),
      ),
      Text(t('portal.help'), textAlign: TextAlign.center),
      const SizedBox(height: 12),
      WhatsAppButton(
        label: t('common.whatsappShort'),
        onPressed: () => openWhatsApp(t('portal.waMessage', {'name': p.firstName, 'business': p.businessName})),
      ),
    ]);
  }
}

class _StageRow extends StatelessWidget {
  const _StageRow({required this.stage, required this.number, required this.last});
  final Stage stage;
  final int number;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final t = AppState.of(context).t;
    final done = stage.status == StageStatus.done, current = stage.status == StageStatus.inProgress;
    return IntrinsicHeight(
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Column(children: [
          Container(
            width: 32,
            height: 32,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: done ? tealDeep : (current ? Colors.white : paper),
              border: current ? Border.all(color: teal, width: 2) : null,
            ),
            child: done
                ? const AppIcon('check', size: 16, color: Colors.white)
                : Text('$number', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: current ? tealDeep : mute)),
          ),
          if (!last) Expanded(child: Container(width: 2, margin: const EdgeInsets.symmetric(vertical: 4), color: done ? teal : line)),
        ]),
        const SizedBox(width: 14),
        Expanded(
          child: Padding(
            padding: EdgeInsets.only(top: 4, bottom: last ? 0 : 20),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t('stages.${stage.key}'), style: TextStyle(fontWeight: FontWeight.w500, color: done || current ? night : mute)),
              Text([t('stageStatus.${stage.status.key}'), if (done && stage.doneAt != null) t.date(stage.doneAt)].join(' · '), style: small),
              if (stage.note.isNotEmpty)
                Container(
                  margin: const EdgeInsets.only(top: 8),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(color: paper, borderRadius: BorderRadius.circular(12)),
                  child: Text(stage.note, style: const TextStyle(fontSize: 14)),
                ),
            ]),
          ),
        ),
      ]),
    );
  }
}
