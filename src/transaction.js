// banking-utils / src / transaction.js
// Transaction processing module.

const { formatCurrency, validateAmount } = require("./utils");
const { calculateInterest } = require("./account");

function checkAmount(amount, name) {
  if (!validateAmount(amount)) {
    throw new RangeError(`${name} must be a non-negative finite number`);
  }
  return amount;
}

function formatCents(cents) {
  return "$" + (cents / 100n) + "." + (cents % 100n).toString().padStart(2, "0");
}

// Every finite Number's decimal representation fits into units of 10^-324.
// BigInt accumulation preserves decimal ties without binary addition errors.
function decimalUnits(amount) {
  const [coefficient, exponent = "0"] = amount.toString().split("e");
  const [whole, fraction = ""] = coefficient.split(".");
  return BigInt(whole + fraction) * 10n ** BigInt(Number(exponent) - fraction.length + 324);
}

const MAX_UNITS = decimalUnits(Number.MAX_VALUE);
const UNITS_PER_CENT = 10n ** 322n;

/**
 * Calculate the transaction fee.
 * @param {number} amount     – non-negative finite transaction amount
 * @param {number} feePercent – non-negative finite percentage (e.g. 1.5 for 1.5%)
 * @returns {number} fee amount
 */
function calculateFee(amount, feePercent) {
  checkAmount(amount, "amount");
  checkAmount(feePercent, "feePercent");
  // A fee is the same percentage product as one year of simple interest.
  // Reuse its range-safe calculation so tiny percentages are not lost.
  return calculateInterest(amount, feePercent, 1);
}

/**
 * Process a single transaction between two parties.
 * Round the amount and fee to cents before calculating the total.
 */
function processTransaction(from, to, amount, feePercent = 1.5) {
  for (const [name, party] of [["from", from], ["to", to]]) {
    if (typeof party !== "string" || party.trim() === "") {
      throw new TypeError(`${name} must be a non-empty, non-blank string`);
    }
  }
  if (from.trim() === to.trim()) {
    throw new RangeError("from and to must be different parties");
  }
  const fee = calculateFee(amount, feePercent);
  checkAmount(amount + fee, "total");
  const formattedAmount = formatCurrency(amount);
  const formattedFee = formatCurrency(fee);
  const totalCents = BigInt(formattedAmount.slice(1).replace(".", "")) +
    BigInt(formattedFee.slice(1).replace(".", ""));
  return {
    from,
    to,
    amount: formattedAmount,
    fee: formattedFee,
    total: formatCents(totalCents),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Summarise a list of raw transaction records, rounding only the aggregate.
 * @param {{ from: string, to: string, amount: number }[]} transactions
 */
function getTransactionSummary(transactions) {
  if (!Array.isArray(transactions)) {
    throw new TypeError("transactions must be an array");
  }
  let totalUnits = 0n;
  for (const transaction of transactions) {
    if (transaction === null || typeof transaction !== "object" || Array.isArray(transaction)) {
      throw new TypeError("each transaction must be a record");
    }
    const amount = checkAmount(transaction.amount, "transaction amount");
    totalUnits += decimalUnits(amount);
    if (totalUnits > MAX_UNITS) {
      throw new RangeError("total amount exceeds the supported numeric range");
    }
  }
  const totalCents = (totalUnits + UNITS_PER_CENT / 2n) / UNITS_PER_CENT;
  return {
    count: transactions.length,
    totalAmount: formatCents(totalCents),
  };
}

module.exports = {
  formatCurrency,
  calculateFee,
  processTransaction,
  getTransactionSummary,
};
