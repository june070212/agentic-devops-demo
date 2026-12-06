// banking-utils / test / account.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateInterest,
  calculateCompoundInterest,
  getAccountSummary,
} = require("../src/account");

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

  it("should return 0 for a 0% interest rate", () => {
    const result = calculateInterest(1000, 0, 1);
    assert.strictEqual(result, 0);
  });

  it("should return 0 for a zero principal", () => {
    const result = calculateInterest(0, 5, 1);
    assert.strictEqual(result, 0);
  });

  it("should calculate interest for a fractional rate and year", () => {
    const result = calculateInterest(1000, 2.5, 0.5);
    assert.strictEqual(result, 12.5);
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
