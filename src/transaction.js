// banking-utils / src / transaction.js
// Transaction processing module.

const { formatCurrency, validateAmount } = require("./utils");

function assertAmount(amount, name = "amount") {
  if (!validateAmount(amount)) {
    if (typeof amount !== "number" || !Number.isFinite(amount)) {
      throw new TypeError(`${name} must be a finite number`);
    }
    throw new RangeError(`${name} must be non-negative`);
  }
}

/**
 * Calculate the transaction fee.
 * @param {number} amount     – transaction amount
 * @param {number} feePercent – fee as a percentage between 0 and 100
 * @returns {number} fee amount
 */
function calculateFee(amount, feePercent) {
  assertAmount(amount);
  assertAmount(feePercent, "feePercent");
  if (feePercent > 100) {
    throw new RangeError("feePercent must be between 0 and 100");
  }
  return amount * (feePercent / 100);
}

/**
 * Process a single transaction between two parties.
 */
function processTransaction(from, to, amount, feePercent = 1.5) {
  const fee = calculateFee(amount, feePercent);
  const total = amount + fee;
  if (!Number.isFinite(total)) {
    throw new RangeError("transaction total exceeds the finite numeric range");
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
 * Summarise a list of raw transaction records.
 * Round each amount to the nearest cent before summing; scaled ties round up.
 * Individual cent values and their sum must be safe integers.
 * @param {{ from: string, to: string, amount: number }[]} transactions
 */
function getTransactionSummary(transactions) {
  if (!Array.isArray(transactions)) {
    throw new TypeError("transactions must be an array");
  }
  let totalCents = 0;
  for (const transaction of transactions) {
    if (transaction === null || typeof transaction !== "object" || Array.isArray(transaction)) {
      throw new TypeError("each transaction must be a record with an amount");
    }
    assertAmount(transaction.amount, "transaction amount");
    const cents = Math.round(transaction.amount * 100);
    if (!Number.isSafeInteger(cents) || !Number.isSafeInteger(totalCents + cents)) {
      throw new RangeError("transaction summary exceeds the safe integer cent range");
    }
    totalCents += cents;
  }
  const dollars = Math.floor(totalCents / 100);
  const cents = String(totalCents % 100).padStart(2, "0");
  return {
    count: transactions.length,
    totalAmount: formatCurrency(dollars).slice(0, -2) + cents,
  };
}

module.exports = {
  formatCurrency,
  calculateFee,
  processTransaction,
  getTransactionSummary,
};
