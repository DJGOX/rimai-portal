import 'dart:typed_data';

import 'package:file_picker/file_picker.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';

import '../backend.dart';
import '../demo.dart';
import '../domain.dart';
import '../models.dart';
import 'widgets.dart';

const _maxBytes = 25 * 1024 * 1024;

class FilesTab extends StatefulWidget {
  const FilesTab({super.key, required this.project});
  final Project project;

  @override
  State<FilesTab> createState() => _FilesTabState();
}

class _FilesTabState extends State<FilesTab> {
  bool _busy = false;

  /// Photos are saved as JPEG up to 3000 px: sharp for a website, light on mobile data.
  Future<List<(String, Uint8List)>> _photos({required bool camera}) async {
    final picker = ImagePicker();
    final picked = camera
        ? [await picker.pickImage(source: ImageSource.camera, maxWidth: 3000, maxHeight: 3000, imageQuality: 90)].nonNulls
        : await picker.pickMultiImage(maxWidth: 3000, maxHeight: 3000, imageQuality: 90);
    return [for (final f in picked) (f.name, await f.readAsBytes())];
  }

  Future<List<(String, Uint8List)>> _documents() async {
    final picked = await FilePicker.pickFiles(
      type: FileType.custom,
      allowedExtensions: const ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'txt', 'jpg', 'jpeg', 'png', 'webp'],
    );
    return [for (final f in picked) (f.name, await f.xFile.readAsBytes())];
  }

  Future<void> _add(Future<List<(String, Uint8List)>> Function() pick, FileKind kind) async {
    final t = AppState.of(context).t;
    final List<(String, Uint8List)> files;
    try {
      files = await pick();
    } on Exception {
      // Usually the person did not allow the camera or the photos.
      if (mounted) toast(context, t('common.error'));
      return;
    }
    if (files.isEmpty || !mounted) return;
    if (files.any((f) => f.$2.length > _maxBytes)) {
      toast(context, t('files.tooBig'));
      return;
    }
    final details = await showModalBottomSheet<(FileKind, String)>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      showDragHandle: true,
      builder: (_) => _DetailsSheet(count: files.length, kind: kind),
    );
    if (details == null || !mounted) return;
    setState(() => _busy = true);
    await perform(context, (b) async {
      for (final (name, bytes) in files) {
        await b.uploadFile(widget.project.id, name: name, bytes: bytes, kind: details.$1, note: details.$2);
      }
    }, done: t('files.uploaded'));
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    final t = app.t;
    final files = widget.project.files;
    Widget action(String icon, String text, VoidCallback onTap) => Expanded(
          child: InkWell(
            onTap: _busy ? null : onTap,
            borderRadius: BorderRadius.circular(16),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
              child: Column(children: [
                Container(
                  width: 52,
                  height: 52,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(color: Color(0xFFDCFBF6), shape: BoxShape.circle),
                  child: icon == 'camera' ? const Icon(Icons.photo_camera_outlined, color: tealDeep) : AppIcon(icon, size: 24, color: tealDeep),
                ),
                const SizedBox(height: 8),
                Text(text, textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, height: 1.3, fontWeight: FontWeight.w500)),
              ]),
            ),
          ),
        );
    return PageBody(onRefresh: app.reload, children: [
      PageTitle(t('files.title'), lead: t('files.lead')),
      Panel(
        padding: const EdgeInsets.all(12),
        child: Column(children: [
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            action('camera', t('app.camera'), () => _add(() => _photos(camera: true), FileKind.photo)),
            action('image', t('app.gallery'), () => _add(() => _photos(camera: false), FileKind.photo)),
            action('file', t('app.document'), () => _add(_documents, FileKind.document)),
          ]),
          if (_busy) ...[
            const SizedBox(height: 8),
            const LinearProgressIndicator(color: teal, backgroundColor: line),
            const SizedBox(height: 8),
            Text(t('files.uploading'), style: small),
          ],
        ]),
      ),
      if (files.isEmpty)
        Padding(padding: const EdgeInsets.only(top: 20), child: Text(t('files.empty'), textAlign: TextAlign.center, style: const TextStyle(color: mute)))
      else
        GridView.extent(
          maxCrossAxisExtent: 220,
          childAspectRatio: .74,
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          children: [for (final f in files) _FileTile(key: ValueKey(f.id), file: f)],
        ),
    ]);
  }
}

class _FileTile extends StatelessWidget {
  const _FileTile({super.key, required this.file});
  final ProjectFile file;

  Future<void> _open(BuildContext context) async {
    final app = AppState.of(context);
    if (app.isDemo) return;
    try {
      await openUrl(await app.backend.fileUrl(file));
    } on ApiError catch (e) {
      if (context.mounted) toast(context, errorText(app.t, e.code));
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = AppState.of(context);
    final t = app.t;
    final demoPhoto = DemoBackend.photos[file.id];
    const placeholder = Center(child: AppIcon('file', size: 38, color: mute));
    // Private files have a path of our own server and need the session; it is not passed on to storage.
    final own = file.url.startsWith('/');
    return Material(
      color: Colors.white,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: const BorderSide(color: line)),
      child: InkWell(
        onTap: () => _open(context),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(
            child: Container(
              width: double.infinity,
              color: paper,
              child: !file.isImage
                  ? placeholder
                  : demoPhoto != null
                      ? Image.memory(demoPhoto, fit: BoxFit.cover, cacheWidth: 500, errorBuilder: (_, _, _) => placeholder)
                      : Image.network(
                          own ? '$portalUrl${file.url}' : file.url,
                          headers: own ? {'Authorization': 'Bearer ${app.remote.token}'} : null,
                          fit: BoxFit.cover,
                          cacheWidth: 500,
                          semanticLabel: file.name,
                          errorBuilder: (_, _, _) => placeholder,
                        ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 2, 4),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(file.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500)),
                  Text(
                    file.note.isNotEmpty ? file.note : '${t(file.fromClient ? 'files.fromYou' : 'files.fromUs')} · ${t.date(file.createdAt)}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: small.copyWith(fontSize: 11.5),
                  ),
                ]),
              ),
              if (file.fromClient)
                IconButton(
                  tooltip: t('common.delete'),
                  icon: const AppIcon('trash', size: 18, color: mute),
                  onPressed: () async {
                    final yes = await confirm(context, title: '${t('common.delete')}: ${file.name}', action: t('common.delete'));
                    if (yes && context.mounted) await perform(context, (b) => b.deleteFile(file.id));
                  },
                )
              else
                const SizedBox(height: 48),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _DetailsSheet extends StatefulWidget {
  const _DetailsSheet({required this.count, required this.kind});
  final int count;
  final FileKind kind;

  @override
  State<_DetailsSheet> createState() => _DetailsSheetState();
}

class _DetailsSheetState extends State<_DetailsSheet> {
  late FileKind _kind = widget.kind;
  final _note = TextEditingController();

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = AppState.of(context).t;
    return SafeArea(
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.viewInsetsOf(context).bottom),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisSize: MainAxisSize.min, children: [
          Labeled(
            label: t('files.kind'),
            child: Wrap(spacing: 8, children: [
              for (final k in FileKind.values)
                ChoiceChip(
                  label: Text(t('files.kinds.${k.name}')),
                  selected: _kind == k,
                  showCheckmark: false,
                  selectedColor: const Color(0xFFDCFBF6),
                  backgroundColor: Colors.white,
                  onSelected: (_) => setState(() => _kind = k),
                ),
            ]),
          ),
          Labeled(
            label: t('files.note'),
            optional: true,
            child: TextField(
              controller: _note,
              maxLength: 500,
              minLines: 1,
              maxLines: 3,
              decoration: InputDecoration(hintText: t('files.notePlaceholder'), hintMaxLines: 2, counterText: ''),
            ),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, (_kind, _note.text.trim())),
            child: Text('${t('files.upload')} (${widget.count})'),
          ),
        ]),
      ),
    );
  }
}
