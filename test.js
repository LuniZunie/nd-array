"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { inspect } = require("node:util");
const NDArray = require("./index.js");

const seq = (n) => Array.from({ length: n }, (_, i) => i);

test("constructor sets dims, rank and size", () => {
    const a = new NDArray(5, 6, 7);
    assert.deepEqual(a.dims, [ 5, 6, 7 ]);
    assert.equal(a.rank, 3);
    assert.equal(a.size, 210);
});

test("constructor accepts one dimension", () => {
    const a = new NDArray(4);
    assert.deepEqual(a.dims, [ 4 ]);
    assert.equal(a.rank, 1);
    assert.equal(a.size, 4);
});

test("constructor accepts an array of dims and copies it", () => {
    const d = [ 2, 3 ];
    const a = new NDArray(d);
    d[0] = 9;
    assert.deepEqual(a.dims, [ 2, 3 ]);
});

test("constructor rejects missing dims", () => {
    assert.throws(() => new NDArray(), TypeError);
    assert.throws(() => new NDArray([ ]), TypeError);
});

test("constructor rejects invalid dims", () => {
    assert.throws(() => new NDArray(-1), RangeError);
    assert.throws(() => new NDArray(2.5), RangeError);
    assert.throws(() => new NDArray("3"), RangeError);
    assert.throws(() => new NDArray(NaN), RangeError);
    assert.throws(() => new NDArray(Infinity), RangeError);
    assert.throws(() => new NDArray(2, -1), RangeError);
});

test("zero-sized dimension gives an empty array", () => {
    const a = new NDArray(3, 0, 2);
    assert.equal(a.size, 0);
    assert.deepEqual(a.toFlat(), [ ]);
    assert.deepEqual(a.toNested(), [ [ ], [ ], [ ] ]);
    assert.equal(a.has(0, 0, 0), false);
    assert.deepEqual([ ...a ], [ ]);
});

test("cells start as undefined", () => {
    const a = new NDArray(2, 2);
    assert.deepEqual(a.toFlat(), [ undefined, undefined, undefined, undefined ]);
    assert.equal(a.get(0, 0), undefined);
    assert.equal(a.has(0, 0), true);
});

test("dims getter returns a copy", () => {
    const a = new NDArray(2, 3);
    const d = a.dims;
    d[0] = 99;
    assert.deepEqual(a.dims, [ 2, 3 ]);
});

test("get and set round-trip on every cell", () => {
    const a = new NDArray(2, 3, 4), exp = [ ];
    for (let x = 0; x < 2; x++)
        for (let y = 0; y < 3; y++)
            for (let z = 0; z < 4; z++) a.set(x, y, z, x * 100 + y * 10 + z);

    for (let x = 0; x < 2; x++)
        for (let y = 0; y < 3; y++)
            for (let z = 0; z < 4; z++) {
                assert.equal(a.get(x, y, z), x * 100 + y * 10 + z);
                exp.push(x * 100 + y * 10 + z);
            }

    assert.deepEqual(a.toFlat(), exp);
});

test("set returns the array for chaining", () => {
    const a = new NDArray(2, 2);
    assert.equal(a.set(0, 0, 1), a);
    a.set(0, 1, 2).set(1, 0, 3).set(1, 1, 4);
    assert.deepEqual(a.toNested(), [ [ 1, 2 ], [ 3, 4 ] ]);
});

test("set can store undefined, arrays and objects", () => {
    const a = new NDArray(3), o = { k: 1 }, l = [ 1, 2 ];
    a.set(0, undefined).set(1, o).set(2, l);
    assert.equal(a.get(0), undefined);
    assert.equal(a.get(1), o);
    assert.equal(a.get(2), l);
});

test("get returns undefined out of range", () => {
    const a = new NDArray(2, 3).fill(7);
    assert.equal(a.get(2, 0), undefined);
    assert.equal(a.get(0, 3), undefined);
    assert.equal(a.get(-3, 0), undefined);
    assert.equal(a.get(0, -4), undefined);
    assert.equal(a.get(0, 1.5), undefined);
    assert.equal(a.get(NaN, 0), undefined);
    assert.equal(a.get("0", 0), undefined);
});

test("set throws RangeError out of range", () => {
    const a = new NDArray(2, 3);
    assert.throws(() => a.set(2, 0, 1), RangeError);
    assert.throws(() => a.set(0, 3, 1), RangeError);
    assert.throws(() => a.set(-3, 0, 1), RangeError);
    assert.throws(() => a.set(0, -4, 1), RangeError);
    assert.throws(() => a.set(0, 0.5, 1), RangeError);
    assert.deepEqual(a.toFlat(), new Array(6).fill(undefined));
});

test("negative indices count from the end like Array.prototype.at", () => {
    const a = NDArray.fromFlat([ 1, 2, 3, 4, 5, 6 ], 2, 3);
    assert.equal(a.get(-1, -1), 6);
    assert.equal(a.get(-2, 0), 1);
    assert.equal(a.get(1, -3), 4);
    assert.equal(a.has(-2, -3), true);
    assert.equal(a.has(-3, 0), false);
    assert.equal(a.has(0, -4), false);
    a.set(-1, -2, 9);
    assert.equal(a.get(1, 1), 9);
    assert.equal(new NDArray(3, 0).has(0, -1), false);
});

test("wrong index count throws TypeError", () => {
    const a = new NDArray(2, 3);
    assert.throws(() => a.get(1), TypeError);
    assert.throws(() => a.get(1, 1, 1), TypeError);
    assert.throws(() => a.has(1), TypeError);
    assert.throws(() => a.set(1, 5), TypeError);
    assert.throws(() => a.set(), TypeError);
});

test("has checks bounds only", () => {
    const a = new NDArray(5, 6, 7);
    assert.equal(a.has(0, 0, 0), true);
    assert.equal(a.has(4, 5, 6), true);
    assert.equal(a.has(5, 0, 0), false);
    assert.equal(a.has(0, 6, 0), false);
    assert.equal(a.has(0, 0, 7), false);
    assert.equal(a.has(-1, 0, 0), true);
    assert.equal(a.has(-6, 0, 0), false);
    assert.equal(a.has(1.5, 0, 0), false);
});

test("fill sets every cell and returns the array", () => {
    const a = new NDArray(2, 2, 2);
    assert.equal(a.fill(3), a);
    assert.deepEqual(a.toFlat(), new Array(8).fill(3));
});

test("clone is independent", () => {
    const a = NDArray.fromFlat(seq(6), 2, 3), c = a.clone();
    assert.ok(c instanceof NDArray);
    assert.notEqual(c, a);
    assert.deepEqual(c.dims, a.dims);
    assert.deepEqual(c.toFlat(), a.toFlat());
    c.set(0, 0, 99);
    assert.equal(a.get(0, 0), 0);
    assert.equal(c.get(0, 0), 99);
});

test("map returns a new array with the same dims", () => {
    const a = NDArray.fromFlat(seq(6), 2, 3), m = a.map((v, k) => v * 10 + k);
    assert.ok(m instanceof NDArray);
    assert.deepEqual(m.dims, [ 2, 3 ]);
    assert.deepEqual(m.toFlat(), [ 0, 11, 22, 33, 44, 55 ]);
    assert.deepEqual(a.toFlat(), seq(6));
});

test("coords inverts the flat index", () => {
    const a = NDArray.fromFlat(seq(24), 2, 3, 4);
    for (let k = 0; k < 24; k++) assert.equal(a.get(...a.coords(k)), k);
    assert.deepEqual(a.coords(0), [ 0, 0, 0 ]);
    assert.deepEqual(a.coords(11), [ 0, 2, 3 ]);
    assert.deepEqual(a.coords(23), [ 1, 2, 3 ]);
});

test("coords rejects bad flat indices", () => {
    const a = new NDArray(2, 3, 4);
    assert.throws(() => a.coords(-1), RangeError);
    assert.throws(() => a.coords(24), RangeError);
    assert.throws(() => a.coords(1.5), RangeError);
    assert.throws(() => a.coords("1"), RangeError);
});

test("toFlat is row-major by default", () => {
    const a = NDArray.from([ [ 1, 2, 3 ], [ 4, 5, 6 ] ]);
    assert.deepEqual(a.toFlat(), [ 1, 2, 3, 4, 5, 6 ]);
});

test("toFlat(true) is column-major", () => {
    const a = NDArray.from([ [ 1, 2, 3 ], [ 4, 5, 6 ] ]);
    assert.deepEqual(a.toFlat(true), [ 1, 4, 2, 5, 3, 6 ]);
});

test("toFlat(true) works in 3D", () => {
    const a = NDArray.fromFlat(seq(24), 2, 3, 4), exp = [ ];
    for (let z = 0; z < 4; z++)
        for (let y = 0; y < 3; y++)
            for (let x = 0; x < 2; x++) exp.push(x * 12 + y * 4 + z);

    assert.deepEqual(a.toFlat(true), exp);
});

test("toFlat returns a copy", () => {
    const a = NDArray.fromFlat(seq(4), 2, 2);
    a.toFlat()[0] = 99;
    a.toFlat(true)[0] = 99;
    assert.deepEqual(a.toFlat(), seq(4));
});

test("fromFlat reads row-major by default", () => {
    const a = NDArray.fromFlat(seq(6), 2, 3);
    assert.deepEqual(a.dims, [ 2, 3 ]);
    assert.deepEqual(a.toNested(), [ [ 0, 1, 2 ], [ 3, 4, 5 ] ]);
    assert.equal(a.get(1, 2), 5);
});

test("fromFlat(true) reads with the first index fastest", () => {
    const a = NDArray.fromFlat(seq(6), 3, 2, true);
    assert.deepEqual(a.dims, [ 3, 2 ]);
    assert.deepEqual(a.toNested(), [ [ 0, 3 ], [ 1, 4 ], [ 2, 5 ] ]);
    assert.equal(a.get(2, 1), 5);
});

test("fromFlat accepts an array of dims", () => {
    assert.deepEqual(NDArray.fromFlat(seq(6), [ 2, 3 ]).toNested(), [ [ 0, 1, 2 ], [ 3, 4, 5 ] ]);
    assert.deepEqual(NDArray.fromFlat(seq(6), [ 3, 2 ], true).toNested(), [ [ 0, 3 ], [ 1, 4 ], [ 2, 5 ] ]);
});

test("fromFlat and toFlat round-trip in both orders", () => {
    const shapes = [ [ 6 ], [ 2, 3 ], [ 2, 3, 4 ], [ 4, 1, 3 ], [ 1, 1, 1 ], [ 2, 2, 2, 2 ] ];
    for (const d of shapes) {
        const n = d.reduce((a, b) => a * b, 1), flat = seq(n);
        assert.deepEqual(NDArray.fromFlat(flat, ...d).toFlat(), flat);
        assert.deepEqual(NDArray.fromFlat(flat, ...d, true).toFlat(true), flat);
    }
});

test("fromFlat accepts typed arrays", () => {
    const a = NDArray.fromFlat(Uint8Array.from([ 1, 2, 3, 4 ]), 2, 2);
    assert.deepEqual(a.toNested(), [ [ 1, 2 ], [ 3, 4 ] ]);
});

test("fromFlat does not alias the source", () => {
    const src = seq(4), a = NDArray.fromFlat(src, 2, 2);
    src[0] = 99;
    assert.equal(a.get(0, 0), 0);
});

test("fromFlat rejects bad input", () => {
    assert.throws(() => NDArray.fromFlat([ 1, 2 ], 3, 3), RangeError);
    assert.throws(() => NDArray.fromFlat(seq(10), 3, 3), RangeError);
    assert.throws(() => NDArray.fromFlat(null, 1), TypeError);
    assert.throws(() => NDArray.fromFlat(undefined, 1), TypeError);
    assert.throws(() => NDArray.fromFlat(5, 1), TypeError);
    assert.throws(() => NDArray.fromFlat({ }, 1), TypeError);
    assert.throws(() => NDArray.fromFlat([ 1 ]), TypeError);
    assert.throws(() => NDArray.fromFlat([ 1 ], true), TypeError);
    assert.throws(() => NDArray.fromFlat([ 1 ], -1), RangeError);
});

test("from builds dims from nested arrays", () => {
    const n = [ [ [ 1, 2 ], [ 3, 4 ], [ 5, 6 ] ], [ [ 7, 8 ], [ 9, 10 ], [ 11, 12 ] ] ];
    const a = NDArray.from(n);
    assert.deepEqual(a.dims, [ 2, 3, 2 ]);
    assert.equal(a.get(1, 2, 1), 12);
    assert.deepEqual(a.toNested(), n);
});

test("from handles 1D and empty input", () => {
    assert.deepEqual(NDArray.from([ 1, 2, 3 ]).dims, [ 3 ]);
    assert.deepEqual(NDArray.from([ 1, 2, 3 ]).toNested(), [ 1, 2, 3 ]);
    assert.deepEqual(NDArray.from([ ]).dims, [ 0 ]);
    assert.deepEqual(NDArray.from([ ]).toNested(), [ ]);
    assert.deepEqual(NDArray.from([ [ ], [ ] ]).dims, [ 2, 0 ]);
});

test("from rejects ragged input", () => {
    assert.throws(() => NDArray.from([ [ 1, 2 ], [ 3 ] ]), RangeError);
    assert.throws(() => NDArray.from([ [ 1 ], [ 2, 3 ] ]), RangeError);
    assert.throws(() => NDArray.from([ [ 1, 2 ], 3 ]), RangeError);
    assert.throws(() => NDArray.from([ [ [ 1 ], [ 2 ] ], [ [ 3 ], [ 4, 5 ] ] ]), RangeError);
});

test("from copies the source", () => {
    const n = [ [ 1, 2 ], [ 3, 4 ] ], a = NDArray.from(n);
    n[0][0] = 99;
    assert.equal(a.get(0, 0), 1);
});

test("toNested returns a copy", () => {
    const a = NDArray.fromFlat(seq(4), 2, 2), n = a.toNested();
    n[0][0] = 99;
    assert.equal(a.get(0, 0), 0);
});

test("iterator yields values in row-major order", () => {
    const a = NDArray.fromFlat(seq(6), 2, 3), ret = [ ];
    for (const v of a) ret.push(v);
    assert.deepEqual(ret, seq(6));
    assert.deepEqual([ ...a ], a.toFlat());
});

test("entries yields coords and values in row-major order", () => {
    const a = NDArray.fromFlat(seq(6), 2, 3);
    assert.deepEqual([ ...a.entries() ], [
        [ [ 0, 0 ], 0 ], [ [ 0, 1 ], 1 ], [ [ 0, 2 ], 2 ],
        [ [ 1, 0 ], 3 ], [ [ 1, 1 ], 4 ], [ [ 1, 2 ], 5 ]
    ]);
});

test("entries works in 1D and 3D", () => {
    assert.deepEqual([ ...NDArray.fromFlat([ 5, 6, 7 ], 3).entries() ], [ [ [ 0 ], 5 ], [ [ 1 ], 6 ], [ [ 2 ], 7 ] ]);
    const a = NDArray.fromFlat(seq(24), 2, 3, 4);
    for (const [ pos, v ] of a.entries()) assert.equal(a.get(...pos), v);
});

test("entries yields fresh coordinate arrays", () => {
    const a = NDArray.fromFlat(seq(4), 2, 2), es = [ ...a.entries() ];
    es[0][0][0] = 9;
    assert.notEqual(es[0][0], es[1][0]);
    assert.deepEqual([ ...a.entries() ][0][0], [ 0, 0 ]);
    for (const [ pos ] of a.entries()) pos[0] = 9;
    assert.deepEqual([ ...a.entries() ].map((e) => e[0]), [ [ 0, 0 ], [ 0, 1 ], [ 1, 0 ], [ 1, 1 ] ]);
});

test("find, findIndex and findCoords return the first match", () => {
    const a = NDArray.fromFlat(seq(24), 2, 3, 4);
    assert.equal(a.find((v) => v > 10), 11);
    assert.equal(a.findIndex((v) => v > 10), 11);
    assert.deepEqual(a.findCoords((v) => v > 10), [ 0, 2, 3 ]);
});

test("find family returns the not-found values", () => {
    const a = NDArray.fromFlat(seq(24), 2, 3, 4);
    assert.equal(a.find((v) => v > 99), undefined);
    assert.equal(a.findIndex((v) => v > 99), -1);
    assert.equal(a.findCoords((v) => v > 99), undefined);
});

test("findIndex distinguishes a stored undefined from no match", () => {
    const a = new NDArray(3);
    assert.equal(a.findIndex((v) => v === undefined), 0);
    assert.equal(a.findIndex((v) => v === 1), -1);
});

test("find callbacks receive value and flat index", () => {
    const a = NDArray.fromFlat(seq(24), 2, 3, 4), calls = [ ];
    a.findIndex((v, k) => {
        calls.push([ v, k ]);
        return false;
    });
    assert.equal(calls.length, 24);
    assert.deepEqual(calls[5], [ 5, 5 ]);
});

test("find stops at the first match", () => {
    const a = NDArray.fromFlat(seq(24), 2, 3, 4);
    let n = 0;
    a.findIndex((v) => {
        n++;
        return v === 3;
    });
    assert.equal(n, 4);
});

test("util.inspect prints dims and nested contents", () => {
    assert.equal(inspect(new NDArray(2, 3).fill(0)), "NDArray(2x3) [ [ 0, 0, 0 ], [ 0, 0, 0 ] ]");
    assert.equal(inspect(NDArray.from([ 1, 2, 3 ])), "NDArray(3) [ 1, 2, 3 ]");
});

test("large arrays work", () => {
    const a = new NDArray(100, 100, 100);
    assert.equal(a.size, 1_000_000);
    a.set(99, 99, 99, "end");
    assert.equal(a.get(99, 99, 99), "end");
    assert.deepEqual(a.coords(999_999), [ 99, 99, 99 ]);
});