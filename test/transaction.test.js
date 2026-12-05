// banking-utils / test / transaction.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { formatCurrency, calculateFee, processTransaction, getTransactionSummary } = require("../src/transaction");
const utils = require("../src/utils");

const invalidNumbers = [undefined, null, "100", true, {}, NaN, Infinity, -Infinity];

describe("calculateFee", () => {
  it("should calculate a 1.5% fee", () => {
    const fee = calculateFee(100, 1.5);
    assert.strictEqual(fee, 1.5);
  });

  it("should calculate a 2% fee on $500", () => {
    const fee = calculateFee(500, 2);
    assert.strictEqual(fee, 10);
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

describe("transaction validation and rounding", () => {
  it("accepts zero amounts, percentage boundaries, and the default fee", () => {
    assert.strictEqual(calculateFee(0, 1.5), 0);
    assert.strictEqual(calculateFee(100, 0), 0);
    assert.strictEqual(calculateFee(100, 100), 100);
    assert.strictEqual(processTransaction("Alice", "Bob", 100, undefined).fee, "$1.50");
    assert.strictEqual(processTransaction("Alice", "Bob", 100, 100).total, "$200.00");
    assert.strictEqual(formatCurrency, utils.formatCurrency);
  });

  it("rejects invalid amounts and fee percentages", () => {
    for (const value of invalidNumbers) {
      assert.throws(() => calculateFee(value, 1.5), TypeError);
      assert.throws(() => calculateFee(100, value), TypeError);
      assert.throws(() => processTransaction("Alice", "Bob", value), TypeError);
      if (value !== undefined) {
        assert.throws(() => processTransaction("Alice", "Bob", 100, value), TypeError);
      }
    }
    assert.throws(() => calculateFee(-1, 1), RangeError);
    assert.throws(() => processTransaction("Alice", "Bob", -1), RangeError);
    for (const value of [-1, 100.01]) {
      assert.throws(() => calculateFee(100, value), RangeError);
      assert.throws(() => processTransaction("Alice", "Bob", 100, value), RangeError);
    }
    assert.throws(() => processTransaction("Alice", "Bob", Number.MAX_VALUE, 100), RangeError);
  });

  it("rounds each amount to cents and preserves large safe cent totals", () => {
    assert.deepStrictEqual(getTransactionSummary([]), { count: 0, totalAmount: "$0.00" });
    assert.strictEqual(getTransactionSummary([{ amount: 0.1 }, { amount: 0.2 }]).totalAmount, "$0.30");
    assert.strictEqual(getTransactionSummary([{ amount: 0.125 }, { amount: 0.125 }]).totalAmount, "$0.26");
    assert.strictEqual(getTransactionSummary([{ amount: 0.004 }, { amount: 0.006 }]).totalAmount, "$0.01");
    assert.strictEqual(getTransactionSummary([{ amount: 90071992547409 }, { amount: 0.91 }]).totalAmount, "$90071992547409.91");
    assert.strictEqual(getTransactionSummary(Array.from({ length: 1000 }, () => ({ amount: 0.01 }))).totalAmount, "$10.00");
  });

  it("rejects malformed records, invalid amounts, and unsafe cent totals", () => {
    for (const input of [undefined, null, {}, "transactions", 100]) {
      assert.throws(() => getTransactionSummary(input), TypeError);
    }
    for (const record of [undefined, null, [], {}, "transaction", 100]) {
      assert.throws(() => getTransactionSummary([record]), TypeError);
    }
    assert.throws(() => getTransactionSummary(new Array(1)), TypeError);
    for (const amount of invalidNumbers) {
      assert.throws(() => getTransactionSummary([{ amount }]), TypeError);
    }
    assert.throws(() => getTransactionSummary([{ amount: -1 }]), RangeError);
    assert.throws(() => getTransactionSummary([{ amount: Number.MAX_VALUE }]), RangeError);
    assert.throws(() => getTransactionSummary([{ amount: 5e13 }, { amount: 5e13 }]), RangeError);
  });
});
