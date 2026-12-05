// banking-utils / src / utils.js
// Shared utilities for account and transaction modules.

/**
 * Format a finite numeric amount as a US-dollar string. Signed amounts are allowed.
 * @param {number} amount
 * @returns {string} e.g. "$1234.56" (no thousands separator)
 */
function formatCurrency(amount) {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw new TypeError("Currency amount must be a finite number");
  }
  return "$" + amount.toFixed(2);
}

/**
 * Validate that an amount is a non-negative finite number.
 * @param {number} amount
 * @returns {boolean}
 */
function validateAmount(amount) {
  return typeof amount === "number" && amount >= 0 && isFinite(amount);
}

module.exports = { formatCurrency, validateAmount };
