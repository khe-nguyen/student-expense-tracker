import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

export default function ExpenseScreen() {
  const db = useSQLiteContext();

  const [expenses, setExpenses] = useState([]);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);

  // filters: 'all' | 'week' | 'month'
  const [filter, setFilter] = useState('all');

  const [filteredExpenses, setFilteredExpenses] = useState([]);

  // totals
  const [total, setTotal] = useState(0);
  const [totalsByCategory, setTotalsByCategory] = useState({});

  // edit modal state
  const [editing, setEditing] = useState(null); // expense object when editing

  const loadExpenses = async () => {
    const rows = await db.getAllAsync(
      'SELECT * FROM expenses ORDER BY id DESC;'
    );
    setExpenses(rows);
    applyFilter(rows, filter);
  };

  function isDateInCurrentWeek(dateStr) {
    const d = new Date(dateStr);
    const now = new Date();
    // get start of week (Sunday)
    const start = new Date(now);
    start.setHours(0,0,0,0);
    start.setDate(now.getDate() - now.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 7);
    return d >= start && d < end;
  }

  function isDateInCurrentMonth(dateStr) {
    const d = new Date(dateStr);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }

  function computeTotals(list) {
    const tot = list.reduce((acc, e) => acc + Number(e.amount || 0), 0);
    const byCat = {};
    list.forEach((e) => {
      const c = e.category || 'Other';
      const a = Number(e.amount || 0);
      byCat[c] = (byCat[c] || 0) + a;
    });
    setTotal(tot);
    setTotalsByCategory(byCat);
  }

  function applyFilter(list, which) {
    let out = list.slice();
    if (which === 'week') {
      out = out.filter((e) => isDateInCurrentWeek(e.date));
    } else if (which === 'month') {
      out = out.filter((e) => isDateInCurrentMonth(e.date));
    }
    setFilteredExpenses(out);
    computeTotals(out);
  }
  const addExpense = async () => {
    const amountNumber = parseFloat(amount);

    if (isNaN(amountNumber) || amountNumber <= 0) {
      // Basic validation: ignore invalid or non-positive amounts
      return;
    }

    const trimmedCategory = category.trim();
    const trimmedNote = note.trim();

    if (!trimmedCategory) {
      // Category is required
      return;
    }

    // store date as ISO date string (YYYY-MM-DD)
    const isoDate = date || new Date().toISOString().split('T')[0];

    await db.runAsync(
      'INSERT INTO expenses (amount, category, note, date) VALUES (?, ?, ?, ?);',
      [amountNumber, trimmedCategory, trimmedNote || null, isoDate]
    );

    setAmount('');
    setCategory('');
    setNote('');
  setDate(new Date().toISOString().split('T')[0]);

  await loadExpenses();
  };


  const deleteExpense = async (id) => {
    await db.runAsync('DELETE FROM expenses WHERE id = ?;', [id]);
  await loadExpenses();
  };


  const renderExpense = ({ item }) => (
    <View style={styles.expenseRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.expenseAmount}>${Number(item.amount).toFixed(2)}</Text>
        <Text style={styles.expenseCategory}>{item.category} • {item.date}</Text>
        {item.note ? <Text style={styles.expenseNote}>{item.note}</Text> : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={() => setEditing(item)} style={{ marginRight: 12 }}>
          <Text style={styles.edit}>✎</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => deleteExpense(item.id)}>
          <Text style={styles.delete}>✖</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  useEffect(() => {
    async function setup() {
      // create table with date column; if database exists without the column, ALTER TABLE will be ignored
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS expenses (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          amount REAL NOT NULL,
          category TEXT NOT NULL,
          note TEXT,
          date TEXT NOT NULL
        );
      `);

      // Try to add date column if the DB was created earlier without it (safe to run)
      try {
        await db.execAsync(`ALTER TABLE expenses ADD COLUMN date TEXT;`);
      } catch (e) {
        // ignore - column may already exist
      }

      await loadExpenses();
    }

    setup();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>Student Expense Tracker</Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Amount (e.g. 12.50)"
          placeholderTextColor="#9ca3af"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
        <TextInput
          style={styles.input}
          placeholder="Category (Food, Books, Rent...)"
          placeholderTextColor="#9ca3af"
          value={category}
          onChangeText={setCategory}
        />
        <TextInput
          style={styles.input}
          placeholder="Note (optional)"
          placeholderTextColor="#9ca3af"
          value={note}
          onChangeText={setNote}
        />
  {/* date is auto-set to today's date; no input required per assignment */}
        <Button title="Add Expense" onPress={addExpense} />
      </View>

      {/* Filters */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        <Button title="All" onPress={() => { setFilter('all'); applyFilter(expenses, 'all'); }} />
        <Button title="This Week" onPress={() => { setFilter('week'); applyFilter(expenses, 'week'); }} />
        <Button title="This Month" onPress={() => { setFilter('month'); applyFilter(expenses, 'month'); }} />
      </View>

      {/* Totals */}
      <View style={{ marginBottom: 12 }}>
        <Text style={{ color: '#e5e7eb', fontWeight: '700' }}>Total: ${total.toFixed(2)}</Text>
        {Object.keys(totalsByCategory).length === 0 ? null : (
          <View style={{ marginTop: 8 }}>
            <Text style={{ color: '#9ca3af', marginBottom: 4 }}>By Category:</Text>
            {Object.entries(totalsByCategory).map(([cat, val]) => (
              <Text key={cat} style={{ color: '#e5e7eb' }}>{cat}: ${val.toFixed(2)}</Text>
            ))}
          </View>
        )}
      </View>

      <FlatList
        data={filteredExpenses}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderExpense}
        ListEmptyComponent={
          <Text style={styles.empty}>No expenses yet.</Text>
        }
      />

      {/* Edit modal - simple inline form shown when editing is set */}
      {editing ? (
        <View style={{ position: 'absolute', left: 16, right: 16, top: '20%', backgroundColor: '#0b1220', padding: 12, borderRadius: 8 }}>
          <Text style={{ color: '#e5e7eb', fontWeight: '700', marginBottom: 8 }}>Edit Expense</Text>
          <TextInput style={styles.input} value={String(editing.amount)} onChangeText={(t) => setEditing({ ...editing, amount: t })} />
          <TextInput style={styles.input} value={editing.category} onChangeText={(t) => setEditing({ ...editing, category: t })} />
          <TextInput style={styles.input} value={editing.note || ''} onChangeText={(t) => setEditing({ ...editing, note: t })} />
          {/* date not editable in this simplified version - keep stored value */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Button title="Cancel" onPress={() => setEditing(null)} />
            <Button title="Save" onPress={async () => {
              // validate and run update
              const amt = parseFloat(editing.amount);
              if (isNaN(amt) || amt <= 0) return;
              if (!editing.category || editing.category.trim() === '') return;
              await db.runAsync('UPDATE expenses SET amount = ?, category = ?, note = ?, date = ? WHERE id = ?;', [amt, editing.category.trim(), editing.note || null, editing.date, editing.id]);
              setEditing(null);
              await loadExpenses();
            }} />
          </View>
        </View>
      ) : null}

      <Text style={styles.footer}>
        Enter your expenses and they’ll be saved locally with SQLite.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#111827' },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
  },
  form: {
    marginBottom: 16,
    gap: 8,
  },
  input: {
    padding: 10,
    backgroundColor: '#1f2937',
    color: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1f2937',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  expenseAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fbbf24',
  },
  expenseCategory: {
    fontSize: 14,
    color: '#e5e7eb',
  },
  expenseNote: {
    fontSize: 12,
    color: '#9ca3af',
  },
  delete: {
    color: '#f87171',
    fontSize: 20,
    marginLeft: 12,
  },
  edit: {
    color: '#60a5fa',
    fontSize: 18,
  },
  empty: {
    color: '#9ca3af',
    marginTop: 24,
    textAlign: 'center',
  },
  footer: {
    textAlign: 'center',
    color: '#6b7280',
    marginTop: 12,
    fontSize: 12,
  },
});