// Decides what happens on each action; the page itself is handled by view.ts.
import {
  entropyBits,
  generatePassword,
  rateStrength,
  type SetName,
} from "./password.js";
import * as view from "./view.js";

let currentPassword = "";

function missingSettings(length: number, sets: SetName[]): string | null {
  if (length === 0) return "Choose a character length above 0.";
  if (sets.length === 0) return "Choose at least one type of character.";
  return null;
}

function handleGenerate(): void {
  const { length, sets } = view.readSettings();

  const problem = missingSettings(length, sets);
  if (problem) {
    currentPassword = "";
    view.showEmpty();
    view.announce(problem);
    return;
  }

  const strength = rateStrength(entropyBits(length, sets));
  currentPassword = generatePassword(length, sets);
  view.showResult(currentPassword, strength);
  view.announce(
    `New ${length}-character password generated. Strength: ${view.strengthLabel(strength)}`,
  );
}

async function handleCopy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(currentPassword);
    view.showCopied();
    view.announce("Password copied to clipboard");
  } catch {
    view.announce("Copy failed. Select the password and copy it instead.");
  }
}

view.bindEvents({ onGenerate: handleGenerate, onCopy: handleCopy });
