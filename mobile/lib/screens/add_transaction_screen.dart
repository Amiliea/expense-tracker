import 'package:flutter/material.dart';

import '../data/repository.dart';
import '../models/category_info.dart';
import '../models/transaction_item.dart';
import '../theme.dart';

String _iso(DateTime d) =>
    '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

String _show(DateTime d) =>
    '${d.day.toString().padLeft(2, '0')}.${d.month.toString().padLeft(2, '0')}.${d.year}';

String _plain(double v) =>
    v == v.roundToDouble() ? v.toStringAsFixed(0) : v.toString();

class AddTransactionScreen extends StatefulWidget {
  const AddTransactionScreen({
    super.key,
    this.initialIncome = false,
    this.existing,
  });

  final bool initialIncome;

  final TransactionItem? existing;

  @override
  State<AddTransactionScreen> createState() => _AddTransactionScreenState();
}

class _AddTransactionScreenState extends State<AddTransactionScreen> {
  late bool _income = widget.existing?.isIncome ?? widget.initialIncome;
  late final TextEditingController _title =
      TextEditingController(text: widget.existing?.title ?? '');
  late final TextEditingController _amount = TextEditingController(
      text: widget.existing == null ? '' : _plain(widget.existing!.amount));
  late final TextEditingController _description =
      TextEditingController(text: widget.existing?.description ?? '');
  late DateTime _date = widget.existing == null
      ? DateTime.now()
      : DateTime.tryParse(widget.existing!.date) ?? DateTime.now();
  late String? _categoryId = widget.existing?.categoryId;
  late String? _accountId = widget.existing?.accountId;

  List<CategoryInfo> _categories = [];
  List<AccountInfo> _accounts = [];
  bool _loading = true;
  bool _saving = false;
  String? _error;

  bool get _editing => widget.existing != null;

  @override
  void initState() {
    super.initState();
    _loadRefs();
  }

  @override
  void dispose() {
    _title.dispose();
    _amount.dispose();
    _description.dispose();
    super.dispose();
  }

  Future<void> _loadRefs() async {
    try {
      final results = await Future.wait([fetchCategories(), fetchAccounts()]);
      final cats = (results[0] as Map<String, CategoryInfo>).values.toList()
        ..sort((a, b) => a.name.compareTo(b.name));
      final accs = results[1] as List<AccountInfo>;
      if (!mounted) return;
      setState(() {
        _categories = cats;
        _accounts = accs;
        
        if (!cats.any((c) => c.id == _categoryId)) _categoryId = null;
        if (!accs.any((a) => a.id == _accountId)) _accountId = null;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Не удалось загрузить категории и счета: $e';
        _loading = false;
      });
    }
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime(2000),
      lastDate: DateTime(2100),
    );
    if (picked != null) setState(() => _date = picked);
  }

  Future<void> _save() async {
    final title = _title.text.trim();
    final amount = double.tryParse(_amount.text.trim().replaceAll(',', '.'));

    if (title.length < 3 || title.length > 100) {
      setState(() => _error = 'Название должно содержать от 3 до 100 символов.');
      return;
    }
    if (amount == null || amount <= 0 || amount > 1000000000) {
      setState(() => _error = 'Сумма должна быть числом больше нуля.');
      return;
    }
    if (_categoryId == null) {
      setState(() => _error = 'Выберите категорию.');
      return;
    }

    setState(() {
      _saving = true;
      _error = null;
    });
    final rounded = (amount * 100).round() / 100;
    try {
      if (_editing) {
        await updateTransaction(
          id: widget.existing!.id,
          title: title,
          description: _description.text.trim(),
          isIncome: _income,
          amount: rounded,
          date: _iso(_date),
          categoryId: _categoryId!,
          accountId: _accountId,
        );
      } else {
        await createTransaction(
          title: title,
          description: _description.text.trim(),
          isIncome: _income,
          amount: rounded,
          date: _iso(_date),
          categoryId: _categoryId!,
          accountId: _accountId,
        );
      }
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
     
      setState(() {
        _saving = false;
        _error = 'Не удалось сохранить: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(
        title: Text(_editing ? 'Редактирование' : 'Новая операция'),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(20),
              children: [
                SegmentedButton<bool>(
                  segments: const [
                    ButtonSegment(
                      value: false,
                      label: Text('Расход'),
                      icon: Icon(Icons.remove_rounded),
                    ),
                    ButtonSegment(
                      value: true,
                      label: Text('Доход'),
                      icon: Icon(Icons.add_rounded),
                    ),
                  ],
                  selected: {_income},
                  onSelectionChanged: _saving
                      ? null
                      : (s) => setState(() => _income = s.first),
                ),
                const SizedBox(height: 20),
                TextField(
                  controller: _amount,
                  enabled: !_saving,
                  keyboardType:
                      const TextInputType.numberWithOptions(decimal: true),
                  style: TextStyle(
                    fontSize: 32,
                    fontWeight: FontWeight.w800,
                    color: _income ? Palette.income : scheme.onSurface,
                  ),
                  decoration: const InputDecoration(
                    labelText: 'Сумма, ₽',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: _title,
                  enabled: !_saving,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(
                    labelText: 'Название',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 16),
                DropdownButtonFormField<String>(
                  value: _categoryId,
                  isExpanded: true,
                  decoration: const InputDecoration(
                    labelText: 'Категория',
                    border: OutlineInputBorder(),
                  ),
                  items: [
                    for (final c in _categories)
                      DropdownMenuItem(
                        value: c.id,
                        child: Row(
                          children: [
                            Icon(c.icon, color: c.color, size: 20),
                            const SizedBox(width: 10),
                            Flexible(
                              child: Text(c.name, overflow: TextOverflow.ellipsis),
                            ),
                          ],
                        ),
                      ),
                  ],
                  onChanged:
                      _saving ? null : (v) => setState(() => _categoryId = v),
                ),
                const SizedBox(height: 16),
                DropdownButtonFormField<String?>(
                  value: _accountId,
                  isExpanded: true,
                  decoration: const InputDecoration(
                    labelText: 'Счёт',
                    border: OutlineInputBorder(),
                  ),
                  items: [
                    const DropdownMenuItem<String?>(
                      value: null,
                      child: Text('Без счёта'),
                    ),
                    for (final a in _accounts)
                      DropdownMenuItem<String?>(value: a.id, child: Text(a.name)),
                  ],
                  onChanged:
                      _saving ? null : (v) => setState(() => _accountId = v),
                ),
                const SizedBox(height: 16),
                InkWell(
                  onTap: _saving ? null : _pickDate,
                  borderRadius: BorderRadius.circular(4),
                  child: InputDecorator(
                    decoration: const InputDecoration(
                      labelText: 'Дата',
                      border: OutlineInputBorder(),
                      suffixIcon: Icon(Icons.calendar_today_rounded),
                    ),
                    child: Text(_show(_date)),
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: _description,
                  enabled: !_saving,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Описание (необязательно)',
                    border: OutlineInputBorder(),
                  ),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  Text(_error!, style: TextStyle(color: scheme.error)),
                ],
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: _saving ? null : _save,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    child: Text(_saving ? 'Сохраняем...' : 'Сохранить'),
                  ),
                ),
              ],
            ),
    );
  }
}