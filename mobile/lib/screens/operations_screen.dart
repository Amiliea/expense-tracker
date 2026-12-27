import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../data/repository.dart';
import '../models/category_info.dart';
import '../models/transaction_item.dart';
import '../theme.dart';
import 'add_transaction_screen.dart';

final _money = NumberFormat.decimalPattern('ru');

String _iso(DateTime d) =>
    '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

String _dayTitle(String iso) {
  final now = DateTime.now();
  if (iso == _iso(now)) return 'Сегодня';
  if (iso == _iso(now.subtract(const Duration(days: 1)))) return 'Вчера';
  final p = iso.split('-');
  return p.length == 3 ? '${p[2]}.${p[1]}.${p[0]}' : iso;
}

void _soon(BuildContext context, String what) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text('$what: появится на следующем этапе')));
}

class _Data {
  const _Data(this.items, this.categories);
  final List<TransactionItem> items;
  final Map<String, CategoryInfo> categories;
}

class OperationsScreen extends StatefulWidget {
  const OperationsScreen({super.key, required this.onSelectTab});

  final ValueChanged<int> onSelectTab;

  @override
  State<OperationsScreen> createState() => _OperationsScreenState();
}

class _OperationsScreenState extends State<OperationsScreen> {
  late Future<_Data> _future = _load();

  final Set<String> _hiddenIds = {};

  Future<_Data> _load() async {
    final results = await Future.wait([fetchTransactions(), fetchCategories()]);
    return _Data(
      results[0] as List<TransactionItem>,
      results[1] as Map<String, CategoryInfo>,
    );
  }

  Future<void> _reload() async {
    setState(() {
      _hiddenIds.clear();
      _future = _load();
    });
    try {
      await _future;
    } catch (_) {
      
    }
  }

  Future<void> _add(bool income) async {
    final saved = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => AddTransactionScreen(initialIncome: income),
      ),
    );
    if (saved == true && mounted) await _reload();
  }

  Future<void> _edit(TransactionItem item) async {
    final saved = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => AddTransactionScreen(existing: item),
      ),
    );
    if (saved == true && mounted) await _reload();
  }

  void _onDismissed(TransactionItem t) {
    setState(() => _hiddenIds.add(t.id));
    final messenger = ScaffoldMessenger.of(context);
    messenger.hideCurrentSnackBar(); 
    messenger
        .showSnackBar(
          SnackBar(
            duration: const Duration(seconds: 5),
            content: Text('«${t.title}» удалена'),
            action: SnackBarAction(
              label: 'Отменить',
              onPressed: () {
                if (mounted) setState(() => _hiddenIds.remove(t.id));
              },
            ),
          ),
        )
        .closed
        .then((reason) async {
      if (reason == SnackBarClosedReason.action) return; 
      try {
        await deleteTransaction(t.id);
      } catch (e) {
        if (!mounted) return;
        setState(() => _hiddenIds.remove(t.id));
        messenger.showSnackBar(
          SnackBar(content: Text('Не удалось удалить: $e')),
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: FutureBuilder<_Data>(
        future: _future,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('Не удалось загрузить данные:\n${snapshot.error}',
                        textAlign: TextAlign.center),
                    const SizedBox(height: 16),
                    FilledButton(
                        onPressed: _reload, child: const Text('Повторить')),
                  ],
                ),
              ),
            );
          }
          return _buildContent(context, snapshot.data!);
        },
      ),
    );
  }

  Widget _buildContent(BuildContext context, _Data data) {
    final items =
        data.items.where((t) => !_hiddenIds.contains(t.id)).toList();

    var balance = 0.0;
    var monthNet = 0.0;
    final now = DateTime.now();
    final monthPrefix = '${now.year}-${now.month.toString().padLeft(2, '0')}';
    for (final t in items) {
      final signed = t.isIncome ? t.amount : -t.amount;
      balance += signed;
      if (t.date.startsWith(monthPrefix)) monthNet += signed;
    }

    final rows = <Widget>[];
    String? currentDay;
    for (final t in items) {
      if (t.date != currentDay) {
        currentDay = t.date;
        rows.add(Padding(
          padding: const EdgeInsets.only(top: 18, bottom: 6),
          child: Text(_dayTitle(t.date),
              style: Theme.of(context)
                  .textTheme
                  .titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700)),
        ));
      }
      rows.add(Dismissible(
        key: ValueKey(t.id),
        direction: DismissDirection.endToStart,
        background: Container(
          alignment: Alignment.centerRight,
          padding: const EdgeInsets.only(right: 20),
          margin: const EdgeInsets.symmetric(vertical: 4),
          decoration: BoxDecoration(
            color: Palette.expense.withAlpha(50),
            borderRadius: BorderRadius.circular(16),
          ),
          child: const Icon(Icons.delete_rounded, color: Palette.expense),
        ),
        onDismissed: (_) => _onDismissed(t),
        child: _TxRow(
          item: t,
          category: data.categories[t.categoryId],
          onTap: () => _edit(t),
        ),
      ));
    }

    return RefreshIndicator(
      onRefresh: _reload,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
        children: [
          _Header(onBell: () => _soon(context, 'Уведомления')),
          const SizedBox(height: 16),
          _BalanceCard(balance: balance, monthNet: monthNet),
          const SizedBox(height: 20),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              _QuickAction(
                icon: Icons.add_rounded,
                color: Palette.income,
                label: 'Добавить\nдоход',
                onTap: () => _add(true),
              ),
              _QuickAction(
                icon: Icons.remove_rounded,
                color: Palette.expense,
                label: 'Добавить\nрасход',
                onTap: () => _add(false),
              ),
              _QuickAction(
                icon: Icons.swap_horiz_rounded,
                color: Theme.of(context).colorScheme.primary,
                label: 'Перевод',
                onTap: () => _soon(context, 'Перевод между счетами'),
              ),
            ],
          ),
          const SizedBox(height: 20),
          _TopTabs(onSelect: (i) => widget.onSelectTab(i)),
          const SizedBox(height: 12),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                for (final label in const [
                  'Счета',
                  'Повторяющиеся',
                  'Категории',
                  'Сводка',
                ])
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ActionChip(
                      label: Text(label),
                      onPressed: () => _soon(context, label),
                    ),
                  ),
              ],
            ),
          ),
          if (items.isEmpty)
            const Padding(
              padding: EdgeInsets.only(top: 48),
              child: Center(child: Text('Операций пока нет.')),
            )
          else
            ...rows,
        ],
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.onBell});

  final VoidCallback onBell;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Expanded(
          child: Row(
            children: [
              Text(
                'Expense\nTracker',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                      height: 1.05,
                    ),
              ),
              const SizedBox(width: 6),
              Icon(Icons.auto_awesome, size: 18, color: scheme.primary),
            ],
          ),
        ),
        Material(
          color: scheme.surface,
          shape: CircleBorder(side: BorderSide(color: scheme.outlineVariant)),
          child: IconButton(
            onPressed: onBell,
            icon: const Icon(Icons.notifications_none_rounded),
            tooltip: 'Уведомления',
          ),
        ),
      ],
    );
  }
}

class _BalanceCard extends StatelessWidget {
  const _BalanceCard({required this.balance, required this.monthNet});

  final double balance;
  final double monthNet;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final up = monthNet >= 0;
    return ClipRRect(
      borderRadius: BorderRadius.circular(26),
      child: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [Palette.deep, dark ? Palette.steel : Palette.teal],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: Stack(
          children: [
            Positioned.fill(child: CustomPaint(painter: _WavePainter())),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Общий баланс',
                      style: TextStyle(color: Colors.white70)),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Flexible(
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            '${_money.format(balance)} ₽',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 32,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.white.withAlpha(45),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              up
                                  ? Icons.arrow_upward_rounded
                                  : Icons.arrow_downward_rounded,
                              size: 14,
                              color: Colors.white,
                            ),
                            const SizedBox(width: 2),
                            Text(
                              '${up ? '+' : '−'}${_money.format(monthNet.abs())} ₽',
                              style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 2),
                  const Text('за этот месяц',
                      style: TextStyle(color: Colors.white60, fontSize: 12)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _WavePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = Colors.white.withAlpha(30);
    final path = Path()..moveTo(0, size.height * 0.78);
    path.cubicTo(
      size.width * 0.25, size.height * 0.55,
      size.width * 0.5, size.height * 1.0,
      size.width * 0.75, size.height * 0.72,
    );
    path.cubicTo(
      size.width * 0.88, size.height * 0.6,
      size.width * 0.95, size.height * 0.64,
      size.width, size.height * 0.62,
    );
    path
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _QuickAction extends StatelessWidget {
  const _QuickAction({
    required this.icon,
    required this.color,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final Color color;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(20),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 58,
              height: 58,
              decoration: BoxDecoration(
                color: color.withAlpha(40),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: color, size: 28),
            ),
            const SizedBox(height: 8),
            Text(label,
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 12, height: 1.15)),
          ],
        ),
      ),
    );
  }
}

class _TopTabs extends StatelessWidget {
  const _TopTabs({required this.onSelect});

  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    const labels = ['Операции', 'Аналитика', 'Цели'];
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          for (var i = 0; i < labels.length; i++)
            Expanded(
              child: GestureDetector(
                onTap: () {
                  if (i != 0) onSelect(i);
                },
                behavior: HitTestBehavior.opaque,
                child: Container(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  decoration: BoxDecoration(
                    color: i == 0 ? scheme.primary : Colors.transparent,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    labels[i],
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      color: i == 0 ? scheme.onPrimary : scheme.onSurface,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _TxRow extends StatelessWidget {
  const _TxRow({
    required this.item,
    required this.category,
    required this.onTap,
  });

  final TransactionItem item;
  final CategoryInfo? category;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final color = category?.color ?? scheme.primary;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 7),
        child: Row(
          children: [
            Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: color.withAlpha(40),
                borderRadius: BorderRadius.circular(15),
              ),
              child: Icon(category?.icon ?? Icons.sell_rounded, color: color),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                          fontWeight: FontWeight.w600, fontSize: 16)),
                  const SizedBox(height: 2),
                  Text(category?.name ?? item.categoryId,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                          color: scheme.onSurface.withAlpha(140), fontSize: 13)),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Text(
              '${item.isIncome ? '+' : '−'}${_money.format(item.amount)} ₽',
              style: TextStyle(
                fontWeight: FontWeight.w700,
                fontSize: 16,
                color: item.isIncome ? Palette.income : scheme.onSurface,
              ),
            ),
          ],
        ),
      ),
    );
  }
}