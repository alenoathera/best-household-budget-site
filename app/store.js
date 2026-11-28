// State management, persistence and realistic seed data for The Household Ledger

export const CATEGORIES = [
  'Housing',
  'Groceries',
  'Transport',
  'Utilities',
  'Health',
  'Fun',
  'Subscriptions',
  'Other',
];

const SEED_DATA = {
  currentMonth: '2026-11',
  monthLabel: 'November 2026',
  daysInMonth: 30,
  currentDay: 28,
  budgets: {
    Housing: 1950.00,
    Groceries: 900.00,
    Transport: 300.00,
    Utilities: 450.00,
    Health: 150.00,
    Fun: 250.00,
    Subscriptions: 110.00,
    Other: 250.00,
  },
  transactions: [
    { id: 'tx-01', date: '2026-11-01', type: 'income', category: 'Income', amount: 3450.00, note: 'Primary Salary Paycheck' },
    { id: 'tx-02', date: '2026-11-01', type: 'expense', category: 'Housing', amount: 1950.00, note: 'Monthly Mortgage / Rent' },
    { id: 'tx-03', date: '2026-11-02', type: 'expense', category: 'Utilities', amount: 84.50, note: 'Municipal Water & Trash' },
    { id: 'tx-04', date: '2026-11-03', type: 'expense', category: 'Groceries', amount: 164.20, note: 'Trader Joe\'s Weekly Run' },
    { id: 'tx-05', date: '2026-11-04', type: 'expense', category: 'Subscriptions', amount: 70.00, note: 'Fiber Internet 500Mbps' },
    { id: 'tx-06', date: '2026-11-06', type: 'expense', category: 'Transport', amount: 48.60, note: 'Shell Gas Station Fill-up' },
    { id: 'tx-07', date: '2026-11-07', type: 'expense', category: 'Health', amount: 60.00, note: 'Family Dental Copay' },
    { id: 'tx-08', date: '2026-11-08', type: 'expense', category: 'Fun', amount: 92.40, note: 'Local Bistro Family Dinner' },
    { id: 'tx-09', date: '2026-11-10', type: 'expense', category: 'Groceries', amount: 248.80, note: 'Costco Bulk Provisions' },
    { id: 'tx-10', date: '2026-11-11', type: 'expense', category: 'Subscriptions', amount: 34.99, note: 'Streaming Media Bundle' },
    { id: 'tx-11', date: '2026-11-12', type: 'expense', category: 'Utilities', amount: 146.30, note: 'Electric & Gas Utility' },
    { id: 'tx-12', date: '2026-11-14', type: 'expense', category: 'Transport', amount: 120.00, note: 'Monthly Commuter Transit' },
    { id: 'tx-13', date: '2026-11-15', type: 'income', category: 'Income', amount: 3450.00, note: 'Mid-Month Salary Paycheck' },
    { id: 'tx-14', date: '2026-11-17', type: 'expense', category: 'Groceries', amount: 85.40, note: 'Farmers Market Fresh Produce' },
    { id: 'tx-15', date: '2026-11-18', type: 'expense', category: 'Health', amount: 28.50, note: 'Pharmacy Prescription Copay' },
    { id: 'tx-16', date: '2026-11-19', type: 'expense', category: 'Fun', amount: 75.00, note: 'Community Theater Tickets' },
    { id: 'tx-17', date: '2026-11-20', type: 'income', category: 'Income', amount: 650.00, note: 'Freelance Consulting Project' },
    { id: 'tx-18', date: '2026-11-21', type: 'expense', category: 'Other', amount: 54.25, note: 'School Books & Supplies' },
    { id: 'tx-19', date: '2026-11-22', type: 'expense', category: 'Transport', amount: 56.80, note: 'Chevron Fuel & Car Wash' },
    { id: 'tx-20', date: '2026-11-24', type: 'expense', category: 'Groceries', amount: 178.60, note: 'Weekly Supermarket Restock' },
    { id: 'tx-21', date: '2026-11-25', type: 'expense', category: 'Utilities', amount: 185.00, note: 'Heating Oil & Energy' },
    { id: 'tx-22', date: '2026-11-26', type: 'expense', category: 'Fun', amount: 42.50, note: 'Weekend Cafe & Board Games' },
    { id: 'tx-23', date: '2026-11-27', type: 'expense', category: 'Other', amount: 118.75, note: 'Home Hardware Repairs' },
    { id: 'tx-24', date: '2026-11-28', type: 'expense', category: 'Groceries', amount: 132.40, note: 'Holiday Baking & Staples' },
  ],
  bills: [
    { id: 'bill-01', title: 'Monthly Mortgage / Rent', amount: 1950.00, dueDay: 1, category: 'Housing', paid: true },
    { id: 'bill-02', title: 'Fiber Internet 500Mbps', amount: 70.00, dueDay: 4, category: 'Subscriptions', paid: true },
    { id: 'bill-03', title: 'Municipal Water & Energy', amount: 85.00, dueDay: 29, category: 'Utilities', paid: false },
  ],
  goals: [
    { id: 'goal-01', title: 'Emergency Reserve Fund', target: 10000.00, current: 6500.00, note: 'Target: 3-6 months essential expenses' },
    { id: 'goal-02', title: 'Summer Family Vacation', target: 3000.00, current: 1850.00, note: 'Annual trip to the national parks' },
  ],
};

const STORAGE_KEY = 'household_ledger_state_v1';

class Store {
  constructor() {
    this.listeners = new Set();
    this.state = this.loadState();
  }

  loadState() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const item = window.localStorage.getItem(STORAGE_KEY);
        if (item) {
          const parsed = JSON.parse(item);
          if (parsed && Array.isArray(parsed.transactions) && parsed.budgets) {
            return parsed;
          }
        }
      }
    } catch {
      // In-memory graceful fallback
    }
    return JSON.parse(JSON.stringify(SEED_DATA));
  }

  saveState() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      }
    } catch {
      // Storage unavailable, continue with in-memory state
    }
    this.notify();
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getState() {
    return this.state;
  }

  resetSeed() {
    this.state = JSON.parse(JSON.stringify(SEED_DATA));
    this.saveState();
  }

  addTransaction(tx) {
    const id = `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newTx = {
      id,
      date: tx.date || new Date().toISOString().slice(0, 10),
      type: tx.type === 'income' ? 'income' : 'expense',
      category: tx.category || 'Other',
      amount: Math.round(Number(tx.amount) * 100) / 100,
      note: tx.note ? String(tx.note).trim() : 'Transaction',
    };
    this.state.transactions.unshift(newTx);
    this.saveState();
  }

  deleteTransaction(id) {
    this.state.transactions = this.state.transactions.filter(t => t.id !== id);
    this.saveState();
  }

  updateBudget(category, limit) {
    if (this.state.budgets[category] !== undefined) {
      this.state.budgets[category] = Math.round(Number(limit) * 100) / 100;
      this.saveState();
    }
  }

  toggleBillPaid(id) {
    const bill = this.state.bills.find(b => b.id === id);
    if (bill) {
      bill.paid = !bill.paid;
      this.saveState();
    }
  }

  addBill(bill) {
    const id = `bill-${Date.now()}`;
    this.state.bills.push({
      id,
      title: String(bill.title || 'Recurring Bill').trim(),
      amount: Math.round(Number(bill.amount) * 100) / 100,
      dueDay: Math.max(1, Math.min(31, parseInt(bill.dueDay, 10) || 1)),
      category: bill.category || 'Utilities',
      paid: false,
    });
    this.saveState();
  }

  deleteBill(id) {
    this.state.bills = this.state.bills.filter(b => b.id !== id);
    this.saveState();
  }

  addGoalContribution(id, amount) {
    const goal = this.state.goals.find(g => g.id === id);
    if (goal) {
      goal.current = Math.min(goal.target, Math.round((goal.current + Number(amount)) * 100) / 100);
      this.saveState();
    }
  }

  addGoal(goal) {
    const id = `goal-${Date.now()}`;
    this.state.goals.push({
      id,
      title: String(goal.title || 'New Savings Goal').trim(),
      target: Math.round(Number(goal.target) * 100) / 100,
      current: Math.round(Number(goal.current || 0) * 100) / 100,
      note: goal.note ? String(goal.note).trim() : '',
    });
    this.saveState();
  }

  deleteGoal(id) {
    this.state.goals = this.state.goals.filter(g => g.id !== id);
    this.saveState();
  }
}

export const store = new Store();
