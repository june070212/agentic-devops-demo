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

  it("should round fees to the nearest cent", () => {
    assert.strictEqual(calculateFee(10.05, 1.5), 0.15);
    assert.strictEqual(calculateFee(10.05, 1.6), 0.16);
    assert.strictEqual(calculateFee(1, 0.5), 0.01);
  });

  it("should allow a zero fee percent", () => {
    assert.strictEqual(calculateFee(100, 0), 0);
  });

  it("should reject negative or non-finite fee percentages", () => {
    for (const feePercent of [-2, -0.01, NaN, Infinity, -Infinity]) {
      assert.throws(() => calculateFee(100, feePercent), RangeError);
    }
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

  it("should use the rounded fee when calculating the total", () => {
    const result = processTransaction("Alice", "Bob", 10.004, 1.54);
    assert.strictEqual(result.fee, "$0.15");
    assert.strictEqual(result.total, "$10.15");
  });

  it("should reject an invalid fee percent", () => {
    assert.throws(() => processTransaction("Alice", "Bob", 100, -2), RangeError);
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
});
