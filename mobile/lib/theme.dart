import 'package:material_ui/material_ui.dart';

/// Same colors as the portal (src/app/globals.css).
const night = Color(0xFF0B1220);
const mint = Color(0xFF19E3C2);
const teal = Color(0xFF0A9E86);
const tealDeep = Color(0xFF077A68);
const mute = Color(0xFF5B6475);
const line = Color(0xFFE7EAF0);
const paper = Color(0xFFF6F8FB);
const amber = Color(0xFFB86E00);
const amberSoft = Color(0xFFFFF4E0);
const rose = Color(0xFFC0344D);
const roseSoft = Color(0xFFFDECEF);
const whatsAppGreen = Color(0xFF25D366);

const h1 = TextStyle(fontSize: 30, height: 1.12, fontWeight: FontWeight.w600, letterSpacing: -.6);
const h2 = TextStyle(fontSize: 18, height: 1.3, fontWeight: FontWeight.w600);
const small = TextStyle(fontSize: 13, height: 1.45, color: mute);

ThemeData appTheme() {
  OutlineInputBorder border(Color c, [double w = 1]) =>
      OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: c, width: w));
  const buttonText = TextStyle(fontFamily: 'Poppins', fontSize: 15, fontWeight: FontWeight.w500);
  return ThemeData(
    useMaterial3: true,
    fontFamily: 'Poppins',
    scaffoldBackgroundColor: Colors.white,
    colorScheme: ColorScheme.fromSeed(seedColor: teal, primary: tealDeep, onPrimary: Colors.white, surface: Colors.white, onSurface: night, error: rose),
    textTheme: const TextTheme(bodyMedium: TextStyle(fontSize: 15, height: 1.5), bodyLarge: TextStyle(fontSize: 16, height: 1.5))
        .apply(bodyColor: night, displayColor: night),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(minimumSize: const Size(0, 50), padding: const EdgeInsets.symmetric(horizontal: 22), textStyle: buttonText),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(0, 50),
        padding: const EdgeInsets.symmetric(horizontal: 22),
        foregroundColor: night,
        side: const BorderSide(color: Color(0xFFCBD2DC)),
        textStyle: buttonText,
      ),
    ),
    textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(foregroundColor: tealDeep, textStyle: buttonText)),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      border: border(line),
      enabledBorder: border(const Color(0xFFCBD2DC)),
      focusedBorder: border(teal, 2),
      errorMaxLines: 3,
      hintStyle: const TextStyle(color: mute),
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: night,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      contentTextStyle: const TextStyle(fontFamily: 'Poppins', fontSize: 14, color: Colors.white),
    ),
  );
}
