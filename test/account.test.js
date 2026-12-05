// banking-utils / test / account.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateInterest,
  calculateCompoundInterest,
  getAccountSummary,
} = require("../src/account");
const { formatCurrency, validateAmount } = require("../src/utils");

// These tests define the correct behaviour.

describe("calculateInterest", () => {
  it("should calculate simple interest correctly", () => {
    // $1 000 at 5 % for 1 year → $50
    const result = calculateInterest(1000, 5, 1);
    assert.strictEqual(result, 50);
  });

  it("should calculate interest for multiple years", () => {
    // $2 000 at 3 % for 4 years → $240
    const result = calculateInterest(2000, 3, 4);
    assert.strictEqual(result, 240);
  });

  it("should return 0 for 0 years", () => {
    const result = calculateInterest(1000, 5, 0);
    assert.strictEqual(result, 0);
  });

  it("should handle zero principal, zero rate, and fractional years", () => {
    assert.strictEqual(calculateInterest(0, 5, 1), 0);
    assert.strictEqual(calculateInterest(1000, 0, 1), 0);
    assert.strictEqual(calculateInterest(0, 0, 0), 0);
    assert.strictEqual(calculateInterest(1000, 5, 0.5), 25);
  });
});

describe("calculateCompoundInterest", () => {
  it("should calculate compound interest for 2 years", () => {
    // $1 000 at 10 % for 2 years ≈ $210
    const result = calculateCompoundInterest(1000, 10, 2);
    assert.ok(Math.abs(result - 210) < 0.01);
  });

  it("should handle zero inputs and fractional years", () => {
    assert.strictEqual(calculateCompoundInterest(0, 5, 1), 0);
    assert.strictEqual(calculateCompoundInterest(1000, 0, 1), 0);
    assert.strictEqual(calculateCompoundInterest(1000, 5, 0), 0);
    assert.ok(Math.abs(calculateCompoundInterest(1000, 21, 0.5) - 100) < 0.000001);
  });

  it("should reject non-real results", () => {
    assert.throws(() => calculateCompoundInterest(1000, -200, 0.5), RangeError);
  });
});

describe("interest input validation", () => {
  for (const calculate of [calculateInterest, calculateCompoundInterest]) {
    it(`${calculate.name} should reject invalid inputs`, () => {
      for (const value of [null, undefined, "100", NaN, Infinity, -Infinity]) {
        assert.throws(() => calculate(value, 5, 1), TypeError);
        assert.throws(() => calculate(1000, value, 1), TypeError);
        assert.throws(() => calculate(1000, 5, value), TypeError);
      }
      assert.throws(() => calculate(-1, 5, 1), TypeError);
      assert.throws(() => calculate(1000, 5, -1), TypeError);
    });

    it(`${calculate.name} should allow signed rates and reject overflow`, () => {
      assert.ok(Math.abs(calculate(1000, -5, 1) + 50) < 0.000001);
      assert.throws(() => calculate(Number.MAX_VALUE, 200, 2), RangeError);
      assert.strictEqual(calculate(Number.MAX_VALUE, 200, 0), 0);
    });
  }
});

describe("getAccountSummary", () => {
  it("should return a formatted summary with correct interest", () => {
    const summary = getAccountSummary("Alice", 1000, 5);
    assert.strictEqual(summary.accountHolder, "Alice");
    assert.strictEqual(summary.balance, "$1000.00");
    assert.strictEqual(summary.annualInterest, "$50.00");
    assert.strictEqual(summary.projectedBalance, "$1050.00");
  });

  it("should handle a zero rate", () => {
    const summary = getAccountSummary("Alice", 1000, 0);
    assert.strictEqual(summary.annualInterest, "$0.00");
    assert.strictEqual(summary.projectedBalance, "$1000.00");
  });

  it("should reject invalid inputs and projected balance overflow", () => {
    assert.throws(() => getAccountSummary("Alice", "1000", 5), TypeError);
    assert.throws(() => getAccountSummary("Alice", 1000, NaN), TypeError);
    assert.throws(() => getAccountSummary("Alice", Number.MAX_VALUE, 100), RangeError);
  });
});

describe("shared currency utilities", () => {
  it("should preserve formatting and share the existing exports", () => {
    assert.strictEqual(formatCurrency(1234.56), "$1234.56");
    assert.strictEqual(formatCurrency(0), "$0.00");
    assert.strictEqual(formatCurrency(-50), "$-50.00");
    assert.strictEqual(require("../src/account").formatCurrency, formatCurrency);
    assert.strictEqual(require("../src/transaction").formatCurrency, formatCurrency);
  });

  it("should reject invalid currency values", () => {
    for (const value of [null, undefined, "100", NaN, Infinity, -Infinity, {}, true]) {
      assert.throws(() => formatCurrency(value), TypeError);
    }
  });

  it("should validate non-negative finite amounts", () => {
    for (const value of [0, 1.5, Number.MAX_VALUE]) {
      assert.strictEqual(validateAmount(value), true);
    }
    for (const value of [-1, null, undefined, "100", NaN, Infinity, -Infinity]) {
      assert.strictEqual(validateAmount(value), false);
    }
  });
});
