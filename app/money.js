// Pure money and computation utilities for The Household Ledger

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatPercent(value) {
  const num = Number(value) || 0;
  return `${num.toFixed(1)}%`;
}

export function parseAmount(str) {
  if (typeof str !== 'string' && typeof str !== 'number') return null;
  const cleaned = String(str).replace(/[$,\s]/g, '');
  const val = parseFloat(cleaned);
  if (Number.isNaN(val) || !Number.isFinite(val) || val <= 0) {
    return null;
  }
  return Math.round(val * 100) / 100;
}

export function calculateSummary(transactions, budgets, daysInMonth = 30, currentDay = 28) {
  let incomeTotal = 0;
  let spendingTotal = 0;
  const spendingByCategory = {};

  for (const cat of Object.keys(budgets)) {
    spendingByCategory[cat] = 0;
  }

  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      incomeTotal += amt;
    } else {
      spendingTotal += amt;
      const cat = tx.category || 'Other';
      spendingByCategory[cat] = (spendingByCategory[cat] || 0) + amt;
    }
  }

  // Round all totals to 2 decimal places to avoid floating point drift
  incomeTotal = Math.round(incomeTotal * 100) / 100;
  spendingTotal = Math.round(spendingTotal * 100) / 100;
  const netBalance = Math.round((incomeTotal - spendingTotal) * 100) / 100;
  const savingsRate = incomeTotal > 0 ? Math.round(((incomeTotal - spendingTotal) / incomeTotal) * 1000) / 10 : 0;

  let totalBudgetLimit = 0;
  for (const limit of Object.values(budgets)) {
    totalBudgetLimit += Number(limit) || 0;
  }
  totalBudgetLimit = Math.round(totalBudgetLimit * 100) / 100;

  const remainingBudget = Math.round((totalBudgetLimit - spendingTotal) * 100) / 100;
  const daysLeft = Math.max(1, daysInMonth - currentDay);
  const dailySpendRemaining = remainingBudget > 0 ? Math.round((remainingBudget / daysLeft) * 100) / 100 : 0;

  return {
    incomeTotal,
    spendingTotal,
    netBalance,
    savingsRate,
    spendingByCategory,
    totalBudgetLimit,
    remainingBudget,
    dailySpendRemaining,
    daysLeft,
  };
}
