import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/styles/21-11-tokens.css", import.meta.url), "utf8");
const globals = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
function tokens(selector) {
  const block = css.split(`${selector} {`)[1]?.split("}")[0];
  assert.ok(block, `Missing ${selector}`);
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]));
}
const light = tokens(":root");
const dark = tokens(".dark");
function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  const rgb = hex.slice(1).match(/../g).map((v) => parseInt(v, 16) / 255);
  const linear = rgb.map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("approved theme backgrounds and radius values are preserved", () => {
  assert.equal(light.background, "#EAECE3");
  assert.equal(light.foreground, "#22261F");
  assert.equal(dark.background, "#191D17");
  assert.equal(dark.foreground, "#EAECE3");
  for (const [k, v] of Object.entries({ none: "0px", xs: "2px", sm: "4px", md: "6px", lg: "8px", xl: "12px" })) {
    assert.equal(light[`ds-radius-${k}`], v);
  }
});
for (const [name, theme] of [["Light", light], ["Dark", dark]]) {
  test(`${name}: specified text and control color pairs meet contrast targets`, () => {
    const pairs = [
      ["foreground", "background", 4.5], ["card-foreground", "card", 4.5],
      ["muted-foreground", "background", 4.5], ["primary-foreground", "primary", 4.5],
      ["primary-foreground", "primary-hover", 4.5], ["primary-foreground", "primary-pressed", 4.5],
      ["signal-foreground", "background", 4.5], ["destructive-foreground", "destructive", 4.5],
      ["input", "card", 3], ["ring", "background", 3],
      ...["neutral", "success", "warning", "error", "info"].map((s) => [`${s}-foreground`, `${s}-surface`, 4.5]),
    ];
    for (const [fg, bg, target] of pairs) {
      const ratio = contrast(theme[fg], theme[bg]);
      assert.ok(ratio >= target, `${fg}/${bg}: ${ratio.toFixed(2)} < ${target}`);
    }
  });
}
test("Tailwind adapter exposes existing semantic roles, font and geometry aliases", () => {
  for (const role of ["background", "foreground", "primary", "primary-hover", "primary-pressed", "input", "border-interactive", "ring", "destructive-foreground", "success-surface", "success-foreground", "error-surface", "error-foreground"]) {
    assert.ok(globals.includes(`--color-${role}: var(--${role});`), role);
  }
  assert.ok(globals.includes("--font-sans: var(--font-core);"));
  assert.ok(globals.includes("--font-mono: var(--font-technical);"));
  assert.ok(globals.includes("--radius-md: var(--ds-radius-md);"));
});
