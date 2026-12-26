import 'package:material_ui/material_ui.dart';

import '../domain.dart';
import '../models.dart';
import 'widgets.dart';

class PaymentsTab extends StatelessWidget {
  const PaymentsTab({super.key, required this.project});
  final Project project;

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    final t = app.t;
    final total = project.totalCents, paid = project.paidCents;
    return PageBody(onRefresh: app.reload, children: [
      PageTitle(t('payments.title'), lead: t('payments.lead')),
      Panel(
        dark: true,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(t('payments.total'), style: const TextStyle(fontSize: 13, color: Colors.white70)),
          Text(t.money(total), style: const TextStyle(fontSize: 34, height: 1.3, fontWeight: FontWeight.w600)),
          const SizedBox(height: 14),
          ClipRRect(
            borderRadius: BorderRadius.circular(9),
            child: LinearProgressIndicator(value: total == 0 ? 0 : paid / total, minHeight: 9, color: mint, backgroundColor: Colors.white12),
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: Wrap(alignment: WrapAlignment.spaceBetween, spacing: 12, children: [
              Text('${t('payments.paid')} ${t.money(paid)}', style: const TextStyle(fontSize: 14)),
              Text('${t('payments.remaining')} ${t.money(total - paid)}', style: const TextStyle(fontSize: 14)),
            ]),
          ),
        ]),
      ),
      for (final p in project.payments) _PaymentCard(payment: p, businessName: project.businessName),
      Text(t('payments.payHint'), style: small),
      const SizedBox(height: 18),
      if (project.monthlyCents > 0)
        Panel(
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('${t('payments.monthly')} · ${t('packages.${project.packageId}')}', style: const TextStyle(fontWeight: FontWeight.w600)),
                Text(t('payments.monthlyHint'), style: small),
              ]),
            ),
            const SizedBox(width: 12),
            Text('${t.money(project.monthlyCents)}${t('payments.perMonth')}', style: const TextStyle(fontWeight: FontWeight.w600)),
          ]),
        ),
    ]);
  }
}

class _PaymentCard extends StatelessWidget {
  const _PaymentCard({required this.payment, required this.businessName});
  final Payment payment;
  final String businessName;

  @override
  Widget build(BuildContext context) {
    final t = AppState.of(context).t;
    final p = payment;
    // "2/3" is an installment; anything else is the name of a separate charge.
    final title = RegExp(r'^\d+/\d+$').hasMatch(p.label) ? '${t('payments.installment')} ${p.label}' : p.label;
    final when = p.paid
        ? '${t('payments.paidOn')} ${t.date(p.paidAt)}'
        : p.dueDate != null
            ? '${t('payments.dueOn')} ${t.date(p.dueDate)}'
            : t('payments.statusPending');
    return Panel(
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(title, style: const TextStyle(fontWeight: FontWeight.w600)),
              Text(when, style: small),
            ]),
          ),
          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text(t.money(p.amountCents), style: h2),
            const SizedBox(height: 4),
            Tag(t(p.paid ? 'payments.statusPaid' : 'payments.statusPending'), tone: p.paid ? Tone.teal : Tone.amber),
          ]),
        ]),
        if (!p.paid) ...[
          const SizedBox(height: 16),
          WhatsAppButton(
            label: t('payments.payNow'),
            onPressed: () => openWhatsApp(t('payments.waMessage', {'label': p.label, 'business': businessName, 'amount': t.money(p.amountCents)})),
          ),
        ],
      ]),
    );
  }
}
