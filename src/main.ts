import {
  CHARACTER_SETS,
  entropyBits,
  generatePassword,
  rateStrength,
  type SetName,
  type Strength,
} from "./password.js";

// What the strength box shows for each rating
const STRENGTH_LABELS: Record<Strength, string> = {
  "too-weak": "Too weak!",
  weak: "Weak",
  medium: "Medium",
  strong: "Strong",
};

function getElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const form = getElement<HTMLFormElement>("#generator-form");
const lengthSlider = getElement<HTMLInputElement>("#length");
const lengthValue = getElement<HTMLElement>("#length-value");
const setCheckboxes =
  form.querySelectorAll<HTMLInputElement>(".sets__checkbox");
const passwordText = getElement<HTMLParagraphElement>("#password");
const copyButton = getElement<HTMLButtonElement>("#copy");
const copiedText = getElement<HTMLParagraphElement>("#copied");
const strengthBox = getElement<HTMLElement>("#strength");
const strengthText = getElement<HTMLElement>("#strength-text");
const status = getElement<HTMLParagraphElement>("#status");

const PLACEHOLDER = "P4$5W0rD!";

let currentPassword = "";

function isSetName(name: string): name is SetName {
  return name in CHARACTER_SETS;
}

function chosenSets(): SetName[] {
  return [...setCheckboxes]
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.name)
    .filter(isSetName);
}

// The filled part of the track is drawn from this custom property
function updateLength(): void {
  const { value, min, max } = lengthSlider;
  const percent =
    ((Number(value) - Number(min)) / (Number(max) - Number(min))) * 100;
  lengthValue.textContent = value;
  lengthSlider.style.setProperty("--fill", `${percent}%`);
}

function showPassword(password: string): void {
  currentPassword = password;
  passwordText.textContent = password;
  passwordText.removeAttribute("data-empty");
  copyButton.disabled = false;
  copiedText.hidden = true;
}

// Back to the design's Empty state, so an old result can't pass for the new settings
function showEmpty(): void {
  currentPassword = "";
  passwordText.textContent = PLACEHOLDER;
  passwordText.setAttribute("data-empty", "");
  copyButton.disabled = true;
  copiedText.hidden = true;
  strengthBox.dataset.level = "none";
  strengthText.textContent = "";
}

function showStrength(strength: Strength): void {
  strengthBox.dataset.level = strength;
  strengthText.textContent = STRENGTH_LABELS[strength];
}

function missingSettings(length: number, sets: SetName[]): string | null {
  if (length === 0) return "Choose a character length above 0.";
  if (sets.length === 0) return "Choose at least one type of character.";
  return null;
}

function handleGenerate(event: SubmitEvent): void {
  event.preventDefault();
  const length = Number(lengthSlider.value);
  const sets = chosenSets();

  const problem = missingSettings(length, sets);
  if (problem) {
    showEmpty();
    status.textContent = problem;
    return;
  }

  const strength = rateStrength(entropyBits(length, sets));
  showPassword(generatePassword(length, sets));
  showStrength(strength);
  status.textContent = `New ${length}-character password generated. Strength: ${STRENGTH_LABELS[strength]}`;
}

async function handleCopy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(currentPassword);
    copiedText.hidden = false;
    status.textContent = "Password copied to clipboard";
  } catch {
    status.textContent =
      "Copy failed. Select the password and copy it instead.";
  }
}

lengthSlider.addEventListener("input", updateLength);
form.addEventListener("submit", handleGenerate);
copyButton.addEventListener("click", handleCopy);
updateLength();
