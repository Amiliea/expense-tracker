import '../models/category_info.dart';
import '../models/transaction_item.dart';
import '../supabase_client.dart';

class AccountInfo {
  const AccountInfo(this.id, this.name);
  final String id;
  final String name;
}

Future<List<TransactionItem>> fetchTransactions() async {
  final rows = await supabase
      .from('transactions')
      .select('id, title, description, type, amount, date, category_id, account_id')
      .order('date', ascending: false);
  return rows.map<TransactionItem>((r) => TransactionItem.fromMap(r)).toList();
}

Future<Map<String, CategoryInfo>> fetchCategories() async {
  final rows = await supabase.from('categories').select('id, name, icon, color');
  return {
    for (final r in rows)
      r['id'] as String: CategoryInfo(
        id: r['id'] as String,
        name: r['name'] as String,
        iconKey: r['icon'] as String?,
        colorHex: r['color'] as String?,
      ),
  };
}

Future<List<AccountInfo>> fetchAccounts() async {
  final rows = await supabase.from('accounts').select('id, name').order('created_at');
  return rows
      .map<AccountInfo>((r) => AccountInfo(r['id'] as String, r['name'] as String))
      .toList();
}

Future<void> createTransaction({
  required String title,
  required String description,
  required bool isIncome,
  required double amount,
  required String date,
  required String categoryId,
  String? accountId,
}) async {
  final user = supabase.auth.currentUser;
  if (user == null) throw Exception('Сессия истекла. Войдите заново.');

  await supabase.from('transactions').insert({
    'owner_id': user.id,
    'title': title,
    'description': description,
    'type': isIncome ? 'income' : 'expense',
    'amount': amount,
    'date': date,
    'category_id': categoryId,
    'account_id': accountId,
  });
}

Future<void> updateTransaction({
  required String id,
  required String title,
  required String description,
  required bool isIncome,
  required double amount,
  required String date,
  required String categoryId,
  String? accountId,
}) async {
  final rows = await supabase
      .from('transactions')
      .update({
        'title': title,
        'description': description,
        'type': isIncome ? 'income' : 'expense',
        'amount': amount,
        'date': date,
        'category_id': categoryId,
        'account_id': accountId,
      })
      .eq('id', id)
      .select('id');
  if (rows.isEmpty) {
    throw Exception('Операция не найдена или нет прав на изменение.');
  }
}

Future<void> deleteTransaction(String id) async {
  final rows =
      await supabase.from('transactions').delete().eq('id', id).select('id');
  if (rows.isEmpty) {
    throw Exception('Операция не найдена или нет прав на удаление.');
  }
}