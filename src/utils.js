// banking-utils / src / utils.js
// Shared currency formatting and amount validation utilities.

/**
 * Format a finite numeric amount as a US-dollar string. Negative values are allowed.
 * @param {number} amount
 * @returns {string} e.g. "$1234.56" (no thousands separator)
 */
function formatCurrency(amount) {
  if (!Number.isFinite(amount)) {
    throw new TypeError("amount must be a finite number");
  }
  return "$" + amount.toFixed(2);
}

/**
 * Validate that an amount is a non-negative finite number.
 * @param {number} amount
 * @returns {boolean}
 */
function validateAmount(amount) {
  return Number.isFinite(amount) && amount >= 0;
}

module.exports = { formatCurrency, validateAmount };
