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

  it("should accept zero amounts and percentage boundaries", () => {
    assert.strictEqual(calculateFee(0, 1.5), 0);
    assert.strictEqual(calculateFee(100, 0), 0);
    assert.strictEqual(calculateFee(100, 100), 100);
  });

  it("should reject invalid amounts", () => {
    for (const amount of invalidNumbers) {
      assert.throws(() => calculateFee(amount, 1.5), {
        name: "TypeError", message: "amount must be a finite number",
      });
    }
    assert.throws(() => calculateFee(-500, 1.5), RangeError);
  });

  it("should reject invalid percentages", () => {
    for (const percent of invalidNumbers) {
      assert.throws(() => calculateFee(100, percent), {
        name: "TypeError", message: "feePercent must be a finite number",
      });
    }
    for (const percent of [-1, 100.01]) {
      assert.throws(() => calculateFee(100, percent), RangeError);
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
    assert.strictEqual(new Date(result.timestamp).toISOString(), result.timestamp);
  });

  it("should preserve an explicit undefined default and accept boundary fees", () => {
    assert.strictEqual(processTransaction("Alice", "Bob", 100, undefined).fee, "$1.50");
    assert.strictEqual(processTransaction("Alice", "Bob", 0).total, "$0.00");
    assert.strictEqual(processTransaction("Alice", "Bob", 100, 0).total, "$100.00");
    assert.strictEqual(processTransaction("Alice", "Bob", 100, 100).total, "$200.00");
  });

  it("should reject invalid amounts", () => {
    for (const amount of invalidNumbers) {
      assert.throws(() => processTransaction("Alice", "Bob", amount), TypeError);
    }
    assert.throws(() => processTransaction("Alice", "Bob", -500), RangeError);
  });

  it("should reject invalid percentages", () => {
    for (const percent of invalidNumbers.filter(value => value !== undefined)) {
      assert.throws(() => processTransaction("Alice", "Bob", 100, percent), TypeError);
    }
    for (const percent of [-1, 100.01]) {
      assert.throws(() => processTransaction("Alice", "Bob", 100, percent), RangeError);
    }
  });

  it("should reject overflowing totals", () => {
    assert.throws(() => processTransaction("Alice", "Bob", Number.MAX_VALUE, 100), RangeError);
  });

  it("should reuse the shared currency formatter", () => {
    assert.strictEqual(formatCurrency, utils.formatCurrency);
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

  it("should summarise an empty list", () => {
    assert.deepStrictEqual(getTransactionSummary([]), { count: 0, totalAmount: "$0.00" });
  });

  it("should sum decimal amounts in integer cents", () => {
    assert.strictEqual(getTransactionSummary([{ amount: 0.1 }, { amount: 0.2 }]).totalAmount, "$0.30");
    const transactions = Array.from({ length: 1000 }, () => ({ amount: 0.01 }));
    assert.strictEqual(getTransactionSummary(transactions).totalAmount, "$10.00");
  });

  it("should round each scaled amount to the nearest cent before summing", () => {
    assert.strictEqual(getTransactionSummary([{ amount: 0.125 }, { amount: 0.125 }]).totalAmount, "$0.26");
    assert.strictEqual(getTransactionSummary([{ amount: 0.004 }, { amount: 0.006 }]).totalAmount, "$0.01");
  });

  it("should reject non-array inputs and malformed records", () => {
    for (const input of [undefined, null, {}, "transactions", 100]) {
      assert.throws(() => getTransactionSummary(input), TypeError);
    }
    for (const record of [undefined, null, [], {}, "transaction", 100]) {
      assert.throws(() => getTransactionSummary([record]), TypeError);
    }
    assert.throws(() => getTransactionSummary(new Array(1)), TypeError);
  });

  it("should reject invalid record amounts", () => {
    for (const amount of invalidNumbers) {
      assert.throws(() => getTransactionSummary([{ amount }]), TypeError);
    }
    assert.throws(() => getTransactionSummary([{ amount: -1 }]), RangeError);
  });

  it("should reject unsafe individual cent values and aggregate totals", () => {
    assert.throws(() => getTransactionSummary([{ amount: Number.MAX_VALUE }]), RangeError);
    assert.throws(() => getTransactionSummary([{ amount: 5e13 }, { amount: 5e13 }]), RangeError);
  });
});
