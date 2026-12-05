// banking-utils / src / account.js
// Account management module for a regulated banking application.

const { formatCurrency, validateAmount } = require("./utils");

function validateInterestInputs(principal, annualRate, years) {
  for (const [name, value] of Object.entries({ principal, annualRate, years })) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError(`${name} must be a finite number`);
    }
  }
  if (!validateAmount(principal)) {
    throw new RangeError("principal must be non-negative");
  }
  if (years < 0) {
    throw new RangeError("years must be non-negative");
  }
}

function checkFiniteResult(value) {
  if (!Number.isFinite(value)) {
    throw new RangeError("account calculation exceeds the finite numeric range");
  }
  return value;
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
  validateInterestInputs(principal, annualRate, years);
  if (principal === 0 || annualRate === 0 || years === 0) {
    return 0;
  }
  return checkFiniteResult(principal * (annualRate / 100) * years);
}

/**
 * Calculate compound interest.
 */
function calculateCompoundInterest(principal, annualRate, years) {
  validateInterestInputs(principal, annualRate, years);
  if (principal === 0 || annualRate === 0 || years === 0) {
    return 0;
  }
  const rate = annualRate / 100;
  return checkFiniteResult(principal * Math.pow(1 + rate, years) - principal);
}

/**
 * Build a human-readable account summary.
 */
function getAccountSummary(name, balance, interestRate) {
  const interest = calculateInterest(balance, interestRate, 1);
  const total = checkFiniteResult(balance + interest);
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
