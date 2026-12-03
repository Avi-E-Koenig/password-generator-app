// Run with `npm test`: compiles src/ and tests the pure functions in build/js/password.js
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHARACTER_SETS,
  cryptoRandomIndex,
  entropyBits,
  generatePassword,
  rateStrength,
} from "../build/js/password.js";

// A fixed random source: always the first index, so results are predictable
const first = () => 0;

test("returns an empty string with length 0 or no sets", () => {
  assert.equal(generatePassword(0, ["lowercase"]), "");
  assert.equal(generatePassword(10, []), "");
});

test("produces the requested length from the chosen sets only", () => {
  const password = generatePassword(20, ["lowercase", "numbers"]);
  assert.equal(password.length, 20);
  assert.match(password, /^[a-z0-9]+$/);
});

test("includes every chosen set when the length allows", () => {
  for (let run = 0; run < 200; run++) {
    const password = generatePassword(4, [
      "uppercase",
      "lowercase",
      "numbers",
      "symbols",
    ]);
    for (const set of Object.values(CHARACTER_SETS)) {
      assert.ok(
        [...password].some((c) => set.includes(c)),
        `${password} misses ${set}`,
      );
    }
  }
});

test("draws from the whole pool when shorter than the number of sets", () => {
  // With the fixed source, the pool's first character is "A" (uppercase comes first)
  assert.equal(generatePassword(1, ["uppercase", "symbols"], first), "A");
  // Over many runs, both sets show up as the single character
  const seen = new Set(
    Array.from({ length: 200 }, () =>
      /[A-Z]/.test(generatePassword(1, ["uppercase", "symbols"]))
        ? "upper"
        : "symbol",
    ),
  );
  assert.deepEqual([...seen].sort(), ["symbol", "upper"]);
});

test("cryptoRandomIndex stays in range", () => {
  for (let i = 0; i < 1000; i++) {
    const value = cryptoRandomIndex(7);
    assert.ok(Number.isInteger(value) && value >= 0 && value < 7);
  }
});

test("entropy and rating match the design's example", () => {
  // 10 characters from letters and numbers (62) = 59.5 bits = Medium, as in the design
  const bits = entropyBits(10, ["uppercase", "lowercase", "numbers"]);
  assert.ok(Math.abs(bits - 59.54) < 0.01);
  assert.equal(rateStrength(bits), "medium");
});

test("rating boundaries", () => {
  assert.equal(rateStrength(0), "too-weak");
  assert.equal(rateStrength(27.9), "too-weak");
  assert.equal(rateStrength(28), "weak");
  assert.equal(rateStrength(36), "medium");
  assert.equal(rateStrength(60), "strong");
});
