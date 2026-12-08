// banking-utils / test / account.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateInterest,
  calculateCompoundInterest,
  getAccountSummary,
} = require("../src/account");

// These tests define the expected account calculation behaviour.

function assertClose(actual, expected) {
  assert.ok(Math.abs(actual / expected - 1) < 1e-12, `${actual} should approximate ${expected}`);
}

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

  it("preserves finite results despite intermediate overflow or underflow", () => {
    assertClose(calculateInterest(1e308, 200, 0.5), 1e308);
    assertClose(calculateInterest(1e-300, 1e-100, 1e300), 1e-102);
    assertClose(calculateInterest(1e308, Number.MIN_VALUE, 100), 1e308 * Number.MIN_VALUE);
    assertClose(calculateInterest(Number.MIN_VALUE, 150, 1e308), Number.MIN_VALUE * 1e308 * 1.5);
  });
});

describe("calculateCompoundInterest", () => {
  it("should calculate compound interest for 2 years", () => {
    // $1 000 at 10 % for 2 years ≈ $210
    const result = calculateCompoundInterest(1000, 10, 2);
    assert.ok(Math.abs(result - 210) < 0.01);
  });

  it("preserves small rates instead of rounding the growth factor to one", () => {
    assertClose(calculateCompoundInterest(1e16, 1e-14, 1), 1);
  });

  it("allows finite interest even when principal plus interest would overflow", () => {
    assert.strictEqual(calculateCompoundInterest(Number.MAX_VALUE, 100, 1), Number.MAX_VALUE);
  });

  it("allows a tiny principal to offset an overflowing growth factor", () => {
    assertClose(calculateCompoundInterest(1e-308, 100, 1024), 1.7976931348623157);
  });

  it("preserves representable results with subnormal rates", () => {
    assertClose(calculateCompoundInterest(1e308, Number.MIN_VALUE, 100), 1e308 * Number.MIN_VALUE);
    assertClose(calculateCompoundInterest(1e308, Number.MIN_VALUE, 150), 1e308 * Number.MIN_VALUE * 1.5);
  });

  it("preserves significant digits for subnormal durations", () => {
    assertClose(calculateCompoundInterest(1e308, 100, Number.MIN_VALUE),
      1e308 * Number.MIN_VALUE * Math.log(2));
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

  it("adds rounded balance and interest so displayed amounts reconcile", () => {
    const summary = getAccountSummary("Alice", 0.015, 100);
    assert.strictEqual(summary.balance, "$0.02");
    assert.strictEqual(summary.annualInterest, "$0.02");
    assert.strictEqual(summary.projectedBalance, "$0.04");
  });

  it("retains earned cents when the balance exceeds safe integer cents", () => {
    const summary = getAccountSummary("Alice", 1e15, 1e-15);
    assert.strictEqual(summary.annualInterest, "$0.01");
    assert.strictEqual(summary.projectedBalance, "$1000000000000000.01");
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
