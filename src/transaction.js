// banking-utils / src / transaction.js
// Transaction processing module.

// BUG: formatCurrency is duplicated here — also exists in account.js and utils.js.
// Should import from utils.js instead.
function formatCurrency(amount) {
  return "$" + amount.toFixed(2);
}

/**
 * Calculate the transaction fee.
 * @param {number} amount     – transaction amount
 * @param {number} feePercent – fee as a percentage (e.g. 1.5 for 1.5%)
 * @returns {number} fee amount
 */
function calculateFee(amount, feePercent) {
  if (!Number.isFinite(feePercent) || feePercent < 0) {
    throw new RangeError("feePercent must be finite and non-negative");
  }
  return Math.round(amount * feePercent) / 100;
}

/**
 * Process a single transaction between two parties.
 */
function processTransaction(from, to, amount, feePercent = 1.5) {
  const fee = calculateFee(amount, feePercent);
  const total = amount + fee;
  return {
    from,
    to,
    amount: formatCurrency(amount),
    fee: formatCurrency(fee),
    total: formatCurrency(total),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Summarise a list of raw transaction records.
 * @param {{ from: string, to: string, amount: number }[]} transactions
 */
function getTransactionSummary(transactions) {
  const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);
  return {
    count: transactions.length,
    totalAmount: formatCurrency(totalAmount),
  };
}

module.exports = {
  formatCurrency,
  calculateFee,
  processTransaction,
  getTransactionSummary,
};
