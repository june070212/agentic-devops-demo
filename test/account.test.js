// banking-utils / test / account.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateInterest,
  calculateCompoundInterest,
  getAccountSummary,
} = require("../src/account");

// These tests define the expected account calculation behaviour.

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

  it("should return 0 for a 0% interest rate", () => {
    assert.strictEqual(calculateInterest(1000, 0, 1), 0);
    assert.strictEqual(calculateInterest(1000, 0, 0), 0);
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

  it("should leave the projected balance unchanged at 0% interest", () => {
    const summary = getAccountSummary("Alice", 1000, 0);
    assert.strictEqual(summary.annualInterest, "$0.00");
    assert.strictEqual(summary.projectedBalance, "$1000.00");
  });

  it("rejects invalid balances before addition", () => {
    for (const balance of ["1000", null, undefined, NaN, Infinity, -1]) {
      assert.throws(() => getAccountSummary("Alice", balance, 5), RangeError);
    }
  });

  it("rejects projected balance overflow", () => {
    assert.throws(() => getAccountSummary("Alice", Number.MAX_VALUE, 100), RangeError);
  });
});

describe("interest input validation", () => {
  for (const calculate of [calculateInterest, calculateCompoundInterest]) {
    it(`${calculate.name} rejects invalid inputs in every position`, () => {
      for (const invalid of ["5", null, undefined, NaN, Infinity, -Infinity, -1]) {
        for (let index = 0; index < 3; index += 1) {
          const args = [1000, 5, 1];
          args[index] = invalid;
          assert.throws(() => calculate(...args), RangeError);
        }
      }
    });

    it(`${calculate.name} rejects overflow`, () => {
      assert.throws(() => calculate(Number.MAX_VALUE, 100, 2), RangeError);
    });

    it(`${calculate.name} preserves zero cases with large finite inputs`, () => {
      assert.strictEqual(calculate(0, Number.MAX_VALUE, Number.MAX_VALUE), 0);
      assert.strictEqual(calculate(Number.MAX_VALUE, 0, Number.MAX_VALUE), 0);
      assert.strictEqual(calculate(Number.MAX_VALUE, Number.MAX_VALUE, 0), 0);
    });
  }
});
