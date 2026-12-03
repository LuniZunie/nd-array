# @lunizunie/nd-array

A zero-dependency multidimensional array with row-major indexing.

## Install

```sh
npm install @lunizunie/nd-array
```

Requires Node.js 16 or newer.

## Usage

```js
const NDArray = require("@lunizunie/nd-array");

const grid = new NDArray(2, 3);
grid.set(0, 1, 42);
globalThis.console.log(grid.get(0, 1));
```

ES modules can use `import NDArray from "@lunizunie/nd-array";`.

## API

- `new NDArray(...dims)` or `new NDArray(dims)` creates an array initialized to `undefined`. Dimensions must be non-negative integers and at least one is required.
- `NDArray.from(arr)` copies a rectangular nested JavaScript array. Ragged arrays throw a `RangeError`; the first branch determines the shape.
- `dims`, `rank` and `size` describe the shape and total number of elements. `dims` is a copy.
- `has(...indices)` checks bounds; `get(...indices)` returns the value or `undefined` if out of bounds. Both require exactly one index per dimension.
- `set(...indices, value)` sets an element, throws for an out-of-bounds index, and returns the array.
- `fill(value)` fills all elements and returns the array.
- `clone()` copies the array; `map(callback)` returns a new array of the same shape. The callback receives the value and flat index.
- `coords(flatIndex)` returns the coordinates for a valid flat index.
- `toFlat()` and `toNested()` return copies in flat row-major and nested form.
- Iteration yields values in row-major order. `entries()` yields `[coordinates, value]` pairs.

Copies are shallow: stored objects are not cloned. A zero-sized dimension has no elements, and a nested representation cannot preserve dimensions after its first empty dimension.

## Tests

The built-in test runner requires Node.js 18 or newer.

```sh
npm test
```

## License

MIT
