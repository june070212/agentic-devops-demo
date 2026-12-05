// banking-utils / src / transaction.js
// Transaction processing module.

const { formatCurrency, validateAmount } = require("./utils");

function assertValidAmount(value, name) {
  if (!validateAmount(value)) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError(`${name} must be a finite number`);
    }
    throw new RangeError(`${name} must be non-negative`);
  }
}

/**
 * Calculate the transaction fee.
 * @param {number} amount     – transaction amount
 * @param {number} feePercent – fee as a percentage (e.g. 1.5 for 1.5%)
 * @returns {number} fee amount
 */
function calculateFee(amount, feePercent) {
  assertValidAmount(amount, "amount");
  assertValidAmount(feePercent, "feePercent");
  if (feePercent > 100) {
    throw new RangeError("feePercent must not exceed 100");
  }
  return amount * (feePercent / 100);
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
  const totalCents = transactions.reduce((sum, t) => {
    assertValidAmount(t.amount, "amount");
    return sum + Math.round(t.amount * 100);
  }, 0);
  return {
    count: transactions.length,
    totalAmount: formatCurrency(totalCents / 100),
  };
}

module.exports = {
  formatCurrency,
  calculateFee,
  processTransaction,
  getTransactionSummary,
};
