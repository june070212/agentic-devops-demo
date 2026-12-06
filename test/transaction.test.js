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

  it("should handle zero amounts and zero fees", () => {
    assert.strictEqual(calculateFee(0, 1.5), 0);
    assert.strictEqual(calculateFee(100, 0), 0);
  });

  it("should reject invalid inputs and overflowing fees", () => {
    for (const value of [-1, null, undefined, "100", NaN, Infinity, -Infinity]) {
      assert.throws(() => calculateFee(value, 1.5), RangeError);
      assert.throws(() => calculateFee(100, value), RangeError);
    }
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

  it("should group large amounts and honor an explicit zero fee", () => {
    const result = processTransaction("Alice", "Bob", 1000000, 0);
    assert.strictEqual(result.amount, "$1,000,000.00");
    assert.strictEqual(result.fee, "$0.00");
    assert.strictEqual(result.total, "$1,000,000.00");
    assert.strictEqual(new Date(result.timestamp).toISOString(), result.timestamp);
  });

  it("should reject invalid inputs and overflowing totals", () => {
    assert.throws(() => processTransaction("Alice", "Bob", "100"), RangeError);
    assert.throws(() => processTransaction("Alice", "Bob", 100, -1), RangeError);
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

  it("should handle an empty array", () => {
    assert.deepStrictEqual(getTransactionSummary([]), { count: 0, totalAmount: "$0.00" });
  });

  it("should group totals of at least one thousand", () => {
    assert.deepStrictEqual(getTransactionSummary([{ amount: 750 }, { amount: 500 }]), {
      count: 2,
      totalAmount: "$1,250.00",
    });
  });

  it("should reject malformed lists and records, including sparse arrays", () => {
    for (const value of [null, undefined, {}, "transactions"]) {
      assert.throws(() => getTransactionSummary(value), TypeError);
    }
    for (const value of [null, undefined, 100, "100", []]) {
      assert.throws(() => getTransactionSummary([value]), TypeError);
    }
    assert.throws(() => getTransactionSummary(new Array(1)), TypeError);
    assert.throws(() => getTransactionSummary([{}]), RangeError);
  });

  it("should reject invalid amounts and overflowing totals", () => {
    for (const amount of [-1, null, undefined, "100", NaN, Infinity, -Infinity]) {
      assert.throws(() => getTransactionSummary([{ amount }]), RangeError);
    }
    assert.throws(() => getTransactionSummary([
      { amount: Number.MAX_VALUE },
      { amount: Number.MAX_VALUE },
    ]), RangeError);
  });
});
