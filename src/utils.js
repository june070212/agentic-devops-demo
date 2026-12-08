// banking-utils / src / utils.js
// Shared currency formatting and amount validation.

/**
 * Format a finite numeric amount as a US-dollar string, without grouping.
 * Round the number's decimal representation to cents, half away from zero.
 * @param {number} amount
 * @returns {string} e.g. "$1234.56"
 */
function formatCurrency(amount) {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw new TypeError("amount must be a finite number");
  }

  // Scale decimal digits rather than multiplying a binary float by 100.
  const [coefficient, exponent = "0"] = Math.abs(amount).toString().split("e");
  const [whole, fraction = ""] = coefficient.split(".");
  const digits = BigInt(whole + fraction);
  const shift = Number(exponent) - fraction.length + 2;
  let cents;
  if (shift >= 0) {
    cents = digits * 10n ** BigInt(shift);
  } else {
    const divisor = 10n ** BigInt(-shift);
    cents = digits / divisor;
    if ((digits % divisor) * 2n >= divisor) cents += 1n;
  }
  const sign = amount < 0 && cents !== 0n ? "-" : "";
  return "$" + sign + (cents / 100n) + "." + (cents % 100n).toString().padStart(2, "0");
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
	// demo(seed): tab-indented line, npm run lint must fail
