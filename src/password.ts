// Pure functions: no DOM. Randomness comes in as an argument, so tests can pass a fixed source.

export const CHARACTER_SETS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
} as const;

export type SetName = keyof typeof CHARACTER_SETS;

export type Strength = "too-weak" | "weak" | "medium" | "strong";

/** Returns a whole number from 0 up to (not including) max. */
export type RandomIndex = (max: number) => number;

const UINT32_RANGE = 2 ** 32;

/**
 * Unbiased random index from the Web Crypto API. `value % max` alone would
 * favour the low indexes slightly, so values from the incomplete last block
 * are thrown away and drawn again (rejection sampling).
 */
export const cryptoRandomIndex: RandomIndex = (max) => {
  const limit = UINT32_RANGE - (UINT32_RANGE % max);
  const buffer = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0] ?? 0;
  } while (value >= limit);
  return value % max;
};

function pick(characters: string, randomIndex: RandomIndex): string {
  return characters.charAt(randomIndex(characters.length));
}

// Fisher–Yates: every order is equally likely
function shuffle(characters: string[], randomIndex: RandomIndex): string[] {
  const result = [...characters];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [result[i], result[j]] = [result[j] as string, result[i] as string];
  }
  return result;
}

/**
 * One character from each chosen set first, so every ticked option shows up,
 * then the rest from all chosen sets, then shuffled. When the password is
 * shorter than the number of sets, not every set can appear, so all characters
 * come from the whole pool (which is also what the strength rating assumes).
 */
export function generatePassword(
  length: number,
  sets: readonly SetName[],
  randomIndex: RandomIndex = cryptoRandomIndex,
): string {
  if (length <= 0 || sets.length === 0) return "";

  const pool = sets.map((name) => CHARACTER_SETS[name]).join("");
  const guaranteed =
    length >= sets.length
      ? sets.map((name) => pick(CHARACTER_SETS[name], randomIndex))
      : [];
  const rest = Array.from({ length: length - guaranteed.length }, () =>
    pick(pool, randomIndex),
  );

  return shuffle([...guaranteed, ...rest], randomIndex).join("");
}

/** Bits of entropy: how many guesses, as a power of two, an attacker needs. */
export function entropyBits(length: number, sets: readonly SetName[]): number {
  const poolSize = sets.reduce(
    (total, name) => total + CHARACTER_SETS[name].length,
    0,
  );
  return poolSize > 0 ? length * Math.log2(poolSize) : 0;
}

export function rateStrength(bits: number): Strength {
  if (bits < 28) return "too-weak";
  if (bits < 36) return "weak";
  if (bits < 60) return "medium";
  return "strong";
}
