import 'dart:math' as math;

import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../backend.dart';
import '../i18n.dart';
import '../icons.dart';
import '../theme.dart';

export '../app_state.dart';
export '../icons.dart';
export '../theme.dart';

/// The logo. With [onTap] it is the way back to the start of the current area.
class Logo extends StatelessWidget {
  const Logo({super.key, this.height = 26, this.onTap});
  final double height;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final image = SvgPicture.asset('assets/brand/logo-light.svg', height: height, semanticsLabel: 'Rimai Labs');
    if (onTap == null) return image;
    return Semantics(
      button: true,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Padding(padding: const EdgeInsets.symmetric(vertical: 11), child: image),
      ),
    );
  }
}

/// The language setting. Until someone changes it, the app follows the phone's language.
class LanguagePanel extends StatelessWidget {
  const LanguagePanel({super.key});
  static const _names = {'es': 'Español', 'en': 'English', 'pt': 'Português'};

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(app.t('common.language'), style: h2),
      const SizedBox(height: 10),
      Panel(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Column(children: [
          for (final l in languages)
            ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 20),
              title: Text(_names[l]!),
              selected: l == app.lang,
              selectedColor: tealDeep,
              trailing: l == app.lang ? const Icon(Icons.check, color: tealDeep) : null,
              onTap: () => app.setLang(l),
            ),
        ]),
      ),
    ]);
  }
}

/// Top bar with the logo on the left and the page's actions on the right.
class TopBar extends StatelessWidget implements PreferredSizeWidget {
  const TopBar({super.key, required this.onLogo, this.actions = const []});
  final VoidCallback onLogo;
  final List<Widget> actions;

  @override
  Size get preferredSize => const Size.fromHeight(58);

  @override
  Widget build(BuildContext context) => AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        automaticallyImplyLeading: false,
        titleSpacing: 20,
        toolbarHeight: 58,
        title: Align(alignment: Alignment.centerLeft, child: Logo(onTap: onLogo)),
        actions: [...actions, const SizedBox(width: 8)],
      );
}

/// Scrolling page body: comfortable margins on a phone, centered column on a tablet.
class PageBody extends StatelessWidget {
  const PageBody({super.key, required this.children, this.onRefresh, this.bottom = 40});
  final List<Widget> children;
  final Future<void> Function()? onRefresh;
  final double bottom;

  @override
  Widget build(BuildContext context) {
    final side = math.max(20.0, (MediaQuery.sizeOf(context).width - 640) / 2);
    final list = ListView(
      padding: EdgeInsets.fromLTRB(side, 14, side, bottom),
      physics: const AlwaysScrollableScrollPhysics(),
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      children: children,
    );
    return onRefresh == null ? list : RefreshIndicator(onRefresh: onRefresh!, color: teal, child: list);
  }
}

class PageTitle extends StatelessWidget {
  const PageTitle(this.title, {super.key, this.lead});
  final String title;
  final String? lead;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 22),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Semantics(header: true, child: Text(title, style: h1)),
          if (lead != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(lead!, style: const TextStyle(color: mute))),
        ]),
      );
}

class Panel extends StatelessWidget {
  const Panel({super.key, required this.child, this.dark = false, this.onTap, this.highlight, this.padding = const EdgeInsets.all(20)});
  final Widget child;
  final bool dark;
  final VoidCallback? onTap;
  final Color? highlight;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    final content = Padding(padding: padding, child: child);
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Material(
        color: dark ? night : Colors.white,
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: dark ? BorderSide.none : BorderSide(color: highlight ?? line, width: highlight == null ? 1 : 2),
        ),
        child: DefaultTextStyle.merge(
          style: TextStyle(color: dark ? Colors.white : night),
          child: onTap == null ? content : InkWell(onTap: onTap, child: content),
        ),
      ),
    );
  }
}

enum Tone { mute, teal, amber, rose, night }

class Tag extends StatelessWidget {
  const Tag(this.text, {super.key, this.tone = Tone.mute});
  final String text;
  final Tone tone;

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = switch (tone) {
      Tone.mute => (paper, mute),
      Tone.teal => (const Color(0xFFDCFBF6), tealDeep),
      Tone.amber => (amberSoft, const Color(0xFF8F5500)),
      Tone.rose => (roseSoft, rose),
      Tone.night => (night, Colors.white),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(99)),
      child: Text(text, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: fg)),
    );
  }
}

class ProgressRing extends StatelessWidget {
  const ProgressRing({super.key, required this.value, required this.label, this.size = 112});
  final int value;
  final String label;
  final double size;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder(
        tween: Tween<double>(begin: 0, end: value / 100),
        duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 900),
        curve: Curves.easeOutCubic,
        builder: (_, v, child) => CustomPaint(painter: _RingPainter(v), child: child),
        child: SizedBox.square(
          dimension: size,
          child: Center(child: Text(label, style: TextStyle(fontSize: size * .23, fontWeight: FontWeight.w600))),
        ),
      );
}

class _RingPainter extends CustomPainter {
  const _RingPainter(this.value);
  final double value;

  @override
  void paint(Canvas canvas, Size size) {
    const width = 10.0;
    final rect = (Offset.zero & size).deflate(width / 2);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = width
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(rect, 0, math.pi * 2, false, paint..color = line);
    if (value > 0) canvas.drawArc(rect, -math.pi / 2, math.pi * 2 * value, false, paint..color = teal);
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.value != value;
}

class Labeled extends StatelessWidget {
  const Labeled({super.key, required this.label, required this.child, this.optional = false, this.color = night});
  final String label;
  final Widget child;
  final bool optional;
  final Color color;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          ExcludeSemantics(
            child: Text.rich(TextSpan(
              text: label,
              style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500, color: color),
              children: [
                if (optional)
                  TextSpan(text: '  ${AppState.of(context).t('common.optional')}', style: TextStyle(fontWeight: FontWeight.w400, color: color.withValues(alpha: .65))),
              ],
            )),
          ),
          const SizedBox(height: 6),
          Semantics(label: label, child: child),
        ]),
      );
}

class WhatsAppButton extends StatelessWidget {
  const WhatsAppButton({super.key, required this.label, required this.onPressed});
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => FilledButton.icon(
        style: FilledButton.styleFrom(backgroundColor: whatsAppGreen, foregroundColor: night),
        onPressed: onPressed,
        icon: const AppIcon('whatsApp', color: night),
        label: Text(label),
      );
}

class LoadProblem extends StatelessWidget {
  const LoadProblem({super.key, required this.code, required this.onRetry});
  final String code;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final t = AppState.of(context).t;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Text(errorText(t, code), textAlign: TextAlign.center),
          const SizedBox(height: 20),
          FilledButton(onPressed: onRetry, child: Text(t('app.retry'))),
        ]),
      ),
    );
  }
}

String errorText(Strings t, String code) => switch (code) {
      'offline' => t('app.offline'),
      'bad_code' => t('login.invalid'),
      _ => t('common.error'),
    };

void toast(BuildContext context, String text) => ScaffoldMessenger.of(context)
  ..hideCurrentSnackBar()
  ..showSnackBar(SnackBar(content: Text(text)));

/// Runs a change, reloads the project and says how it went. True when it worked.
Future<bool> perform(BuildContext context, Future<void> Function(Backend) change, {String? done}) async {
  final app = AppState.of(context);
  final messenger = ScaffoldMessenger.of(context);
  String message = done ?? '';
  var ok = true;
  try {
    await change(app.backend);
    await app.reload();
  } on ApiError catch (e) {
    ok = false;
    message = errorText(app.t, e.code);
  }
  if (message.isNotEmpty) {
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }
  return ok;
}

Future<bool> confirm(BuildContext context, {required String title, String? body, required String action}) async =>
    await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        backgroundColor: Colors.white,
        title: Text(title, style: h2),
        content: body == null ? null : Text(body),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialog, false), child: Text(AppState.of(context).t('common.cancel'))),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: rose),
            onPressed: () => Navigator.pop(dialog, true),
            child: Text(action),
          ),
        ],
      ),
    ) ??
    false;
