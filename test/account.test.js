// banking-utils / test / account.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateInterest,
  calculateCompoundInterest,
  getAccountSummary,
} = require("../src/account");
const { formatCurrency, validateAmount } = require("../src/utils");

 describe("calculateInterest", () => {
  it("should calculate simple interest correctly", () => {
    const result = calculateInterest(1000, 5, 1);
    assert.strictEqual(result, 50);
  });

  it("should calculate interest for multiple years", () => {
    const result = calculateInterest(2000, 3, 4);
    assert.strictEqual(result, 240);
  });

  it("should return 0 for 0 years", () => {
    const result = calculateInterest(1000, 5, 0);
    assert.strictEqual(result, 0);
  });

  it("should handle zero rates, zero principal, fractional terms and negative rates", () => {
    assert.strictEqual(calculateInterest(1000, 0, 1), 0);
    assert.strictEqual(calculateInterest(0, 5, 1), 0);
    assert.strictEqual(calculateInterest(1000, 5, 0.5), 25);
    assert.strictEqual(calculateInterest(1000, -5, 1), -50);
  });
});

describe("calculateCompoundInterest", () => {
  it("should calculate compound interest for 2 years", () => {
    const result = calculateCompoundInterest(1000, 10, 2);
    assert.ok(Math.abs(result - 210) < 0.01);
  });

  it("should handle zero inputs and negative rates", () => {
    assert.strictEqual(calculateCompoundInterest(1000, 0, 2), 0);
    assert.strictEqual(calculateCompoundInterest(0, 5, 2), 0);
    assert.strictEqual(calculateCompoundInterest(1000, 5, 0), 0);
    assert.strictEqual(calculateCompoundInterest(1000, -5, 1), -50);
  });

  it("should reject non-real results", () => {
    assert.throws(() => calculateCompoundInterest(1000, -200, 0.5), RangeError);
  });
});

describe("interest validation", () => {
  for (const calculate of [calculateInterest, calculateCompoundInterest]) {
    it(`${calculate.name} should reject invalid inputs and overflow`, () => {
      for (const value of [null, undefined, "100", NaN, Infinity, -Infinity]) {
        assert.throws(() => calculate(value, 5, 1), RangeError);
        assert.throws(() => calculate(1000, value, 1), TypeError);
        assert.throws(() => calculate(1000, 5, value), RangeError);
      }
      assert.throws(() => calculate(-1, 5, 1), RangeError);
      assert.throws(() => calculate(1000, 5, -1), RangeError);
      assert.throws(() => calculate(Number.MAX_VALUE, 200, 2), RangeError);
    });
  }
});

describe("getAccountSummary", () => {
  it("should return a formatted summary with correct interest", () => {
    const summary = getAccountSummary("Alice", 1000, 5);
    assert.strictEqual(summary.accountHolder, "Alice");
    assert.strictEqual(summary.balance, "$1,000.00");
    assert.strictEqual(summary.annualInterest, "$50.00");
    assert.strictEqual(summary.projectedBalance, "$1,050.00");
  });

  it("should reject invalid balances and overflowing projected balances", () => {
    assert.throws(() => getAccountSummary("Alice", "1000", 5), RangeError);
    assert.throws(() => getAccountSummary("Alice", Number.MAX_VALUE, 100), RangeError);
  });
});

describe("formatCurrency", () => {
  it("should group thousands and always show two decimal places", () => {
    assert.strictEqual(formatCurrency(1234.56), "$1,234.56");
    assert.strictEqual(formatCurrency(1000000), "$1,000,000.00");
    assert.strictEqual(formatCurrency(5), "$5.00");
    assert.strictEqual(formatCurrency(0), "$0.00");
    assert.strictEqual(formatCurrency(-1234.56), "$-1,234.56");
    assert.strictEqual(formatCurrency(1234.567), "$1,234.57");
  });

  it("should reject non-numeric and non-finite values", () => {
    for (const value of [null, undefined, "5", {}, NaN, Infinity, -Infinity]) {
      assert.throws(() => formatCurrency(value), TypeError);
    }
  });

  it("should be shared by both public modules", () => {
    assert.strictEqual(require("../src/account").formatCurrency, formatCurrency);
    assert.strictEqual(require("../src/transaction").formatCurrency, formatCurrency);
  });
});

describe("validateAmount", () => {
  it("should accept only non-negative finite numbers", () => {
    for (const value of [0, 5, 1234.56, Number.MAX_VALUE]) {
      assert.strictEqual(validateAmount(value), true);
    }
    for (const value of [-1, null, undefined, "5", NaN, Infinity, -Infinity]) {
      assert.strictEqual(validateAmount(value), false);
    }
  });
});
