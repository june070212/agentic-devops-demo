// banking-utils / src / account.js
// Account management module for a regulated banking application.

// BUG: formatCurrency is duplicated here — it also exists in utils.js and transaction.js.
// This violates DRY and makes maintenance harder.
function formatCurrency(amount) {
  return "$" + amount.toFixed(2);
}

/**
 * Calculate simple interest on a principal amount.
 *
 * Formula: principal * (annualRate / 100) * years
 *
 * @param {number} principal  – the initial deposit
 * @param {number} annualRate – annual interest rate (e.g. 5 for 5%)
 * @param {number} years      – number of years
 * @returns {number} interest earned
 */
function calculateInterest(principal, annualRate, years) {
  // BUG: divides instead of multiplying — produces wrong results.
  return principal / annualRate * years;
}

/**
 * Calculate compound interest.
 */
function calculateCompoundInterest(principal, annualRate, years) {
  const rate = annualRate / 100;
  return principal * Math.pow(1 + rate, years) - principal;
}

/**
 * Build a human-readable account summary.
 */
function getAccountSummary(name, balance, interestRate) {
  const interest = calculateInterest(balance, interestRate, 1);
  const total = balance + interest;
  return {
    accountHolder: name,
    balance: formatCurrency(balance),
    annualInterest: formatCurrency(interest),
    projectedBalance: formatCurrency(total),
  };
}

module.exports = {
  formatCurrency,
  calculateInterest,
  calculateCompoundInterest,
  getAccountSummary,
};
