const { test } = require("node:test");
const assert = require("node:assert/strict");
const NDArray = require("./index.js");

test("CommonJS and ESM exports", async () => {
    const mod = await import("./index.mjs");
    assert.strictEqual(NDArray.default, NDArray);
    assert.strictEqual(mod.default, NDArray);
});

test("indexing, iteration and shape copies", () => {
    const arr = new NDArray(2, 3);
    arr.set(0, 1, 42).set(1, 2, 7);
    assert.deepStrictEqual(arr.dims, [ 2, 3 ]);
    assert.strictEqual(arr.rank, 2);
    assert.strictEqual(arr.size, 6);
    assert.strictEqual(arr.get(0, 1), 42);
    assert.strictEqual(arr.get(2, 0), undefined);
    assert.strictEqual(arr.has(2, 0), false);
    assert.throws(() => arr.get(0), TypeError);
    assert.throws(() => arr.set(2, 0, 1), RangeError);
    assert.deepStrictEqual(arr.coords(5), [ 1, 2 ]);
    assert.deepStrictEqual(Array.from(arr.entries())[5], [ [ 1, 2 ], 7 ]);
    assert.deepStrictEqual(Array.from(arr), [ undefined, 42, undefined, undefined, undefined, 7 ]);
    const dims = arr.dims;
    dims[0] = 9;
    assert.deepStrictEqual(arr.dims, [ 2, 3 ]);
});

test("conversion, cloning and mapping", () => {
    const arr = NDArray.from([ [ 1, 2 ], [ 3, 4 ] ]);
    assert.deepStrictEqual(arr.toNested(), [ [ 1, 2 ], [ 3, 4 ] ]);
    assert.deepStrictEqual(arr.toFlat(), [ 1, 2, 3, 4 ]);
    const clone = arr.clone().fill(0);
    assert.deepStrictEqual(clone.toFlat(), [ 0, 0, 0, 0 ]);
    assert.deepStrictEqual(arr.map((value, i) => value + i).toFlat(), [ 1, 3, 5, 7 ]);
    assert.deepStrictEqual(arr.toFlat(), [ 1, 2, 3, 4 ]);
    assert.throws(() => NDArray.from([ [ 1 ], [ 2, 3 ] ]), RangeError);
});

test("empty shapes and invalid dimensions", () => {
    const arr = new NDArray([ 2, 0, 3 ]);
    assert.strictEqual(arr.size, 0);
    assert.deepStrictEqual(arr.toNested(), [ [ ], [ ] ]);
    assert.deepStrictEqual(Array.from(arr.entries()), [ ]);
    assert.throws(() => arr.coords(0), RangeError);
    assert.throws(() => new NDArray(), TypeError);
    assert.throws(() => new NDArray(-1), RangeError);
    assert.throws(() => new NDArray(1.5), RangeError);
});
