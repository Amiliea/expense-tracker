import 'package:flutter/material.dart';

class Palette {
  static const navy = Color(0xFF001D39);
  static const deep = Color(0xFF0A4174);
  static const steel = Color(0xFF49769F);
  static const teal = Color(0xFF4E8EA2);
  static const mist = Color(0xFF6EA2B3);
  static const sky = Color(0xFF7BBDE8);
  static const ice = Color(0xFFBDD8E9);

  static const income = Color(0xFF2BB673);
  static const expense = Color(0xFFE5566D);
}

ThemeData buildTheme(Brightness brightness) {
  final dark = brightness == Brightness.dark;

  final scheme = ColorScheme.fromSeed(
    seedColor: Palette.deep,
    brightness: brightness,
  ).copyWith(
    primary: dark ? Palette.sky : Palette.deep,
    onPrimary: dark ? Palette.navy : Colors.white,
    secondary: Palette.teal,
    surface: dark ? const Color(0xFF062B4F) : Colors.white,
    onSurface: dark ? const Color(0xFFEAF3FA) : Palette.navy,
    surfaceContainerHighest:
        dark ? const Color(0xFF0A3A66) : const Color(0xFFE3EEF6),
    outlineVariant: dark ? Palette.steel.withAlpha(90) : Palette.ice,
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor:
        dark ? Palette.navy : const Color(0xFFF1F7FB),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: dark ? const Color(0xFF031F3D) : Colors.white,
      indicatorColor: dark ? Palette.deep : Palette.ice,
      elevation: 0,
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
  );
}