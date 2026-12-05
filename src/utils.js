// banking-utils / src / utils.js
// Shared utilities — currently unused because account.js and transaction.js
// each have their own copy of formatCurrency.  The agent should refactor the
// other modules to import from here instead.

/**
 * Format a numeric amount as a US-dollar string.
 * @param {number} amount
 * @returns {string} e.g. "$1,234.56" (simplified — no thousands separator)
 */
function formatCurrency(amount) {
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
