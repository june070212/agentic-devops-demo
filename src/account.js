// banking-utils / src / account.js
// Account management module for a regulated banking application.

const { formatCurrency, validateAmount } = require("./utils");

function validateInterestInputs(principal, annualRate, years) {
  if (!validateAmount(principal) || !validateAmount(years)) {
    throw new TypeError("Principal and years must be non-negative finite numbers");
  }
  if (typeof annualRate !== "number" || !Number.isFinite(annualRate)) {
    throw new TypeError("Annual rate must be a finite number");
  }
}

/**
 * Calculate simple interest on a principal amount.
 *
 * Formula: principal * (annualRate / 100) * years
 *
 * @param {number} principal  – the non-negative initial deposit
 * @param {number} annualRate – annual interest rate (e.g. 5 for 5%)
 * @param {number} years      – non-negative number of years
 * @returns {number} interest earned
 */
function calculateInterest(principal, annualRate, years) {
  validateInterestInputs(principal, annualRate, years);
  if (principal === 0 || annualRate === 0 || years === 0) return 0;
  const interest = principal * (annualRate / 100) * years;
  if (!Number.isFinite(interest)) {
    throw new RangeError("Interest must be finite");
  }
  return interest;
}

/**
 * Calculate compound interest using the same input contract as simple interest.
 */
function calculateCompoundInterest(principal, annualRate, years) {
  validateInterestInputs(principal, annualRate, years);
  if (principal === 0 || annualRate === 0 || years === 0) return 0;
  const rate = annualRate / 100;
  const interest = principal * Math.pow(1 + rate, years) - principal;
  if (!Number.isFinite(interest)) {
    throw new RangeError("Compound interest must be finite");
  }
  return interest;
}

/**
 * Build a human-readable account summary.
 */
function getAccountSummary(name, balance, interestRate) {
  const interest = calculateInterest(balance, interestRate, 1);
  const total = balance + interest;
  if (!Number.isFinite(total)) {
    throw new RangeError("Projected balance must be finite");
  }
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
