// banking-utils / src / account.js
// Account management module for a regulated banking application.

const { formatCurrency, validateAmount } = require("./utils");

function validateInterestInputs(principal, annualRate, years) {
  if (!validateAmount(principal)) {
    throw new RangeError("principal must be a non-negative finite number");
  }
  if (!Number.isFinite(annualRate)) {
    throw new TypeError("annualRate must be a finite number");
  }
  if (!validateAmount(years)) {
    throw new RangeError("years must be a non-negative finite number");
  }
}

function requireFiniteResult(value) {
  if (!Number.isFinite(value)) {
    throw new RangeError("Interest calculation must produce a finite result");
  }
  return value;
}

/**
 * Calculate simple interest on a principal amount.
 *
 * Formula: principal * (annualRate / 100) * years
 *
 * @param {number} principal  – the initial deposit (non-negative and finite)
 * @param {number} annualRate – finite annual interest rate (e.g. 5 for 5%)
 * @param {number} years      – number of years (non-negative and finite)
 * @returns {number} interest earned
 */
function calculateInterest(principal, annualRate, years) {
  validateInterestInputs(principal, annualRate, years);
  if (principal === 0 || annualRate === 0 || years === 0) return 0;
  return requireFiniteResult(principal * (annualRate / 100) * years);
}

/**
 * Calculate compound interest using the same input constraints as simple interest.
 */
function calculateCompoundInterest(principal, annualRate, years) {
  validateInterestInputs(principal, annualRate, years);
  if (principal === 0 || annualRate === 0 || years === 0) return 0;
  const rate = annualRate / 100;
  return requireFiniteResult(principal * Math.pow(1 + rate, years) - principal);
}

/**
 * Build a human-readable account summary.
 */
function getAccountSummary(name, balance, interestRate) {
  const interest = calculateInterest(balance, interestRate, 1);
  const total = requireFiniteResult(balance + interest);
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
