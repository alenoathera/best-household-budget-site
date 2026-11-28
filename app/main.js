// Application bootstrapper and hash router for The Household Ledger
import { store } from './store.js';
import {
  renderDashboard,
  renderTransactions,
  renderBudgets,
  renderBills,
  renderGoals,
  renderGuide,
} from './views.js';

const appContainer = document.getElementById('app');
const navItems = document.querySelectorAll('.nav-item');
const resetBtn = document.getElementById('reset-seed-btn');

function parseRoute() {
  const hash = window.location.hash || '#/';
  const [routePart, queryPart] = hash.slice(1).split('?');
  const path = routePart.replace(/^\/+|\/+$/g, '');

  const params = {};
  if (queryPart) {
    for (const pair of queryPart.split('&')) {
      const [key, val] = pair.split('=');
      if (key) params[decodeURIComponent(key)] = decodeURIComponent(val || '');
    }
  }

  // Support shot query param for deterministic screenshot states
  if (params.shot === 'filter') {
    params.category = 'Groceries';
  }

  return { path, params };
}

function updateActiveNav(activePath) {
  navItems.forEach(item => {
    const itemRoute = item.dataset.route || '';
    if (itemRoute === activePath || (itemRoute === '' && activePath === '')) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

function render() {
  const { path, params } = parseRoute();
  const state = store.getState();
  updateActiveNav(path);

  if (path === '' || path === 'dashboard') {
    renderDashboard(state, appContainer);
  } else if (path === 'transactions') {
    renderTransactions(state, appContainer, params);
  } else if (path === 'budgets') {
    renderBudgets(state, appContainer);
  } else if (path === 'bills') {
    renderBills(state, appContainer);
  } else if (path === 'goals') {
    renderGoals(state, appContainer);
  } else if (path === 'guide') {
    renderGuide(state, appContainer);
  } else {
    // Default fallback to dashboard
    renderDashboard(state, appContainer);
  }
}

// Global reset seed button
if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    store.resetSeed();
  });
}

// Window event listeners
window.addEventListener('hashchange', render);
window.addEventListener('resize', () => {
  const { path } = parseRoute();
  if (path === '' || path === 'dashboard') {
    const canvas = document.getElementById('category-chart');
    if (canvas) {
      render();
    }
  }
});

// React to state changes
store.subscribe(() => {
  render();
});

// Initial boot
render();
