// banking-utils / test / transaction.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { calculateFee, processTransaction, getTransactionSummary } = require("../src/transaction");

describe("calculateFee", () => {
  it("should calculate a 1.5% fee", () => {
    const fee = calculateFee(100, 1.5);
    assert.strictEqual(fee, 1.5);
  });

  it("should calculate a 2% fee on $500", () => {
    const fee = calculateFee(500, 2);
    assert.strictEqual(fee, 10);
  });

  it("should handle zero amount and zero fee", () => {
    assert.strictEqual(calculateFee(0, 1.5), 0);
    assert.strictEqual(calculateFee(100, 0), 0);
  });

  it("should reject invalid amounts and percentages", () => {
    for (const value of [-1, null, undefined, "100", NaN, Infinity, -Infinity]) {
      assert.throws(() => calculateFee(value, 1.5), TypeError);
      assert.throws(() => calculateFee(100, value), TypeError);
    }
  });

  it("should reject fee overflow", () => {
    assert.throws(() => calculateFee(Number.MAX_VALUE, 200), RangeError);
  });
});

describe("processTransaction", () => {
  it("should process a transaction with the default 1.5% fee", () => {
    const result = processTransaction("Alice", "Bob", 100);
    assert.strictEqual(result.from, "Alice");
    assert.strictEqual(result.to, "Bob");
    assert.strictEqual(result.amount, "$100.00");
    assert.strictEqual(result.fee, "$1.50");
    assert.strictEqual(result.total, "$101.50");
  });

  it("should preserve custom fees, zero fees, and ISO timestamps", () => {
    const result = processTransaction("Alice", "Bob", 100, 2);
    assert.strictEqual(result.fee, "$2.00");
    assert.strictEqual(result.total, "$102.00");
    assert.strictEqual(new Date(result.timestamp).toISOString(), result.timestamp);
    assert.strictEqual(processTransaction("Alice", "Bob", 100, 0).total, "$100.00");
    assert.strictEqual(processTransaction("Alice", "Bob", 0).total, "$0.00");
  });

  it("should reject invalid inputs before formatting", () => {
    for (const value of [-1, null, undefined, "100", NaN, Infinity, -Infinity]) {
      assert.throws(() => processTransaction("Alice", "Bob", value), TypeError);
      if (value !== undefined) {
        assert.throws(() => processTransaction("Alice", "Bob", 100, value), TypeError);
      }
    }
    assert.strictEqual(processTransaction("Alice", "Bob", 100, undefined).fee, "$1.50");
  });

  it("should reject total overflow even when the fee is finite", () => {
    assert.throws(() => processTransaction("Alice", "Bob", Number.MAX_VALUE, 100), RangeError);
  });
});

describe("getTransactionSummary", () => {
  it("should summarise multiple transactions", () => {
    const txns = [
      { from: "Alice", to: "Bob", amount: 100 },
      { from: "Bob", to: "Carol", amount: 250 },
    ];
    const summary = getTransactionSummary(txns);
    assert.strictEqual(summary.count, 2);
    assert.strictEqual(summary.totalAmount, "$350.00");
  });

  it("should summarise empty arrays and zero amounts", () => {
    assert.deepStrictEqual(getTransactionSummary([]), { count: 0, totalAmount: "$0.00" });
    assert.deepStrictEqual(getTransactionSummary([{ amount: 0 }]), {
      count: 1,
      totalAmount: "$0.00",
    });
  });

  it("should reject non-array collections", () => {
    for (const value of [null, undefined, {}, "transactions", 1]) {
      assert.throws(() => getTransactionSummary(value), TypeError);
    }
  });

  it("should reject malformed records and sparse arrays", () => {
    for (const value of [null, undefined, {}, [], "record", 100]) {
      assert.throws(() => getTransactionSummary([value]), TypeError);
    }
    assert.throws(() => getTransactionSummary(new Array(1)), TypeError);
    for (const amount of [-1, null, undefined, "100", NaN, Infinity, -Infinity]) {
      assert.throws(() => getTransactionSummary([{ amount }]), TypeError);
    }
  });

  it("should reject accumulated total overflow", () => {
    assert.throws(() => getTransactionSummary([
      { amount: Number.MAX_VALUE },
      { amount: Number.MAX_VALUE },
    ]), RangeError);
  });
});
