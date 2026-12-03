// Everything that reads or changes the page lives here; main.ts only decides what to show.
import { CHARACTER_SETS, type SetName, type Strength } from "./password.js";

export interface Settings {
  length: number;
  sets: SetName[];
}

export interface Handlers {
  onGenerate: () => void;
  onCopy: () => void;
}

// What the strength box shows for each rating
const STRENGTH_LABELS: Record<Strength, string> = {
  "too-weak": "Too weak!",
  weak: "Weak",
  medium: "Medium",
  strong: "Strong",
};

const PLACEHOLDER = "P4$5W0rD!";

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

function isSetName(name: string): name is SetName {
  return name in CHARACTER_SETS;
}

export function strengthLabel(strength: Strength): string {
  return STRENGTH_LABELS[strength];
}

export function readSettings(): Settings {
  const sets = [...setCheckboxes]
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.name)
    .filter(isSetName);
  return { length: Number(lengthSlider.value), sets };
}

// The filled part of the track is drawn from the --fill custom property
function showLength(): void {
  const { value, min, max } = lengthSlider;
  const percent =
    ((Number(value) - Number(min)) / (Number(max) - Number(min))) * 100;
  lengthValue.textContent = value;
  lengthSlider.style.setProperty("--fill", `${percent}%`);
}

export function showResult(password: string, strength: Strength): void {
  passwordText.textContent = password;
  passwordText.removeAttribute("data-empty");
  copyButton.disabled = false;
  copiedText.hidden = true;
  strengthBox.dataset.level = strength;
  strengthText.textContent = STRENGTH_LABELS[strength];
}

// The design's Empty state, so an old result can't pass for new settings
export function showEmpty(): void {
  passwordText.textContent = PLACEHOLDER;
  passwordText.setAttribute("data-empty", "");
  copyButton.disabled = true;
  copiedText.hidden = true;
  strengthBox.dataset.level = "none";
  strengthText.textContent = "";
}

export function showCopied(): void {
  copiedText.hidden = false;
}

// Read out by screen readers through the visually hidden role="status" line
export function announce(message: string): void {
  status.textContent = message;
}

export function bindEvents({ onGenerate, onCopy }: Handlers): void {
  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    onGenerate();
  }

  lengthSlider.addEventListener("input", showLength);
  form.addEventListener("submit", handleSubmit);
  copyButton.addEventListener("click", onCopy);
  showLength();
}
