// View renderers and event bindings for The Household Ledger
import { formatCurrency, formatPercent, parseAmount, calculateSummary } from './money.js';
import { CATEGORIES, store } from './store.js';
import { drawCategoryChart } from './charts.js';

export function renderDashboard(state, container) {
  const summary = calculateSummary(state.transactions, state.budgets, state.daysInMonth, state.currentDay);

  container.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <h1>Monthly Household Overview</h1>
        <p class="view-subtitle">${state.monthLabel} &bull; Live household balance &amp; budget pacing</p>
      </div>
      <div class="view-meta-stats">
        <span class="sample-badge">Day ${state.currentDay} of ${state.daysInMonth} &bull; ${summary.daysLeft} days remaining</span>
      </div>
    </div>

    <div class="grid-cards">
      <div class="summary-card">
        <div class="card-label">Total Monthly Income</div>
        <div class="card-value val-income">${formatCurrency(summary.incomeTotal)}</div>
        <div class="card-subtext">Salary &amp; supplemental income</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Total Expenses</div>
        <div class="card-value val-spending">${formatCurrency(summary.spendingTotal)}</div>
        <div class="card-subtext">${formatPercent((summary.spendingTotal / (summary.incomeTotal || 1)) * 100)} of income spent</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Net Balance Left</div>
        <div class="card-value val-balance">${formatCurrency(summary.netBalance)}</div>
        <div class="card-subtext">Unallocated household surplus</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Household Savings Rate</div>
        <div class="card-value val-savings">${formatPercent(summary.savingsRate)}</div>
        <div class="card-subtext">Target: 20% or higher</div>
      </div>
    </div>

    <div class="dashboard-columns">
      <div class="dash-column-left">
        <div class="card-panel">
          <div class="panel-header">
            <h2 class="panel-title">Spending by Category vs Budget</h2>
            <span class="panel-badge">Bar Comparison</span>
          </div>
          <div class="chart-container">
            <canvas id="category-chart"></canvas>
          </div>
        </div>

        <div class="card-panel">
          <div class="panel-header">
            <h2 class="panel-title">Category Budget Pacing</h2>
            <a href="#/budgets" class="btn btn-outline btn-sm">Manage Limits</a>
          </div>
          <div class="progress-list">
            ${CATEGORIES.map(cat => {
              const spent = summary.spendingByCategory[cat] || 0;
              const limit = state.budgets[cat] || 0;
              const pct = limit > 0 ? (spent / limit) * 100 : 0;
              const isOver = spent > limit;
              const isNear = !isOver && pct >= 85;
              const fillClass = isOver ? 'over' : (isNear ? 'warning' : '');
              return `
                <div class="progress-item">
                  <div class="progress-header">
                    <span class="progress-category">${cat}</span>
                    <span class="progress-figures">${formatCurrency(spent)} of ${formatCurrency(limit)} (${formatPercent(pct)})</span>
                  </div>
                  <div class="progress-track" title="${cat}: ${formatCurrency(spent)} / ${formatCurrency(limit)}">
                    <div class="progress-fill ${fillClass}" style="width: ${Math.min(100, pct)}%"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="dash-column-right">
        <div class="card-panel">
          <div class="panel-header">
            <h2 class="panel-title">Daily Spending Allowance</h2>
            <span class="panel-badge">Pacing</span>
          </div>
          <div style="margin-bottom: 12px;">
            <div style="font-size: 1.8rem; font-weight: 700; color: var(--accent-navy);">${formatCurrency(summary.dailySpendRemaining)} <span style="font-size: 0.9rem; font-weight: 500; color: var(--ink-muted);">/ day</span></div>
            <p style="font-size: 0.88rem; color: var(--ink-secondary); margin-top: 4px;">Available discretionary spend for remaining ${summary.daysLeft} days to stay within overall monthly budget.</p>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.85rem; border-top: 1px solid var(--border-subtle); padding-top: 10px; color: var(--ink-secondary);">
            <span>Total Budget: <strong>${formatCurrency(summary.totalBudgetLimit)}</strong></span>
            <span>Unspent: <strong>${formatCurrency(summary.remainingBudget)}</strong></span>
          </div>
        </div>

        <div class="card-panel">
          <div class="panel-header">
            <h2 class="panel-title">Upcoming Bills</h2>
            <a href="#/bills" class="btn btn-outline btn-sm">View All</a>
          </div>
          <div class="bills-quick-list" style="display: flex; flex-direction: column; gap: 10px;">
            ${state.bills.map(b => {
              const isPaid = b.paid;
              return `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: var(--bg-card-alt); border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);">
                  <div>
                    <div style="font-weight: 600; font-size: 0.9rem; color: var(--ink-primary);">${b.title}</div>
                    <div style="font-size: 0.8rem; color: var(--ink-muted);">Due Day ${b.dueDay} &bull; ${formatCurrency(b.amount)}</div>
                  </div>
                  <div>
                    <button class="btn btn-sm ${isPaid ? 'badge-paid' : 'badge-pending'}" data-action="toggle-bill" data-id="${b.id}" style="border: 1px solid var(--border-subtle);">
                      ${isPaid ? '✓ Paid' : '○ Pay'}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="card-panel">
          <div class="panel-header">
            <h2 class="panel-title">Latest Transactions</h2>
            <a href="#/transactions" class="btn btn-outline btn-sm">All Transactions</a>
          </div>
          <div class="tx-quick-list" style="display: flex; flex-direction: column; gap: 8px;">
            ${state.transactions.slice(0, 5).map(tx => `
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.88rem; padding: 6px 0; border-bottom: 1px solid var(--border-subtle);">
                <div>
                  <div style="font-weight: 600; color: var(--ink-primary);">${tx.note}</div>
                  <div style="font-size: 0.78rem; color: var(--ink-muted);">${tx.date} &bull; ${tx.category}</div>
                </div>
                <div style="font-weight: 700; color: ${tx.type === 'income' ? 'var(--accent-forest)' : 'var(--accent-rust)'};">
                  ${tx.type === 'income' ? '+' : '-'}${formatCurrency(tx.amount)}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  // Draw canvas chart
  const canvas = container.querySelector('#category-chart');
  drawCategoryChart(canvas, summary.spendingByCategory, state.budgets);

  // Bind bill quick toggles
  container.querySelectorAll('[data-action="toggle-bill"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      store.toggleBillPaid(id);
    });
  });
}

export function renderTransactions(state, container, params = {}) {
  const summary = calculateSummary(state.transactions, state.budgets);
  const selectedCategory = params.category || 'All';
  const selectedType = params.type || 'All';
  const searchQuery = (params.q || '').toLowerCase();

  const filtered = state.transactions.filter(tx => {
    if (selectedCategory !== 'All' && tx.category !== selectedCategory) return false;
    if (selectedType !== 'All' && tx.type !== selectedType) return false;
    if (searchQuery && !tx.note.toLowerCase().includes(searchQuery) && !tx.category.toLowerCase().includes(searchQuery)) {
      return false;
    }
    return true;
  });

  container.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <h1>Household Transactions</h1>
        <p class="view-subtitle">Detailed ledger of all income and expenses with live calculations</p>
      </div>
      <div class="view-meta-stats">
        <span class="sample-badge">Showing ${filtered.length} of ${state.transactions.length} entries</span>
      </div>
    </div>

    <!-- Add Transaction Card Form -->
    <div class="card-panel">
      <div class="panel-header">
        <h2 class="panel-title">Add New Ledger Entry</h2>
        <span class="panel-badge">Live Balance Update</span>
      </div>
      <form id="add-tx-form" novalidate>
        <div class="form-grid">
          <div class="form-field">
            <label for="tx-type">Entry Type</label>
            <select id="tx-type" class="form-control" required>
              <option value="expense" selected>Expense</option>
              <option value="income">Income</option>
            </select>
          </div>
          <div class="form-field">
            <label for="tx-category">Category</label>
            <select id="tx-category" class="form-control" required>
              ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
              <option value="Income">Income</option>
            </select>
          </div>
          <div class="form-field">
            <label for="tx-amount">Amount ($)</label>
            <input type="number" step="0.01" min="0.01" id="tx-amount" class="form-control" placeholder="0.00" required>
          </div>
          <div class="form-field">
            <label for="tx-date">Date</label>
            <input type="date" id="tx-date" class="form-control" value="2026-11-28" required>
          </div>
          <div class="form-field" style="grid-column: span 2;">
            <label for="tx-note">Description / Note</label>
            <input type="text" id="tx-note" class="form-control" placeholder="e.g. Neighborhood grocery run" required>
          </div>
        </div>
        <div id="tx-error-msg" class="error-message" style="display: none;"></div>
        <div class="form-actions" style="margin-top: 12px;">
          <button type="submit" class="btn btn-primary">Add Entry to Ledger</button>
        </div>
      </form>
    </div>

    <!-- Filter and Search Bar -->
    <div class="filter-bar">
      <div class="filter-group">
        <label for="filter-category">Category:</label>
        <select id="filter-category" class="form-control">
          <option value="All" ${selectedCategory === 'All' ? 'selected' : ''}>All Categories</option>
          ${CATEGORIES.map(c => `<option value="${c}" ${selectedCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
          <option value="Income" ${selectedCategory === 'Income' ? 'selected' : ''}>Income</option>
        </select>
      </div>
      <div class="filter-group">
        <label for="filter-type">Type:</label>
        <select id="filter-type" class="form-control">
          <option value="All" ${selectedType === 'All' ? 'selected' : ''}>All Types</option>
          <option value="expense" ${selectedType === 'expense' ? 'selected' : ''}>Expenses Only</option>
          <option value="income" ${selectedType === 'income' ? 'selected' : ''}>Income Only</option>
        </select>
      </div>
      <div class="filter-group" style="flex: 1; min-width: 180px;">
        <label for="filter-search">Search:</label>
        <input type="text" id="filter-search" class="form-control" placeholder="Filter by note or category..." value="${params.q || ''}">
      </div>
      ${(selectedCategory !== 'All' || selectedType !== 'All' || searchQuery) ? `
        <button id="clear-filters-btn" class="btn btn-outline btn-sm">Clear Filters</button>
      ` : ''}
    </div>

    <!-- Transactions Table -->
    <div class="card-panel" style="padding: 0; overflow: hidden;">
      <div class="table-responsive">
        <table class="data-table" id="transactions-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Category</th>
              <th>Type</th>
              <th class="text-right">Amount</th>
              <th class="text-center" style="width: 70px;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `
              <tr>
                <td colspan="6" class="text-center" style="padding: 32px; color: var(--ink-muted);">
                  No transactions match the selected filter criteria.
                </td>
              </tr>
            ` : filtered.map(tx => `
              <tr>
                <td style="white-space: nowrap; font-size: 0.88rem; color: var(--ink-secondary);">${tx.date}</td>
                <td style="font-weight: 600; color: var(--ink-primary);">${tx.note}</td>
                <td><span class="badge-tag">${tx.category}</span></td>
                <td><span class="badge-tag ${tx.type === 'income' ? 'badge-income' : 'badge-expense'}">${tx.type}</span></td>
                <td class="text-right" style="font-weight: 700; font-size: 0.95rem; color: ${tx.type === 'income' ? 'var(--accent-forest)' : 'var(--accent-rust)'};">
                  ${tx.type === 'income' ? '+' : '-'}${formatCurrency(tx.amount)}
                </td>
                <td class="text-center">
                  <button class="btn btn-danger btn-sm" data-action="delete-tx" data-id="${tx.id}" title="Delete transaction">×</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Filter change handlers
  const filterCategory = container.querySelector('#filter-category');
  const filterType = container.querySelector('#filter-type');
  const filterSearch = container.querySelector('#filter-search');
  const clearFiltersBtn = container.querySelector('#clear-filters-btn');

  function updateFilters() {
    renderTransactions(state, container, {
      category: filterCategory.value,
      type: filterType.value,
      q: filterSearch.value,
    });
  }

  filterCategory.addEventListener('change', updateFilters);
  filterType.addEventListener('change', updateFilters);
  filterSearch.addEventListener('input', updateFilters);

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', () => {
      renderTransactions(state, container, { category: 'All', type: 'All', q: '' });
    });
  }

  // Delete transaction handler
  container.querySelectorAll('[data-action="delete-tx"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      store.deleteTransaction(id);
    });
  });

  // Add transaction form submission with strict inline validation
  const form = container.querySelector('#add-tx-form');
  const errorMsg = container.querySelector('#tx-error-msg');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorMsg.style.display = 'none';
    errorMsg.textContent = '';

    const type = container.querySelector('#tx-type').value;
    const category = container.querySelector('#tx-category').value;
    const amountVal = parseAmount(container.querySelector('#tx-amount').value);
    const date = container.querySelector('#tx-date').value;
    const note = container.querySelector('#tx-note').value.trim();

    if (!amountVal || amountVal <= 0) {
      errorMsg.textContent = 'Please enter a valid positive dollar amount (e.g. 45.50).';
      errorMsg.style.display = 'block';
      return;
    }

    if (!note) {
      errorMsg.textContent = 'Please provide a brief description for this transaction.';
      errorMsg.style.display = 'block';
      return;
    }

    store.addTransaction({
      type,
      category,
      amount: amountVal,
      date,
      note,
    });
  });
}

export function renderBudgets(state, container) {
  const summary = calculateSummary(state.transactions, state.budgets, state.daysInMonth, state.currentDay);

  container.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <h1>Monthly Budget Limits</h1>
        <p class="view-subtitle">Set and adjust category spending ceilings to prevent month-end shortfalls</p>
      </div>
      <div class="view-meta-stats">
        <span class="sample-badge">Daily Allowance: ${formatCurrency(summary.dailySpendRemaining)}/day</span>
      </div>
    </div>

    <div class="grid-cards">
      <div class="summary-card">
        <div class="card-label">Total Monthly Budget</div>
        <div class="card-value val-income">${formatCurrency(summary.totalBudgetLimit)}</div>
        <div class="card-subtext">Sum of all category allocations</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Actual Spent</div>
        <div class="card-value val-spending">${formatCurrency(summary.spendingTotal)}</div>
        <div class="card-subtext">${formatPercent((summary.spendingTotal / (summary.totalBudgetLimit || 1)) * 100)} of budget consumed</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Unspent Budget</div>
        <div class="card-value ${summary.remainingBudget >= 0 ? 'val-forest' : 'val-spending'}">${formatCurrency(summary.remainingBudget)}</div>
        <div class="card-subtext">Across all spending categories</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Pacing Target</div>
        <div class="card-value val-balance">${formatCurrency(summary.dailySpendRemaining)}</div>
        <div class="card-subtext">Per day for next ${summary.daysLeft} days</div>
      </div>
    </div>

    <div class="card-panel">
      <div class="panel-header">
        <h2 class="panel-title">Category Limits &amp; Current Progress</h2>
        <span class="panel-badge">Adjust limits below</span>
      </div>

      <div class="budget-items-list" style="display: flex; flex-direction: column; gap: 20px;">
        ${CATEGORIES.map(cat => {
          const spent = summary.spendingByCategory[cat] || 0;
          const limit = state.budgets[cat] || 0;
          const remaining = limit - spent;
          const pct = limit > 0 ? (spent / limit) * 100 : 0;
          const isOver = spent > limit;
          const isNear = !isOver && pct >= 85;
          const fillClass = isOver ? 'over' : (isNear ? 'warning' : '');

          return `
            <div class="budget-row" style="background: var(--bg-card-alt); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 16px;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; margin-bottom: 10px;">
                <div>
                  <h3 style="font-size: 1.1rem; font-weight: 700; color: var(--ink-primary);">${cat}</h3>
                  <div style="font-size: 0.86rem; color: var(--ink-secondary); margin-top: 2px;">
                    Spent: <strong>${formatCurrency(spent)}</strong> &bull;
                    ${isOver
                      ? `<span style="color: var(--accent-rust); font-weight: 700;">Over budget by ${formatCurrency(Math.abs(remaining))}</span>`
                      : `<span>Remaining: <strong>${formatCurrency(remaining)}</strong></span>`
                    }
                  </div>
                </div>

                <div style="display: flex; align-items: center; gap: 8px;">
                  <label for="limit-input-${cat}" style="font-size: 0.84rem; font-weight: 600; color: var(--ink-secondary);">Monthly Limit ($):</label>
                  <input type="number" step="10" min="0" id="limit-input-${cat}" class="form-control" value="${limit}" style="width: 110px;">
                  <button class="btn btn-outline btn-sm" data-action="update-limit" data-category="${cat}">Save</button>
                </div>
              </div>

              <div class="progress-track" style="height: 12px;" title="${cat}: ${formatCurrency(spent)} of ${formatCurrency(limit)}">
                <div class="progress-fill ${fillClass}" style="width: ${Math.min(100, pct)}%"></div>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.78rem; color: var(--ink-muted); margin-top: 4px;">
                <span>0%</span>
                <span>${formatPercent(pct)} consumed</span>
                <span>100% (${formatCurrency(limit)})</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  // Bind limit update buttons
  container.querySelectorAll('[data-action="update-limit"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const cat = e.currentTarget.dataset.category;
      const input = container.querySelector(`#limit-input-${cat}`);
      const val = parseAmount(input.value);
      if (val !== null && val >= 0) {
        store.updateBudget(cat, val);
      }
    });
  });
}

export function renderBills(state, container) {
  let totalBills = 0;
  let paidBills = 0;
  let pendingBills = 0;

  for (const b of state.bills) {
    totalBills += b.amount;
    if (b.paid) paidBills += b.amount;
    else pendingBills += b.amount;
  }

  container.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <h1>Recurring Household Bills</h1>
        <p class="view-subtitle">Track scheduled monthly obligations, due dates, and payment status</p>
      </div>
      <div class="view-meta-stats">
        <span class="sample-badge">${state.bills.length} monthly commitments</span>
      </div>
    </div>

    <div class="grid-cards">
      <div class="summary-card">
        <div class="card-label">Total Monthly Bills</div>
        <div class="card-value val-balance">${formatCurrency(totalBills)}</div>
        <div class="card-subtext">Committed fixed expenses</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Paid So Far</div>
        <div class="card-value val-income">${formatCurrency(paidBills)}</div>
        <div class="card-subtext">${formatPercent((paidBills / (totalBills || 1)) * 100)} completed</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Pending Balance</div>
        <div class="card-value ${pendingBills > 0 ? 'val-spending' : 'val-income'}">${formatCurrency(pendingBills)}</div>
        <div class="card-subtext">Due before month-end</div>
      </div>
    </div>

    <!-- Add Bill Form -->
    <div class="card-panel">
      <div class="panel-header">
        <h2 class="panel-title">Add Recurring Bill</h2>
        <span class="panel-badge">Monthly Calendar</span>
      </div>
      <form id="add-bill-form">
        <div class="form-grid">
          <div class="form-field">
            <label for="bill-title">Bill Name</label>
            <input type="text" id="bill-title" class="form-control" placeholder="e.g. Electric & Gas" required>
          </div>
          <div class="form-field">
            <label for="bill-amount">Amount ($)</label>
            <input type="number" step="0.01" min="0.01" id="bill-amount" class="form-control" placeholder="120.00" required>
          </div>
          <div class="form-field">
            <label for="bill-dueday">Due Day of Month (1-31)</label>
            <input type="number" min="1" max="31" id="bill-dueday" class="form-control" value="15" required>
          </div>
          <div class="form-field">
            <label for="bill-category">Category</label>
            <select id="bill-category" class="form-control">
              ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
            </select>
          </div>
        </div>
        <div id="bill-error-msg" class="error-message" style="display: none;"></div>
        <div class="form-actions" style="margin-top: 12px;">
          <button type="submit" class="btn btn-primary">Schedule Bill</button>
        </div>
      </form>
    </div>

    <!-- Bills Table -->
    <div class="card-panel" style="padding: 0; overflow: hidden;">
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Bill Name</th>
              <th>Category</th>
              <th>Due Day</th>
              <th class="text-right">Amount</th>
              <th class="text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            ${state.bills.map(b => {
              const isOverdue = !b.paid && b.dueDay < state.currentDay;
              return `
                <tr style="${isOverdue ? 'background-color: var(--accent-rust-soft);' : ''}">
                  <td>
                    <span class="badge-tag ${b.paid ? 'badge-paid' : (isOverdue ? 'badge-overdue' : 'badge-pending')}">
                      ${b.paid ? 'Paid' : (isOverdue ? 'Overdue' : 'Pending')}
                    </span>
                  </td>
                  <td style="font-weight: 600; color: var(--ink-primary);">${b.title}</td>
                  <td><span class="badge-tag">${b.category}</span></td>
                  <td>Day ${b.dueDay} of month</td>
                  <td class="text-right" style="font-weight: 700;">${formatCurrency(b.amount)}</td>
                  <td class="text-center" style="white-space: nowrap;">
                    <button class="btn btn-outline btn-sm" data-action="toggle-bill" data-id="${b.id}">
                      ${b.paid ? 'Mark Unpaid' : 'Mark as Paid'}
                    </button>
                    <button class="btn btn-danger btn-sm" data-action="delete-bill" data-id="${b.id}" title="Remove bill">×</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Toggle & delete handlers
  container.querySelectorAll('[data-action="toggle-bill"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      store.toggleBillPaid(id);
    });
  });

  container.querySelectorAll('[data-action="delete-bill"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      store.deleteBill(id);
    });
  });

  // Add bill form submission
  const form = container.querySelector('#add-bill-form');
  const errorMsg = container.querySelector('#bill-error-msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorMsg.style.display = 'none';

    const title = container.querySelector('#bill-title').value.trim();
    const amount = parseAmount(container.querySelector('#bill-amount').value);
    const dueDay = parseInt(container.querySelector('#bill-dueday').value, 10);
    const category = container.querySelector('#bill-category').value;

    if (!title) {
      errorMsg.textContent = 'Please enter a bill title.';
      errorMsg.style.display = 'block';
      return;
    }
    if (!amount || amount <= 0) {
      errorMsg.textContent = 'Please enter a valid bill amount greater than zero.';
      errorMsg.style.display = 'block';
      return;
    }
    if (Number.isNaN(dueDay) || dueDay < 1 || dueDay > 31) {
      errorMsg.textContent = 'Please enter a valid due day between 1 and 31.';
      errorMsg.style.display = 'block';
      return;
    }

    store.addBill({ title, amount, dueDay, category });
  });
}

export function renderGoals(state, container) {
  let totalTarget = 0;
  let totalSaved = 0;

  for (const g of state.goals) {
    totalTarget += g.target;
    totalSaved += g.current;
  }
  const overallPct = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  container.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <h1>Savings Goals &amp; Reserves</h1>
        <p class="view-subtitle">Fund essential emergency cushions and long-term household investments</p>
      </div>
      <div class="view-meta-stats">
        <span class="sample-badge">${state.goals.length} active savings targets</span>
      </div>
    </div>

    <div class="grid-cards">
      <div class="summary-card">
        <div class="card-label">Total Target Funding</div>
        <div class="card-value val-balance">${formatCurrency(totalTarget)}</div>
        <div class="card-subtext">Cumulative savings milestones</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Total Saved So Far</div>
        <div class="card-value val-income">${formatCurrency(totalSaved)}</div>
        <div class="card-subtext">${formatPercent(overallPct)} funded overall</div>
      </div>
      <div class="summary-card">
        <div class="card-label">Remaining to Fund</div>
        <div class="card-value val-spending">${formatCurrency(Math.max(0, totalTarget - totalSaved))}</div>
        <div class="card-subtext">Future contributions needed</div>
      </div>
    </div>

    <!-- Add Goal Form -->
    <div class="card-panel">
      <div class="panel-header">
        <h2 class="panel-title">Create New Savings Goal</h2>
        <span class="panel-badge">Milestone</span>
      </div>
      <form id="add-goal-form">
        <div class="form-grid">
          <div class="form-field">
            <label for="goal-title">Goal Name</label>
            <input type="text" id="goal-title" class="form-control" placeholder="e.g. Home Roof Replacement Fund" required>
          </div>
          <div class="form-field">
            <label for="goal-target">Target Amount ($)</label>
            <input type="number" step="50" min="1" id="goal-target" class="form-control" placeholder="5000.00" required>
          </div>
          <div class="form-field">
            <label for="goal-current">Starting Balance ($)</label>
            <input type="number" step="50" min="0" id="goal-current" class="form-control" value="0.00">
          </div>
          <div class="form-field">
            <label for="goal-note">Purpose Note</label>
            <input type="text" id="goal-note" class="form-control" placeholder="e.g. Planned for autumn 2027">
          </div>
        </div>
        <div id="goal-error-msg" class="error-message" style="display: none;"></div>
        <div class="form-actions" style="margin-top: 12px;">
          <button type="submit" class="btn btn-primary">Create Savings Goal</button>
        </div>
      </form>
    </div>

    <!-- Goals Cards -->
    <div class="goals-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px;">
      ${state.goals.map(g => {
        const pct = g.target > 0 ? (g.current / g.target) * 100 : 0;
        const remaining = Math.max(0, g.target - g.current);
        return `
          <div class="card-panel" style="margin-bottom: 0;">
            <div class="panel-header">
              <h3 class="panel-title" style="font-size: 1.1rem;">${g.title}</h3>
              <button class="btn btn-danger btn-sm" data-action="delete-goal" data-id="${g.id}">×</button>
            </div>
            ${g.note ? `<p style="font-size: 0.85rem; color: var(--ink-secondary); margin-bottom: 12px;">${g.note}</p>` : ''}
            
            <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px;">
              <span style="font-size: 1.4rem; font-weight: 700; color: var(--accent-forest);">${formatCurrency(g.current)}</span>
              <span style="font-size: 0.88rem; color: var(--ink-muted);">of ${formatCurrency(g.target)}</span>
            </div>

            <div class="progress-track" style="height: 12px; margin-bottom: 6px;">
              <div class="progress-fill" style="width: ${Math.min(100, pct)}%"></div>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--ink-muted); margin-bottom: 16px;">
              <span>${formatPercent(pct)} saved</span>
              <span>${formatCurrency(remaining)} left</span>
            </div>

            <div style="background: var(--bg-card-alt); padding: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);">
              <label for="contrib-${g.id}" style="font-size: 0.82rem; font-weight: 600; color: var(--ink-secondary); display: block; margin-bottom: 6px;">Add Monthly Contribution ($):</label>
              <div style="display: flex; gap: 8px;">
                <input type="number" step="10" min="1" id="contrib-${g.id}" class="form-control" placeholder="100.00" style="flex: 1;">
                <button class="btn btn-primary btn-sm" data-action="contribute" data-id="${g.id}">Deposit</button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  // Bind contribute and delete handlers
  container.querySelectorAll('[data-action="contribute"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      const input = container.querySelector(`#contrib-${id}`);
      const val = parseAmount(input.value);
      if (val && val > 0) {
        store.addGoalContribution(id, val);
      }
    });
  });

  container.querySelectorAll('[data-action="delete-goal"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      store.deleteGoal(id);
    });
  });

  // Add goal form submission
  const form = container.querySelector('#add-goal-form');
  const errorMsg = container.querySelector('#goal-error-msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorMsg.style.display = 'none';

    const title = container.querySelector('#goal-title').value.trim();
    const target = parseAmount(container.querySelector('#goal-target').value);
    const current = parseAmount(container.querySelector('#goal-current').value) || 0;
    const note = container.querySelector('#goal-note').value.trim();

    if (!title) {
      errorMsg.textContent = 'Please enter a goal name.';
      errorMsg.style.display = 'block';
      return;
    }
    if (!target || target <= 0) {
      errorMsg.textContent = 'Please specify a target amount greater than zero.';
      errorMsg.style.display = 'block';
      return;
    }

    store.addGoal({ title, target, current, note });
  });
}

export function renderGuide(state, container) {
  const summary = calculateSummary(state.transactions, state.budgets);

  container.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <h1>Household Financial Guide &amp; Principles</h1>
        <p class="view-subtitle">Actionable routines and practical framework applied to your actual ledger numbers</p>
      </div>
    </div>

    <div class="guide-content">
      <section class="guide-section">
        <h2>1. The 50 / 30 / 20 Framework in Practice</h2>
        <p>A proven rule-of-thumb distributes after-tax household income into three clear allocations: 50% for core needs, 30% for discretionary wants, and 20% for debt reduction and wealth-building savings.</p>
        
        <div class="guide-highlight-box">
          <p style="font-weight: 700; color: var(--ink-primary); margin-bottom: 8px;">Applied to your sample monthly income of ${formatCurrency(summary.incomeTotal)}:</p>
          <ul>
            <li><strong>Essential Needs (50% target = ${formatCurrency(summary.incomeTotal * 0.50)}):</strong> Housing ($1,950), Utilities ($415.80), Groceries ($809.40), Transport ($225.40), and Health ($88.50). Total current needs = ${formatCurrency(1950 + 415.80 + 809.40 + 225.40 + 88.50)} (46.2% of income &mdash; comfortably within bounds).</li>
            <li><strong>Discretionary Wants (30% target = ${formatCurrency(summary.incomeTotal * 0.30)}):</strong> Fun &amp; Dining ($209.90), Subscriptions ($104.99), and Miscellaneous ($173.00). Total current wants = ${formatCurrency(209.90 + 104.99 + 173.00)} (6.5% of income &mdash; frugal pacing).</li>
            <li><strong>Savings &amp; Surplus (20% target = ${formatCurrency(summary.incomeTotal * 0.20)}):</strong> Actual surplus remaining = ${formatCurrency(summary.netBalance)} (${formatPercent(summary.savingsRate)} savings rate).</li>
          </ul>
        </div>
        <p>Having a healthy savings cushion shields your household against volatility and avoids high-interest consumer debt.</p>
      </section>

      <section class="guide-section">
        <h2>2. Handling an Over-Budget Month</h2>
        <p>Unforeseen repairs, medical co-pays, or festive seasons can push specific categories over their threshold. When an over-budget flag appears on your dashboard, apply this three-step triage protocol:</p>
        
        <div class="guide-highlight-box">
          <ul>
            <li><strong>Step 1: Check category variance.</strong> Identify whether the overrun is in a flexible category (such as Fun or Groceries) or an uncontrollable fixed utility.</li>
            <li><strong>Step 2: Reallocate discretionary allowances.</strong> Offset the over-budget amount by reducing pending limits in Other or Subscriptions for the remainder of the month.</li>
            <li><strong>Step 3: Freeze non-essential purchases.</strong> Use the "What's left per day" metric on your Dashboard. If daily allowance falls below zero, freeze card spending until the next paycheck cycle arrives.</li>
          </ul>
        </div>
      </section>

      <section class="guide-section">
        <h2>3. The 15-Minute Weekly Money Cadence</h2>
        <p>Budgets fail when they require hours of complex bookkeeping. To keep your ledger accurate without fatigue, follow this simple 15-minute weekly habit:</p>
        
        <div class="guide-highlight-box">
          <ul>
            <li><strong>Every Sunday morning:</strong> Open your banking app and input any receipts from the past week into the Transactions tab.</li>
            <li><strong>Check Upcoming Bills:</strong> Toggle any recurring bills that cleared as "Paid" to ensure no overdraft fees occur.</li>
            <li><strong>Verify Daily Allowance:</strong> Note your Daily Spending figure for the upcoming 7 days to guide your grocery and dining choices.</li>
          </ul>
        </div>
      </section>
    </div>
  `;
}
