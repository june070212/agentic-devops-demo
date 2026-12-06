// banking-utils / src / transaction.js
// Transaction processing module.

const { formatCurrency, validateAmount } = require("./utils");

function requireAmount(value, name) {
  if (!validateAmount(value)) {
    throw new RangeError(name + " must be a non-negative finite number");
  }
  return value;
}

/**
 * Calculate the transaction fee. Inputs must be non-negative finite numbers.
 * @param {number} amount     – transaction amount
 * @param {number} feePercent – fee as a percentage (e.g. 1.5 for 1.5%)
 * @returns {number} fee amount
 */
function calculateFee(amount, feePercent) {
  requireAmount(amount, "amount");
  requireAmount(feePercent, "feePercent");
  return requireAmount(amount * (feePercent / 100), "fee");
}

/**
 * Process a single transaction between two parties.
 */
function processTransaction(from, to, amount, feePercent = 1.5) {
  const fee = calculateFee(amount, feePercent);
  const total = requireAmount(amount + fee, "total");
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
  if (!Array.isArray(transactions)) {
    throw new TypeError("transactions must be an array");
  }
  let totalAmount = 0;
  for (const transaction of transactions) {
    if (transaction === null || typeof transaction !== "object" || Array.isArray(transaction)) {
      throw new TypeError("each transaction must be a record");
    }
    const amount = requireAmount(transaction.amount, "transaction amount");
    totalAmount = requireAmount(totalAmount + amount, "totalAmount");
  }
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
