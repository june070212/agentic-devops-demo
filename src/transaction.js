// banking-utils / src / transaction.js
// Transaction processing module.

const { formatCurrency, validateAmount } = require("./utils");

/**
 * Calculate the transaction fee.
 * @param {number} amount     – non-negative finite transaction amount
 * @param {number} feePercent – non-negative finite percentage (e.g. 1.5 for 1.5%)
 * @returns {number} fee amount
 */
function calculateFee(amount, feePercent) {
  if (!validateAmount(amount) || !validateAmount(feePercent)) {
    throw new TypeError("Amount and fee percentage must be non-negative finite numbers");
  }
  const fee = amount * (feePercent / 100);
  if (!Number.isFinite(fee)) {
    throw new RangeError("Fee must be finite");
  }
  return fee;
}

/**
 * Process a single transaction between two parties.
 */
function processTransaction(from, to, amount, feePercent = 1.5) {
  const fee = calculateFee(amount, feePercent);
  const total = amount + fee;
  if (!Number.isFinite(total)) {
    throw new RangeError("Transaction total must be finite");
  }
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
 * Summarise a list of raw transaction records with non-negative finite amounts.
 * @param {{ from: string, to: string, amount: number }[]} transactions
 */
function getTransactionSummary(transactions) {
  if (!Array.isArray(transactions)) {
    throw new TypeError("Transactions must be an array");
  }
  let totalAmount = 0;
  for (const transaction of transactions) {
    if (transaction === null || typeof transaction !== "object" ||
        Array.isArray(transaction) || !validateAmount(transaction.amount)) {
      throw new TypeError("Each transaction must be a record with a non-negative finite amount");
    }
    totalAmount += transaction.amount;
    if (!Number.isFinite(totalAmount)) {
      throw new RangeError("Transaction summary total must be finite");
    }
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
