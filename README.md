# Frontend Mentor - Password generator app solution

This is a solution to the [Password generator app challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/password-generator-app-Mr8CLycqjh). Frontend Mentor challenges help you improve your coding skills by building realistic projects.

## Table of contents

- [Overview](#overview)
  - [The challenge](#the-challenge)
  - [Screenshot](#screenshot)
  - [Links](#links)
- [My process](#my-process)
  - [Built with](#built-with)
  - [Running it locally](#running-it-locally)
  - [Decisions the design left open](#decisions-the-design-left-open)
  - [What I learned](#what-i-learned)
  - [What tripped me up](#what-tripped-me-up)
  - [Known trade-offs](#known-trade-offs)
  - [Continued development](#continued-development)
  - [AI Collaboration](#ai-collaboration)
- [Author](#author)

## Overview

A password generator: pick a length and the kinds of characters to use, press Generate, and copy the result. A strength meter rates each password.

### The challenge

Users should be able to:

- Generate a password based on the selected inclusion options
- Copy the generated password to the computer's clipboard
- See a strength rating for their generated password
- View the optimal layout for the interface depending on their device's screen size
- See hover and focus states for all interactive elements on the page

### Screenshot

![Password generator at desktop width: a 10-character password rated Medium](./screenshot.jpg)

### Links

- Solution URL: [Password generator on Frontend Mentor](https://www.frontendmentor.io/solutions/password-generator-with-sass-typescript-web-crypto-and-entropy-f7PtdW3gxl)
- Repository URL: [github.com/Avi-E-Koenig/password-generator-app](https://github.com/Avi-E-Koenig/password-generator-app)
- Live Site URL: [avi-e-koenig.github.io/password-generator-app](https://avi-e-koenig.github.io/password-generator-app/)

## My process

Colours, type, spacing and every state (empty, filled, hover, copied) come from the Figma file. The layout matches the Figma frames to the pixel at 375px, 768px and 1440px.

### Built with

- Semantic HTML5: a form with a native range slider, real checkboxes in a `<fieldset>`, and a submit button
- Sass (modules, tokens, and an `@each` loop for the strength levels)
- TypeScript in strict mode, compiled to ES modules, with no framework
- The Web Crypto API (`crypto.getRandomValues`) and the Clipboard API
- The self-hosted JetBrains Mono variable font from the starter files
- Node's built-in test runner (`node:test`) for the password logic
- GitHub Actions to build, test and deploy to GitHub Pages

### Running it locally

The compiled CSS and JS go to `build/`, which the supplied `.gitignore` already ignores, so build them first. The page loads ES modules, which browsers block on `file://`, so it needs a local server:

```bash
npm ci
npm run build
npm run serve
```

`npm test` compiles the TypeScript and runs `tests/password.test.mjs`: 7 tests covering empty settings, length and allowed characters, every ticked set appearing, short passwords, the random index range, and the strength thresholds (including the design's 10-character example rating Medium). The deploy workflow runs them before publishing.

`npm run build` compiles `scss/main.scss` to `build/css/main.css`, and `src/*.ts` to `build/js/*.js` with `tsc --target ES2022 --lib ES2022,DOM,DOM.Iterable --outDir build/js` (the same settings as `tsconfig.json`).

### Decisions the design left open

- **The page opens in the design's Empty state:** length 0, nothing ticked, the dimmed `P4$5W0rD!` placeholder, and no strength rating.
- **The slider runs from 0 to 20.** The design shows 10 at the halfway point.
- **Nothing to generate.** With length 0 or no character type ticked, Generate returns to the design's Empty state (dimmed placeholder, no rating, Copy disabled), so an older password can't be mistaken for one matching the new settings. A screen-reader status says what is missing. The design has no error message, so I didn't add one.
- **Every ticked type appears.** One character from each ticked set is placed first, then the rest come from all ticked sets, then everything is shuffled. If the password is shorter than the number of ticked sets (say length 2 with all four ticked), not every type can fit, so every character is drawn from the whole pool. That keeps it consistent with how strength is calculated.
- **Strength is measured in bits of entropy:** length × log2(number of possible characters). Under 28 bits is too weak, under 36 weak, under 60 medium, and 60 or more strong. The design's example, 10 characters from letters and numbers (59.5 bits), comes out Medium, as shown.
- **The rating describes the last generated password**, so it doesn't change while you move the slider.
- **"Copied"** stays until the next password is generated. The copy button is disabled until the first password exists; it keeps the design's green so the Empty state still matches.

### What I learned

**`Math.random()` isn't for passwords.** The characters come from `crypto.getRandomValues`. Taking `value % poolSize` directly would make some characters slightly more likely, so values from the incomplete last block are drawn again (rejection sampling):

```ts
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
```

The final order is a Fisher–Yates shuffle, which makes every order equally likely.

**Three files, three jobs.** `password.ts` holds the rules (generation, entropy, rating) as pure functions. `view.ts` owns every element: it reads the settings, renders the result or the empty state, and makes announcements. `main.ts` connects them; it decides what happens on Generate and Copy without touching the DOM itself. The first AI report suggested this split once `main.ts` started updating the page from several places.

**Pure functions, with randomness passed in.** `password.ts` has no DOM access. `generatePassword(length, sets, randomIndex)` takes the random source as an argument, defaulting to the crypto one, so the tests pass `() => 0` to get a predictable result.

**The strength meter is a data attribute.** The script sets `data-level="medium"`, and one Sass loop colours the right number of bars:

```scss
@each $level, $settings in $levels {
  $colour: list.nth($settings, 1);
  $count: list.nth($settings, 2);

  .strength[data-level="#{$level}"] .strength__bar:nth-child(-n + #{$count}) {
    background-color: $colour;
    border-color: $colour;
  }
}
```

**Native controls, restyled.** The slider is `<input type="range">` with its track and thumb styled for both WebKit and Firefox; the green fill comes from a `--fill` custom property the script updates. The checkboxes are real checkboxes with `appearance: none` and the supplied tick icon. Keyboard support (arrow keys, Space) comes for free.

**Not everything should be a live region.** `<output>` would have been the natural element for the password, but it is a live region, so every new password would be read aloud. It is a paragraph instead, and a single visually hidden status line announces "New 12-character password generated. Strength: Strong" and "Password copied to clipboard".

### What tripped me up

- **The footer covered the Generate button at 200% text in Firefox.** I had given the footer `min-height: 32px`, which replaces a flex item's automatic minimum (its content height). At double text size the footer text was taller than 32px and spilled upward over the button. The cross-browser sweep caught it; removing the `min-height` fixed it.
- **The first AI report caught an edge case.** With all four types ticked and a length of 1, my first version always took the character from the first ticked set, while the strength rating assumed all four were possible. Passwords shorter than the number of sets now draw from the whole pool, and a test covers it. The same report pointed out that the copy button used `aria-disabled` while still running on click, so it is now natively `disabled`, and that an `aria-labelledby` on the strength value hid the rating text from its accessible name.
- **The design's spacing differs by breakpoint in small ways:** on mobile, Strength and Generate are 16px apart, not 32px, and the desktop options panel has 41px of padding at the bottom (it is a fixed 528px tall). Comparing measured boxes with the Figma frames caught both.

### Known trade-offs

- The empty-state placeholder (`P4$5W0rD!` at 25% opacity) has a 2.08:1 contrast ratio. I kept the design's look; it is a placeholder, not content.
- Without an error message, sighted users see the page return to its empty state when they press Generate with nothing selected, but not why; only screen readers hear the reason.

### Continued development

- Tests for the DOM side (`main.ts`), for example with Playwright, alongside the unit tests for the pure functions.
- Test with a real screen reader (NVDA and VoiceOver), not only in scripted checks.

### AI Collaboration

I used [Claude Code](https://claude.com/claude-code) as a pair programmer:

- I chose Sass and TypeScript, keeping the design's look as the priority, and asked Claude to settle what the design leaves open. Claude read the values and states from the Figma file, made the calls listed under "Decisions the design left open", and drafted the markup, Sass, TypeScript and this README.
- Scripted checks measured every section against the Figma frames at three widths, tested keyboard-only use and copying in Chromium, Firefox and WebKit, and ran a sweep from 320px to 1920px with zoom, landscape phones and 200% text, which caught the footer overlap.

## Author

- Frontend Mentor - [@Avi-E-Koenig](https://www.frontendmentor.io/profile/Avi-E-Koenig)
- GitHub - [@Avi-E-Koenig](https://github.com/Avi-E-Koenig)
