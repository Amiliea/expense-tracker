import 'package:flutter/material.dart';

const Map<String, IconData> kCategoryIcons = {
  'tag': Icons.sell_rounded,
  'food': Icons.restaurant_rounded,
  'coffee': Icons.local_cafe_rounded,
  'shop': Icons.shopping_cart_rounded,
  'car': Icons.directions_car_rounded,
  'bus': Icons.directions_bus_rounded,
  'home': Icons.home_rounded,
  'health': Icons.favorite_rounded,
  'gift': Icons.card_giftcard_rounded,
  'travel': Icons.flight_rounded,
  'games': Icons.sports_esports_rounded,
  'clothes': Icons.checkroom_rounded,
  'study': Icons.school_rounded,
  'phone': Icons.smartphone_rounded,
  'pets': Icons.pets_rounded,
  'sport': Icons.fitness_center_rounded,
  'work': Icons.work_rounded,
  'salary': Icons.payments_rounded,
  'savings': Icons.savings_rounded,
  'bills': Icons.receipt_long_rounded,
  'music': Icons.music_note_rounded,
  'movies': Icons.movie_rounded,
  'kids': Icons.child_care_rounded,
  'repair': Icons.build_rounded,
};

const Map<String, Color> _iconColors = {
  'food': Color(0xFFF97316),
  'coffee': Color(0xFFB45309),
  'shop': Color(0xFFEC4899),
  'car': Color(0xFF3B82F6),
  'bus': Color(0xFF06B6D4),
  'home': Color(0xFF8B5CF6),
  'health': Color(0xFFF43F5E),
  'gift': Color(0xFFD946EF),
  'travel': Color(0xFF0EA5E9),
  'games': Color(0xFF8B5CF6),
  'clothes': Color(0xFFD946EF),
  'study': Color(0xFF6366F1),
  'phone': Color(0xFF14B8A6),
  'pets': Color(0xFFF59E0B),
  'sport': Color(0xFF10B981),
  'work': Color(0xFF64748B),
  'salary': Color(0xFF10B981),
  'savings': Color(0xFF84CC16),
  'bills': Color(0xFFF97316),
  'music': Color(0xFFA855F7),
  'movies': Color(0xFFEF4444),
  'kids': Color(0xFFFB7185),
  'repair': Color(0xFF78716C),
};

const List<Color> _fallbackColors = [
  Color(0xFF6366F1),
  Color(0xFF8B5CF6),
  Color(0xFFEC4899),
  Color(0xFFF59E0B),
  Color(0xFF10B981),
  Color(0xFF06B6D4),
  Color(0xFF3B82F6),
];

const Map<String, List<String>> _guess = {
  'salary': ['зарплат', 'подработ', 'доход', 'премия', 'стипенд', 'аванс'],
  'savings': ['накоплен', 'сбережен', 'копилк'],
  'coffee': ['кофе', 'кафе'],
  'food': ['еда', 'продукт', 'ресторан', 'обед', 'питани'],
  'shop': ['покупк', 'магазин', 'маркет', 'шопинг'],
  'car': ['авто', 'бензин', 'машин', 'парковк'],
  'bus': ['транспорт', 'такси', 'проезд', 'метро'],
  'home': ['дом', 'жиль', 'аренд', 'квартир', 'коммунал'],
  'health': ['здоров', 'аптек', 'врач', 'медиц', 'лекарств'],
  'gift': ['подар'],
  'travel': ['путешеств', 'поездк', 'отпуск', 'отель', 'билет'],
  'games': ['игр', 'развлеч'],
  'clothes': ['одежд', 'обув'],
  'study': ['учёб', 'учеб', 'образован', 'курс', 'книг'],
  'phone': ['связь', 'интернет', 'телефон', 'мобил'],
  'pets': ['питом', 'животн', 'кошк', 'собак'],
  'sport': ['спорт', 'фитнес', 'трениров'],
  'work': ['работ', 'бизнес'],
  'bills': ['счет', 'счёт', 'налог', 'платеж', 'платёж'],
  'music': ['музык'],
  'movies': ['кино', 'фильм'],
  'kids': ['дет', 'ребен', 'ребён'],
  'repair': ['ремонт'],
};

String guessIconKey(String name) {
  final n = name.toLowerCase();
  for (final entry in _guess.entries) {
    if (entry.value.any((word) => n.contains(word))) return entry.key;
  }
  return 'tag';
}

class CategoryInfo {
  const CategoryInfo({
    required this.id,
    required this.name,
    this.iconKey,
    this.colorHex,
  });

  final String id;
  final String name;
  final String? iconKey;
  final String? colorHex;

  String get _key {
    final k = iconKey;
    if (k != null && kCategoryIcons.containsKey(k)) return k;
    return guessIconKey(name);
  }

  IconData get icon => kCategoryIcons[_key] ?? Icons.sell_rounded;

  Color get color {
    final hex = colorHex;
    if (hex != null && RegExp(r'^#[0-9a-fA-F]{6}$').hasMatch(hex)) {
      return Color(int.parse(hex.substring(1), radix: 16) | 0xFF000000);
    }
    final byIcon = _iconColors[_key];
    if (byIcon != null) return byIcon;
    var h = 0;
    for (final c in id.codeUnits) {
      h = (h * 31 + c) & 0xFFFFFFFF;
    }
    return _fallbackColors[h % _fallbackColors.length];
  }
}