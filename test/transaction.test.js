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

  it("should reject invalid amounts", () => {
    for (const amount of [NaN, Infinity, -Infinity, "100", null, undefined]) {
      assert.throws(() => calculateFee(amount, 1.5), TypeError);
    }
    assert.throws(() => calculateFee(-500, 1.5), RangeError);
  });

  it("should reject invalid fee percentages", () => {
    for (const feePercent of [NaN, Infinity, -Infinity, "1.5", null, undefined]) {
      assert.throws(() => calculateFee(100, feePercent), TypeError);
    }
    for (const feePercent of [-1, 101]) {
      assert.throws(() => calculateFee(100, feePercent), RangeError);
    }
  });

  it("should accept zero and the percentage boundaries", () => {
    assert.strictEqual(calculateFee(0, 0), 0);
    assert.strictEqual(calculateFee(100, 100), 100);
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

  it("should reject invalid amounts and fee percentages", () => {
    for (const amount of [NaN, Infinity, -Infinity, "100", null, undefined]) {
      assert.throws(() => processTransaction("Alice", "Bob", amount), TypeError);
    }
    assert.throws(() => processTransaction("Alice", "Bob", -500), RangeError);
    for (const feePercent of [NaN, Infinity, -Infinity, "1.5", null]) {
      assert.throws(() => processTransaction("Alice", "Bob", 100, feePercent), TypeError);
    }
    for (const feePercent of [-1, 101]) {
      assert.throws(() => processTransaction("Alice", "Bob", 100, feePercent), RangeError);
    }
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

  it("should sum each transaction in cents", () => {
    const txns = [{ amount: 0.1 }, { amount: 0.2 }, { amount: 0.005 }, { amount: 0.005 }];
    assert.deepStrictEqual(getTransactionSummary(txns), { count: 4, totalAmount: "$0.32" });
    assert.deepStrictEqual(getTransactionSummary([]), { count: 0, totalAmount: "$0.00" });
  });

  it("should reject invalid transaction amounts", () => {
    for (const amount of [NaN, Infinity, -Infinity, "100", null, undefined]) {
      assert.throws(() => getTransactionSummary([{ amount }]), TypeError);
    }
    assert.throws(() => getTransactionSummary([{ amount: -1 }]), RangeError);
  });
});
