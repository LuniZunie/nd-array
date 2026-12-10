# @lunizunie/nd-array

A small CommonJS module for N-dimensional arrays. Give the constructor the size of each dimension and you get that many dimensions: `new NDArray(5, 6, 7)` is a 3D array.

Cells live in one flat array and are reached through precomputed strides, so reads and writes never walk nested arrays. No dependencies.

## Usage

```js
const NDArray = require("@lunizunie/nd-array");

const a = new NDArray(5, 6, 7);
a.set(1, 2, 3, "hi");
a.get(1, 2, 3);
```

The last call returns `"hi"`. Every cell starts as `undefined`.

## Creating

```js
new NDArray(5);
new NDArray(5, 6);
new NDArray(5, 6, 7);
new NDArray([ 5, 6, 7 ]);
new NDArray(5, 6).fill(0);
```

- Each dimension must be a non-negative integer, otherwise a `RangeError` is thrown.
- At least one dimension is required, otherwise a `TypeError` is thrown.
- A dimension of `0` is allowed and gives an empty array.

### From nested arrays

```js
const a = NDArray.from([ [ 1, 2, 3 ], [ 4, 5, 6 ] ]);
```

The dimensions are read from the nesting, so `a.dims` is `[ 2, 3 ]`. Ragged input throws a `RangeError`.

### From a flat array

```js
const a = NDArray.fromFlat([ 1, 2, 3, 4, 5, 6 ], 2, 3);
const b = NDArray.fromFlat([ 1, 2, 3, 4, 5, 6 ], 3, 2, true);
const c = NDArray.fromFlat([ 1, 2, 3, 4, 5, 6 ], [ 3, 2 ], true);
```

The flat input can be any array-like, including typed arrays. Its length must equal the product of the dimensions, otherwise a `RangeError` is thrown. See [Flat order](#flat-order) for what the trailing `true` does.

## Reading and writing

```js
const a = new NDArray(2, 3);
a.set(1, 2, "x");
a.get(1, 2);
a.has(1, 2);
a.has(2, 0);
a.get(-1, -1);
a.set(-1, 0, "y");
```

- `set(...idx, value)` takes the value as its last argument and returns the array, so calls chain.
- `get(...idx)` returns `undefined` when the position is out of range.
- `set(...idx, value)` throws a `RangeError` when the position is out of range.
- Passing the wrong number of indices to `get`, `set` or `has` throws a `TypeError`.
- Indices must be integers. Fractions, `NaN` and strings count as out of range.
- Negative indices count from the end of their dimension, like `Array.prototype.at`. `-1` is the last cell along that dimension, so `a.get(-1, -1)` reads the last row's last cell. A negative index below `-size` is out of range.
- `has(...idx)` only checks bounds. A cell holding `undefined` still counts as inside.

Because an unset cell and an out-of-range cell both read as `undefined`, use `has` when the difference matters.

## Searching

```js
const a = NDArray.fromFlat([ ...Array(24).keys() ], 2, 3, 4);
a.find((v) => v > 10);
a.findIndex((v) => v > 10);
a.findCoords((v) => v > 10);
```

These return `11`, `11` and `[ 0, 2, 3 ]`.

The callback receives `(value, flatIndex)`. Scanning is row-major and stops at the first match.

| Method | Returns on a match | Returns on no match |
| --- | --- | --- |
| `find(cb)` | the value | `undefined` |
| `findIndex(cb)` | the flat index | `-1` |
| `findCoords(cb)` | the position as an array | `undefined` |

`find` cannot tell a missing match from a stored `undefined`, so use `findIndex` if that matters.

## Iterating

```js
const a = NDArray.fromFlat([ 1, 2, 3, 4, 5, 6 ], 2, 3);

for (const v of a) console.log(v);
for (const [ pos, v ] of a.entries()) console.log(pos, v);
```

- Iterating the array directly yields every value in row-major order.
- `entries()` yields `[ position, value ]` pairs in the same order. Each position is a fresh array, so you can keep or change it freely.
- `coords(k)` converts a flat index into a position.

## Flat order

A flat array can list the cells in two orders.

- **Row-major** is the default. The last index changes fastest.
- **Column-major** is selected by passing `true`. The first index changes fastest.

For a 2 by 3 array the two orders visit positions like this:

| Order | Sequence |
| --- | --- |
| Row-major | `(0,0) (0,1) (0,2) (1,0) (1,1) (1,2)` |
| Column-major | `(0,0) (1,0) (0,1) (1,1) (0,2) (1,2)` |

```js
const a = NDArray.from([ [ 1, 2, 3 ], [ 4, 5, 6 ] ]);
a.toFlat();
a.toFlat(true);
```

These return `[ 1, 2, 3, 4, 5, 6 ]` and `[ 1, 4, 2, 5, 3, 6 ]`.

`fromFlat(flat, ...dims, true)` is the inverse of `toFlat(true)`. Use column-major when you want `a.get(x, y)` with the width as the first dimension and the flat data stored one row of x values after another.

## Converting

```js
const a = NDArray.fromFlat([ 1, 2, 3, 4 ], 2, 2);
a.toNested();
a.toFlat();
a.clone();
a.map((v, k) => v * 2);
```

- `toNested()` returns arrays of arrays, `[ [ 1, 2 ], [ 3, 4 ] ]` here.
- `toFlat(rev)` returns a flat copy.
- `clone()` returns an independent copy.
- `map(cb)` returns a new array of the same shape. The callback receives `(value, flatIndex)`.
- All of these return copies, so changing the result never changes the original.

## Printing

`console.log` prints the dimensions followed by the nested contents:

```js
console.log(new NDArray(2, 3).fill(0));
```

This prints `NDArray(2x3) [ [ 0, 0, 0 ], [ 0, 0, 0 ] ]`.

## API

### Constructor and static methods

| Member | Description |
| --- | --- |
| `new NDArray(...dims)` | Create an array. `new NDArray([ ...dims ])` also works. |
| `NDArray.from(nested)` | Build from nested arrays. |
| `NDArray.fromFlat(flat, ...dims[, rev])` | Build from a flat array-like. |

### Properties

| Member | Description |
| --- | --- |
| `dims` | The size of each dimension, as a new array on every read. |
| `rank` | The number of dimensions. |
| `size` | The total number of cells. |

### Methods

| Member | Description |
| --- | --- |
| `get(...idx)` | Read a cell, or `undefined` out of range. Negative indices count from the end. |
| `set(...idx, value)` | Write a cell and return the array. Negative indices count from the end. |
| `has(...idx)` | Whether a position is in bounds. Negative indices count from the end. |
| `fill(value)` | Set every cell and return the array. |
| `clone()` | Independent copy. |
| `map(cb)` | New array from `cb(value, flatIndex)`. |
| `coords(k)` | Position of flat index `k`. |
| `find(cb)` | First matching value. |
| `findIndex(cb)` | Flat index of the first match, or `-1`. |
| `findCoords(cb)` | Position of the first match. |
| `toFlat(rev)` | Flat copy, row-major or column-major. |
| `toNested()` | Arrays of arrays. |
| `entries()` | Generator of `[ position, value ]` pairs. |
| `[Symbol.iterator]()` | Generator of values in row-major order. |

## Errors

| Error | When |
| --- | --- |
| `TypeError` | No dimensions given, wrong number of indices, or a non-array-like passed to `fromFlat`. |
| `RangeError` | A dimension is not a non-negative integer, `set` or `coords` is out of range, input to `from` is ragged, or the flat length passed to `fromFlat` does not match the dimensions. |

## Tests

The tests use the built-in `node:test` runner, so there is nothing to install. They need Node 18 or newer.

```sh
node --test
```

## License

MIT
