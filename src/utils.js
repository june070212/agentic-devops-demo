// banking-utils / src / utils.js
// Shared formatting and amount-validation utilities.

const currencyFormatter = new Intl.NumberFormat("en-US", {
  useGrouping: true,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format a finite numeric amount as a US-dollar string.
 * @param {number} amount
 * @returns {string} e.g. "$1,234.56"
 */
function formatCurrency(amount) {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw new TypeError("amount must be a finite number");
  }
  return "$" + currencyFormatter.format(amount);
}

/**
 * Validate that an amount is a non-negative finite number.
 * @param {number} amount
 * @returns {boolean}
 */
function validateAmount(amount) {
  return typeof amount === "number" && amount >= 0 && Number.isFinite(amount);
}

module.exports = { formatCurrency, validateAmount };
