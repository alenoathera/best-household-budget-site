// Pure canvas chart renderer for The Household Ledger (no external libraries)

export function drawCategoryChart(canvas, spendingByCategory, budgets) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = rect.width || 600;
  const height = rect.height || 280;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.scale(dpr, dpr);

  ctx.clearRect(0, 0, width, height);

  const categories = Object.keys(budgets);
  if (categories.length === 0) return;

  const padding = { top: 38, right: 20, bottom: 44, left: 56 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  let maxVal = 100;
  for (const cat of categories) {
    const spent = spendingByCategory[cat] || 0;
    const limit = budgets[cat] || 0;
    if (spent > maxVal) maxVal = spent;
    if (limit > maxVal) maxVal = limit;
  }
  // Nice round max ceiling
  maxVal = Math.ceil(maxVal / 250) * 250;

  // Draw background grid lines and Y-axis values
  const gridLines = 4;
  ctx.strokeStyle = '#e6dfd3';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#82776c';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let i = 0; i <= gridLines; i++) {
    const y = padding.top + chartHeight - (i / gridLines) * chartHeight;
    const value = Math.round((i / gridLines) * maxVal);

    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();

    ctx.fillText(`$${value}`, padding.left - 8, y);
  }

  // Draw Legend at top
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Spent legend item
  ctx.fillStyle = '#b24522';
  ctx.fillRect(width - padding.right - 180, 10, 12, 12);
  ctx.fillStyle = '#27231f';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.fillText('Actual Spent', width - padding.right - 162, 10);

  // Budget Limit legend item
  ctx.fillStyle = '#286043';
  ctx.fillRect(width - padding.right - 80, 10, 12, 12);
  ctx.fillStyle = '#27231f';
  ctx.fillText('Budget Limit', width - padding.right - 62, 10);

  // Draw Bars
  const count = categories.length;
  const groupWidth = chartWidth / count;
  const barWidth = Math.min(22, Math.max(12, (groupWidth - 14) / 2));

  categories.forEach((cat, idx) => {
    const spent = spendingByCategory[cat] || 0;
    const limit = budgets[cat] || 0;

    const spentHeight = (spent / maxVal) * chartHeight;
    const limitHeight = (limit / maxVal) * chartHeight;

    const groupX = padding.left + idx * groupWidth;
    const spentX = groupX + (groupWidth / 2) - barWidth - 2;
    const limitX = groupX + (groupWidth / 2) + 2;

    const spentY = padding.top + chartHeight - spentHeight;
    const limitY = padding.top + chartHeight - limitHeight;

    // Helper for rounded top bars
    function drawBar(x, y, w, h, fillStyle) {
      if (h <= 0) return;
      ctx.fillStyle = fillStyle;
      const r = Math.min(3, h, w / 2);
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
    }

    // Draw Spent bar (Terracotta rust, or warm amber if under)
    drawBar(spentX, spentY, barWidth, spentHeight, spent > limit ? '#b24522' : '#c85e32');

    // Draw Limit bar (Deep forest green)
    drawBar(limitX, limitY, barWidth, limitHeight, '#286043');

    // Category Label below (clearer typography and full fitting)
    ctx.fillStyle = '#585047';
    ctx.font = '10px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    let displayCat = cat;
    if (cat === 'Subscriptions') displayCat = 'Subscript.';
    ctx.fillText(displayCat, groupX + (groupWidth / 2), padding.top + chartHeight + 8);
  });
}
