// banking-utils / src / account.js
// Account management module for a regulated banking application.

const { formatCurrency, validateAmount } = require("./utils");

function validateInterestInputs(principal, annualRate, years) {
  if (![principal, annualRate, years].every(validateAmount)) {
    throw new RangeError("principal, annualRate and years must be non-negative finite numbers");
  }
}

function checkResult(result) {
  if (!Number.isFinite(result)) {
    throw new RangeError("account calculation exceeds the supported numeric range");
  }
  return result;
}

// Keep intermediate products in range, even when the final result is much
// smaller or larger than an intermediate product in the original formula.
function scaledProduct(...factors) {
  if (factors.some((factor) => factor === 0)) return 0;
  let mantissa = 1;
  let exponent = 0;
  for (const factor of factors) {
    const power = Math.min(1023, Math.floor(Math.log2(factor)));
    mantissa *= factor / (2 ** power);
    exponent += power;
  }
  while (mantissa >= 2) {
    mantissa /= 2;
    exponent += 1;
  }
  // Math.log2 can round up for values immediately below a power of two.
  while (mantissa < 1) {
    mantissa *= 2;
    exponent -= 1;
  }
  if (exponent > 1023) return Infinity;
  if (exponent < -1074) {
    return (mantissa * (2 ** (exponent + 1074))) * Number.MIN_VALUE;
  }
  return mantissa * (2 ** exponent);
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
  if (principal === 0 || annualRate === 0 || years === 0) return 0;
  // At 100%, a single multiplication avoids extra rounding for subnormals.
  if (annualRate === 100) return checkResult(principal * years);
  const rate = annualRate / 100;
  const annualInterest = principal * rate;
  const result = annualInterest * years;
  if (Number.isFinite(result) && result > 0 &&
      rate >= 2 ** -1022 && annualInterest >= 2 ** -1022) return result;
  return checkResult(scaledProduct(principal, annualRate, years, 0.01));
}

/**
 * Calculate compound interest using non-negative finite inputs.
 */
function calculateCompoundInterest(principal, annualRate, years) {
  validateInterestInputs(principal, annualRate, years);
  if (principal === 0 || annualRate === 0 || years === 0) return 0;
  // One year of compound interest is exactly one year of simple interest.
  // Avoid logarithm and exponential rounding at the finite range boundary.
  if (years === 1) return calculateInterest(principal, annualRate, 1);
  const rate = annualRate / 100;
  const logGrowth = Math.log1p(rate);
  const exponent = rate < 2 ** -1022
    ? scaledProduct(annualRate, years, 0.01)
    : years * logGrowth;
  // For subnormal exponents, expm1(x) equals x to Number precision.
  // Multiply before scaling to avoid losing significant digits in x itself.
  if (exponent < 2 ** -1022) {
    return rate < 2 ** -1022
      ? calculateInterest(principal, annualRate, years)
      : checkResult(scaledProduct(principal, years, logGrowth));
  }
  const growth = Math.expm1(exponent);
  // A tiny principal can offset an overflowing growth factor. At this scale
  // subtracting one from the growth factor is below floating-point precision.
  if (!Number.isFinite(growth)) {
    return checkResult(Math.exp(Math.log(principal) + exponent));
  }
  return checkResult(principal * growth);
}

/**
 * Build a human-readable account summary.
 * Round the balance and earned interest to cents before adding them.
 */
function getAccountSummary(name, balance, interestRate) {
  const interest = calculateInterest(balance, interestRate, 1);
  checkResult(balance + interest);
  const formattedBalance = formatCurrency(balance);
  const formattedInterest = formatCurrency(interest);
  const totalCents = BigInt(formattedBalance.slice(1).replace(".", "")) +
    BigInt(formattedInterest.slice(1).replace(".", ""));
  return {
    accountHolder: name,
    balance: formattedBalance,
    annualInterest: formattedInterest,
    projectedBalance: "$" + (totalCents / 100n) + "." +
      (totalCents % 100n).toString().padStart(2, "0"),
  };
}

module.exports = {
  formatCurrency,
  calculateInterest,
  calculateCompoundInterest,
  getAccountSummary,
};
