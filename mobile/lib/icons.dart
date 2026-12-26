// Same line icons as the client portal (src/components/icons.tsx).
import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';

const _paths = <String, String>{
  'home': '<path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h14V9.5" /><path d="M10 20v-5h4v5" />',
  'check': '<path d="m5 12.5 4.5 4.5L19 7.5" />',
  'checkCircle': '<circle cx="12" cy="12" r="9" /><path d="m8 12.3 2.7 2.7L16 9.7" />',
  'image': '<rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-8 9" />',
  'card': '<rect x="2.5" y="5" width="19" height="14" rx="3" /><path d="M2.5 10h19M7 15h3" />',
  'tag': '<path d="M3 12V4h8l10 10-8 8L3 12Z" /><circle cx="7.5" cy="8.5" r="1.3" />',
  'users': '<circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2" />',
  'grid': '<rect x="3" y="3" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />',
  'inbox': '<path d="M3 13h5l1.5 3h5L16 13h5" /><path d="M5 5h14l2 8v6H3v-6l2-8Z" />',
  'logout': '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 16l-4-4 4-4M6 12h10" />',
  'upload': '<path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />',
  'plus': '<path d="M12 5v14M5 12h14" />',
  'external': '<path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />',
  'arrow': '<path d="M5 12h14M13 6l6 6-6 6" />',
  'back': '<path d="M19 12H5M11 6l-6 6 6 6" />',
  'file': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5" />',
  'trash': '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />',
  'spark': '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />',
  'clock': '<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />',
};
const _whatsapp =
    '<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm.01 18.15h-.01a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.15.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />';

/// A portal icon by name: home, checkCircle, image, card, tag, whatsApp...
class AppIcon extends StatelessWidget {
  const AppIcon(this.name, {super.key, this.size = 22, this.color});
  final String name;
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final body = name == 'whatsApp'
        ? '<g fill="#000">$_whatsapp</g>'
        : '<g fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${_paths[name]}</g>';
    return SvgPicture.string(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">$body</svg>',
      width: size,
      height: size,
      colorFilter: ColorFilter.mode(color ?? IconTheme.of(context).color ?? const Color(0xFF0B1220), BlendMode.srcIn),
    );
  }
}

const _flags = <String, String>{
  'es':
      '<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>',
  'en':
      '<rect width="30" height="20" fill="#B22234"/><rect y="1.538" width="30" height="1.538" fill="#fff"/><rect y="4.615" width="30" height="1.538" fill="#fff"/><rect y="7.692" width="30" height="1.538" fill="#fff"/><rect y="10.769" width="30" height="1.538" fill="#fff"/><rect y="13.846" width="30" height="1.538" fill="#fff"/><rect y="16.923" width="30" height="1.538" fill="#fff"/><rect width="12" height="10.769" fill="#3C3B6E"/><circle cx="1.40" cy="1.30" r=".45" fill="#fff"/><circle cx="3.60" cy="1.30" r=".45" fill="#fff"/><circle cx="5.80" cy="1.30" r=".45" fill="#fff"/><circle cx="8.00" cy="1.30" r=".45" fill="#fff"/><circle cx="10.20" cy="1.30" r=".45" fill="#fff"/><circle cx="2.50" cy="3.20" r=".45" fill="#fff"/><circle cx="4.70" cy="3.20" r=".45" fill="#fff"/><circle cx="6.90" cy="3.20" r=".45" fill="#fff"/><circle cx="9.10" cy="3.20" r=".45" fill="#fff"/><circle cx="1.40" cy="5.10" r=".45" fill="#fff"/><circle cx="3.60" cy="5.10" r=".45" fill="#fff"/><circle cx="5.80" cy="5.10" r=".45" fill="#fff"/><circle cx="8.00" cy="5.10" r=".45" fill="#fff"/><circle cx="10.20" cy="5.10" r=".45" fill="#fff"/><circle cx="2.50" cy="7.00" r=".45" fill="#fff"/><circle cx="4.70" cy="7.00" r=".45" fill="#fff"/><circle cx="6.90" cy="7.00" r=".45" fill="#fff"/><circle cx="9.10" cy="7.00" r=".45" fill="#fff"/><circle cx="1.40" cy="8.90" r=".45" fill="#fff"/><circle cx="3.60" cy="8.90" r=".45" fill="#fff"/><circle cx="5.80" cy="8.90" r=".45" fill="#fff"/><circle cx="8.00" cy="8.90" r=".45" fill="#fff"/><circle cx="10.20" cy="8.90" r=".45" fill="#fff"/>',
  'pt':
      '<rect width="30" height="20" fill="#009C3B"/><path d="M15 2.2 27.6 10 15 17.8 2.4 10z" fill="#FFDF00"/><circle cx="15" cy="10" r="5" fill="#002776"/><path d="M10.2 8.9c3.3-.6 6.9.1 9.7 2" stroke="#fff" stroke-width=".9" fill="none"/>',
};

class Flag extends StatelessWidget {
  const Flag(this.lang, {super.key, this.width = 28});
  final String lang;
  final double width;

  @override
  Widget build(BuildContext context) => Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(4),
          border: Border.all(color: const Color(0x1F0B1220)),
        ),
        clipBehavior: Clip.antiAlias,
        child: SvgPicture.string(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20">${_flags[lang]}</svg>',
          width: width,
          height: width * 2 / 3,
        ),
      );
}
