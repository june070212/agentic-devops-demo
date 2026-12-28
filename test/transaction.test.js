// banking-utils / test / transaction.test.js
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { calculateFee, processTransaction, getTransactionSummary } = require("../src/transaction");
const { formatCurrency, validateAmount } = require("../src/utils");

describe("calculateFee", () => {
  it("should calculate a 1.5% fee", () => {
    const fee = calculateFee(100, 1.5);
    assert.strictEqual(fee, 1.5);
  });

  it("should calculate a 2% fee on $500", () => {
    const fee = calculateFee(500, 2);
    assert.strictEqual(fee, 10);
  });

  it("preserves representable fees when percentage division underflows", () => {
    for (const percentage of [Number.MIN_VALUE, 1e-320, 1e-308]) {
      const expected = (1e308 * percentage) / 100;
      const actual = calculateFee(1e308, percentage);
      assert.ok(actual > 0);
      assert.ok(Math.abs(actual / expected - 1) < 1e-12,
        `${actual} should approximate ${expected}`);
    }
  });

  it("supports subnormal fees and unavoidable final underflow", () => {
    assert.strictEqual(calculateFee(Number.MIN_VALUE, 100), Number.MIN_VALUE);
    assert.strictEqual(calculateFee(Number.MIN_VALUE, 1), 0);
  });

  it("rejects invalid amounts and fee percentages", () => {
    for (const invalid of ["100", null, undefined, NaN, Infinity, -Infinity, -1]) {
      assert.throws(() => calculateFee(invalid, 1.5), RangeError);
      assert.throws(() => calculateFee(100, invalid), RangeError);
    }
  });

  it("rejects fee overflow", () => {
    assert.throws(() => calculateFee(Number.MAX_VALUE, 200), RangeError);
  });

  it("allows zero amounts and zero fees", () => {
    assert.strictEqual(calculateFee(0, 1.5), 0);
    assert.strictEqual(calculateFee(100, 0), 0);
    assert.strictEqual(calculateFee(0, Number.MAX_VALUE), 0);
    assert.strictEqual(calculateFee(Number.MAX_VALUE, 0), 0);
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

  it("rejects string amounts rather than concatenating", () => {
    assert.throws(() => processTransaction("Alice", "Bob", "100"), RangeError);
  });

  it("rejects total overflow", () => {
    assert.throws(() => processTransaction("Alice", "Bob", Number.MAX_VALUE, 100), RangeError);
  });

  it("adds rounded amounts and fees so displayed totals reconcile", () => {
    const result = processTransaction("Alice", "Bob", 0.015, 100);
    assert.strictEqual(result.amount, "$0.02");
    assert.strictEqual(result.fee, "$0.02");
    assert.strictEqual(result.total, "$0.04");
  });

  it("retains fees when the amount exceeds safe integer cents", () => {
    const result = processTransaction("Alice", "Bob", 1e15, 1e-15);
    assert.strictEqual(result.fee, "$0.01");
    assert.strictEqual(result.total, "$1000000000000000.01");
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

  it("summarises an empty collection", () => {
    assert.deepStrictEqual(getTransactionSummary([]), { count: 0, totalAmount: "$0.00" });
  });

  it("rejects invalid collections and records", () => {
    for (const invalid of [null, undefined, {}, "transactions"]) {
      assert.throws(() => getTransactionSummary(invalid), TypeError);
    }
    for (const record of [null, undefined, 1, "100", []]) {
      assert.throws(() => getTransactionSummary([record]), TypeError);
    }
    assert.throws(() => getTransactionSummary(new Array(1)), TypeError);
  });

  it("rejects missing or invalid record amounts", () => {
    for (const amount of [undefined, null, "100", NaN, Infinity, -1]) {
      assert.throws(() => getTransactionSummary([{ amount }]), RangeError);
    }
  });

  it("rejects aggregate overflow", () => {
    assert.throws(() => getTransactionSummary([
      { amount: Number.MAX_VALUE },
      { amount: Number.MAX_VALUE },
    ]), RangeError);
  });

  it("rounds exact decimal sums without binary accumulation errors", () => {
    for (const amounts of [[0.1, 0.7, 0.005], [0.005, 0.7, 0.1]]) {
      const summary = getTransactionSummary(amounts.map((amount) => ({ amount })));
      assert.strictEqual(summary.totalAmount, "$0.81");
    }
  });

  it("rounds only the aggregate of raw records", () => {
    const summary = getTransactionSummary([{ amount: 0.004 }, { amount: 0.004 }]);
    assert.strictEqual(summary.totalAmount, "$0.01");
  });

  it("supports scientific notation and the full finite input range", () => {
    assert.strictEqual(getTransactionSummary([{ amount: Number.MIN_VALUE }]).totalAmount, "$0.00");
    assert.strictEqual(getTransactionSummary([{ amount: Number.MAX_VALUE }]).totalAmount,
      formatCurrency(Number.MAX_VALUE));
    assert.strictEqual(getTransactionSummary([{ amount: 1e15 }, { amount: 0.01 }]).totalAmount,
      "$1000000000000000.01");
    assert.strictEqual(getTransactionSummary([{ amount: -0 }]).totalAmount, "$0.00");
  });
});

describe("currency utilities", () => {
  it("rejects non-numeric and non-finite formatter inputs", () => {
    for (const invalid of [null, undefined, "1", NaN, Infinity, -Infinity]) {
      assert.throws(() => formatCurrency(invalid), TypeError);
    }
  });

  it("rounds decimal ties half away from zero", () => {
    assert.strictEqual(formatCurrency(1.005), "$1.01");
    assert.strictEqual(formatCurrency(2.675), "$2.68");
    assert.strictEqual(formatCurrency(-1.005), "$-1.01");
    assert.strictEqual(formatCurrency(9.999), "$10.00");
    assert.strictEqual(formatCurrency(1.004), "$1.00");
    assert.strictEqual(formatCurrency(0.005), "$0.01");
  });

  it("formats zero and scientific notation without precision loss during scaling", () => {
    assert.strictEqual(formatCurrency(0), "$0.00");
    assert.strictEqual(formatCurrency(-0), "$0.00");
    assert.strictEqual(formatCurrency(-0.001), "$0.00");
    assert.strictEqual(formatCurrency(1e-7), "$0.00");
    assert.strictEqual(formatCurrency(Number.MIN_VALUE), "$0.00");
    assert.strictEqual(formatCurrency(1e21), "$1000000000000000000000.00");
    assert.strictEqual(formatCurrency(Number.MAX_VALUE), "$17976931348623157" + "0".repeat(292) + ".00");
  });

  it("validates only non-negative finite numeric amounts", () => {
    for (const valid of [0, 0.01, 100, Number.MAX_VALUE]) {
      assert.strictEqual(validateAmount(valid), true);
    }
    for (const invalid of ["1", null, undefined, NaN, Infinity, -Infinity, -1]) {
      assert.strictEqual(validateAmount(invalid), false);
    }
  });
});

// demo(seed): regression test added by the Agentic Workflow demo before CODE.
describe("processTransaction parties", () => {
  it("rejects a missing, blank or non-string sender or recipient", () => {
    for (const bad of [undefined, null, "", "   ", 42]) {
      assert.throws(() => processTransaction(bad, "Bob", 100), TypeError);
      assert.throws(() => processTransaction("Alice", bad, 100), TypeError);
    }
  });
});

// demo(seed-2): regression test added by the Agentic Workflow demo before CODE.
describe("processTransaction self-transfer", () => {
  it("rejects a transfer to the same party", () => {
    assert.throws(() => processTransaction("Alice", "Alice", 100), RangeError);
    assert.throws(() => processTransaction(" Alice", "Alice ", 100), RangeError);
    assert.strictEqual(processTransaction("Alice", "Bob", 100).total, "$101.50");
  });
});
