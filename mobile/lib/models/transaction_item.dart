class TransactionItem {
  const TransactionItem({
    required this.id,
    required this.title,
    required this.description,
    required this.isIncome,
    required this.amount,
    required this.date,
    required this.categoryId,
    required this.accountId,
  });

  final String id;
  final String title;
  final String description;
  final bool isIncome;
  final double amount;
  final String date;
  final String categoryId;
  final String? accountId;

  factory TransactionItem.fromMap(Map<String, dynamic> m) => TransactionItem(
        id: m['id'] as String,
        title: m['title'] as String,
        description: (m['description'] as String?) ?? '',
        isIncome: m['type'] == 'income',
        amount: (m['amount'] as num).toDouble(),
        date: m['date'] as String,
        categoryId: m['category_id'] as String,
        accountId: m['account_id'] as String?,
      );
}