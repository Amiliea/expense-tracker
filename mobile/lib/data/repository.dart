import '../models/category_info.dart';
import '../models/transaction_item.dart';
import '../supabase_client.dart';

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