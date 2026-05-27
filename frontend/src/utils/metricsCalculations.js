export const calculateAggregatedMetrics = (accounts) => {
  if (!accounts || accounts.length === 0) {
    return {
      avgMarginPercentage: 0,
      totalAPV: 0,
      avgTFI: 0,
      activeAccountCount: 0,
      accountsWithTFI: 0,
      totalAccountCount: 0
    };
  }

  // ── FIX: count active accounts by STATUS, not by revenue > 0
  // This ensures newly created accounts with no metrics are still counted
  const activeAccounts = accounts.filter(a =>
    (a.status || '').toLowerCase() === 'active'
  );

  // Margin % — only average accounts that actually have revenue (avoids skewing with zeros)
  const accountsWithRevenue = activeAccounts.filter(a => (a.total_revenue || 0) > 0);
  const avgMarginPercentage = accountsWithRevenue.length > 0
    ? accountsWithRevenue.reduce((sum, a) => sum + (a.margin_percentage || 0), 0) / accountsWithRevenue.length
    : 0;

  // Total APV — sum across all accounts (zeros contribute nothing, so this is safe)
  const totalAPV = accounts.reduce((sum, a) => sum + (a.apv_score || 0), 0);

  // TFI — only average accounts that have hiring activity
  const accountsWithTFI = accounts.filter(a => (a.tfi_score || 0) > 0);
  const avgTFI = accountsWithTFI.length > 0
    ? accountsWithTFI.reduce((sum, a) => sum + a.tfi_score, 0) / accountsWithTFI.length
    : 0;

  return {
    avgMarginPercentage: avgMarginPercentage.toFixed(2),
    totalAPV: (totalAPV / 1000).toFixed(1),
    avgTFI: avgTFI.toFixed(2),
    activeAccountCount: activeAccounts.length,
    accountsWithTFI: accountsWithTFI.length,
    totalAccountCount: accounts.length
  };
};

export const calculateTrends = (currentMetrics, previousMetrics) => {
  if (!currentMetrics || !previousMetrics) {
    return {
      marginChange: null,
      apvChange: null,
      tfiChange: null,
      accountsChange: null
    };
  }

  const calculateChange = (current, previous) => {
    const currentVal  = parseFloat(current)  || 0;
    const previousVal = parseFloat(previous) || 0;
    if (previousVal === 0) return null;
    const change = ((currentVal - previousVal) / previousVal) * 100;
    if (!isFinite(change)) return null;
    return {
      value: change.toFixed(1),
      isPositive: change > 0
    };
  };

  return {
    marginChange:   calculateChange(currentMetrics.avgMarginPercentage, previousMetrics.avgMarginPercentage),
    apvChange:      calculateChange(currentMetrics.totalAPV,            previousMetrics.totalAPV),
    tfiChange:      calculateChange(currentMetrics.avgTFI,              previousMetrics.avgTFI),
    accountsChange: calculateChange(currentMetrics.activeAccountCount,  previousMetrics.activeAccountCount),
  };
};