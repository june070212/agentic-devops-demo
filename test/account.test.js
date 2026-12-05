// banking-utils / test / account.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  formatCurrency,
  calculateInterest,
  calculateCompoundInterest,
  getAccountSummary,
} = require("../src/account");
const utils = require("../src/utils");

// ──────────────────────────────────────────────
// These tests define the CORRECT behaviour.
// The current code has a bug in calculateInterest
// so several of these will FAIL until it is fixed.
// ──────────────────────────────────────────────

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
});

describe("calculateCompoundInterest", () => {
  it("should calculate compound interest for 2 years", () => {
    // $1 000 at 10 % for 2 years ≈ $210
    const result = calculateCompoundInterest(1000, 10, 2);
    assert.ok(Math.abs(result - 210) < 0.01);
  });
});

describe("getAccountSummary", () => {
  it("should return a formatted summary with correct interest", () => {
    const summary = getAccountSummary("Alice", 1000, 5);
    assert.strictEqual(summary.accountHolder, "Alice");
    assert.strictEqual(summary.balance, "$1000.00");
    assert.strictEqual(summary.annualInterest, "$50.00");
    assert.strictEqual(summary.projectedBalance, "$1050.00");
  });
});

describe("interest and currency validation", () => {
  it("supports zero values, fractional years, and negative rates", () => {
    assert.strictEqual(calculateInterest(1000, 0, 1), 0);
    assert.strictEqual(calculateInterest(0, 5, 1), 0);
    assert.strictEqual(calculateInterest(1000, 5, 0.5), 25);
    assert.strictEqual(calculateInterest(1000, -5, 1), -50);
    assert.strictEqual(calculateCompoundInterest(1000, 0, 2), 0);
    assert.strictEqual(calculateCompoundInterest(1000, 5, 0), 0);
    assert.strictEqual(calculateInterest(Number.MAX_VALUE, Number.MAX_VALUE, 0), 0);
    assert.strictEqual(calculateCompoundInterest(0, 100, 10000), 0);
  });

  for (const calculate of [calculateInterest, calculateCompoundInterest]) {
    it(`${calculate.name} rejects invalid inputs and non-finite results`, () => {
      for (const invalid of [undefined, null, "100", true, {}, NaN, Infinity, -Infinity]) {
        for (let index = 0; index < 3; index += 1) {
          const args = [1000, 5, 1];
          args[index] = invalid;
          assert.throws(() => calculate(...args), TypeError);
        }
      }
      assert.throws(() => calculate(-1, 5, 1), RangeError);
      assert.throws(() => calculate(1000, 5, -1), RangeError);
      assert.throws(() => calculate(Number.MAX_VALUE, 100, 2), RangeError);
    });
  }

  it("rejects invalid balances and overflowing projected balances", () => {
    assert.throws(() => getAccountSummary("Alice", "1000", 5), TypeError);
    assert.throws(() => getAccountSummary("Alice", -1, 5), RangeError);
    assert.throws(() => getAccountSummary("Alice", Number.MAX_VALUE, 100), RangeError);
  });

  it("uses the shared formatter and rejects non-finite values", () => {
    assert.strictEqual(formatCurrency, utils.formatCurrency);
    assert.strictEqual(formatCurrency(-5), "$-5.00");
    for (const invalid of [undefined, null, "100", true, {}, NaN, Infinity, -Infinity]) {
      assert.throws(() => formatCurrency(invalid), TypeError);
      assert.strictEqual(utils.validateAmount(invalid), false);
    }
    assert.strictEqual(utils.validateAmount(-1), false);
    assert.strictEqual(utils.validateAmount(0), true);
  });
});
