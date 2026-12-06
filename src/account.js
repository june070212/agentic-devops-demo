// banking-utils / src / account.js
// Account management module for a regulated banking application.

const { formatCurrency, validateAmount } = require("./utils");

function validateInterestInputs(principal, annualRate, years) {
  if (!validateAmount(principal)) {
    throw new RangeError("principal must be a non-negative finite number");
  }
  if (typeof annualRate !== "number" || !Number.isFinite(annualRate)) {
    throw new TypeError("annualRate must be a finite number");
  }
  if (!validateAmount(years)) {
    throw new RangeError("years must be a non-negative finite number");
  }
}

function finiteResult(value) {
  if (!Number.isFinite(value)) {
    throw new RangeError("calculation result must be finite");
  }
  return value;
}

/**
 * Calculate simple interest on a principal amount.
 * Principal and years must be non-negative; finite negative rates are allowed.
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
  if (principal === 0 || annualRate === 0 || years === 0) return 0;
  return finiteResult(principal * (annualRate / 100) * years);
}

/**
 * Calculate compound interest using the same input rules as simple interest.
 * Non-real or non-finite results are rejected.
 */
function calculateCompoundInterest(principal, annualRate, years) {
  validateInterestInputs(principal, annualRate, years);
  if (principal === 0 || annualRate === 0 || years === 0) return 0;
  const rate = annualRate / 100;
  return finiteResult(principal * Math.pow(1 + rate, years) - principal);
}

/**
 * Build a human-readable account summary.
 */
function getAccountSummary(name, balance, interestRate) {
  const interest = calculateInterest(balance, interestRate, 1);
  const total = finiteResult(balance + interest);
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
