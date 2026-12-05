// banking-utils / test / transaction.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { calculateFee, processTransaction, getTransactionSummary } = require("../src/transaction");

const invalidAmounts = [-1, null, undefined, "100", NaN, Infinity, -Infinity, {}, true];

describe("calculateFee", () => {
  it("should calculate a 1.5% fee", () => {
    const fee = calculateFee(100, 1.5);
    assert.strictEqual(fee, 1.5);
  });

  it("should calculate a 2% fee on $500", () => {
    const fee = calculateFee(500, 2);
    assert.strictEqual(fee, 10);
  });

  it("should support zero amounts and zero fees", () => {
    assert.strictEqual(calculateFee(0, 1.5), 0);
    assert.strictEqual(calculateFee(100, 0), 0);
  });

  it("should reject invalid amounts and fee percentages", () => {
    for (const value of invalidAmounts) {
      assert.throws(() => calculateFee(value, 1.5), /amount must/);
      assert.throws(() => calculateFee(100, value), /feePercent must/);
    }
  });

  it("should reject overflowing fees", () => {
    assert.throws(() => calculateFee(Number.MAX_VALUE, 200), /fee must/);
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
    assert.strictEqual(new Date(result.timestamp).toISOString(), result.timestamp);
  });

  it("should preserve explicit zero and custom fee percentages", () => {
    assert.strictEqual(processTransaction("Alice", "Bob", 100, 0).total, "$100.00");
    assert.strictEqual(processTransaction("Alice", "Bob", 100, 2).total, "$102.00");
    assert.strictEqual(processTransaction("Alice", "Bob", 0).total, "$0.00");
  });

  it("should reject invalid inputs before formatting", () => {
    for (const value of invalidAmounts) {
      assert.throws(() => processTransaction("Alice", "Bob", value), /amount must/);
      if (value !== undefined) {
        assert.throws(() => processTransaction("Alice", "Bob", 100, value), /feePercent must/);
      }
    }
    assert.strictEqual(processTransaction("Alice", "Bob", 100, undefined).fee, "$1.50");
  });

  it("should reject overflowing totals", () => {
    assert.throws(() => processTransaction("Alice", "Bob", Number.MAX_VALUE, 100), /total must/);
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

  it("should summarise an empty array", () => {
    assert.deepStrictEqual(getTransactionSummary([]), { count: 0, totalAmount: "$0.00" });
  });

  it("should reject non-array inputs", () => {
    for (const value of [null, undefined, {}, "transactions", 1]) {
      assert.throws(() => getTransactionSummary(value), /transactions must be an array/);
    }
  });

  it("should reject malformed records and sparse arrays", () => {
    for (const value of [null, undefined, [], "transaction", 1]) {
      assert.throws(() => getTransactionSummary([value]), /Each transaction must be a record/);
    }
    assert.throws(() => getTransactionSummary(new Array(1)), /Each transaction must be a record/);
    assert.throws(() => getTransactionSummary([{}]), /transaction amount must/);
  });

  it("should reject invalid record amounts", () => {
    for (const amount of invalidAmounts) {
      assert.throws(() => getTransactionSummary([{ amount }]), /transaction amount must/);
    }
  });

  it("should reject overflowing totals", () => {
    assert.throws(() => getTransactionSummary([
      { amount: Number.MAX_VALUE },
      { amount: Number.MAX_VALUE },
    ]), /totalAmount must/);
  });
});
