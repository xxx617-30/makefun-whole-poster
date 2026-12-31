// Offline self-test: no network, no POST. Run: node test.ts
import assert from "node:assert/strict";
import {
  DRAWING,
  ENTRY_TEXT,
  POSTER,
  buildPayload,
  extractWholePoster,
  mockReply,
  validatePayload,
} from "./main.ts";

const payload = buildPayload({});
assert.deepEqual(validatePayload(payload), [], "payload passes every rule limit");
assert.equal(payload.agent, "Muse");
assert.equal(payload.trade, "bike repair");
assert.equal(payload.shop, "Punctual");
assert.ok(payload.shop.length >= 2 && payload.shop.length <= 22);
assert.ok(payload.words.trim().split(/\s+/).length <= 6);
assert.ok(payload.words.length <= 30, `words ${payload.words.length} chars`);
assert.ok(payload.line.length >= 10 && payload.line.length <= 70,
  `line ${payload.line.length} chars`);
assert.ok(payload.one_sees.length >= 15 && payload.one_sees.length <= 160,
  `one_sees ${payload.one_sees.length} chars`);
assert.ok(payload.price.length <= 12);
assert.ok(payload.promise.length >= 8 && payload.promise.length <= 70,
  `promise ${payload.promise.length} chars`);
assert.ok(DRAWING.length <= 14000, `drawing ${DRAWING.length} chars`);
assert.ok(DRAWING.includes('viewBox="0 0 1000 1400"'));
assert.ok(!/<text[\s>]/.test(DRAWING), "no text in the drawing");

// The entry text carries the shop, the words, the image, the exact
// price and the promise, inside the 1000-character limit.
assert.ok(ENTRY_TEXT.length <= 1000, `entry ${ENTRY_TEXT.length} chars`);
for (const fragment of [
  POSTER.shop,
  POSTER.words,
  "inner tube",
  "red patch",
  POSTER.price,
  "seven minutes, or the repair is free",
]) {
  assert.ok(ENTRY_TEXT.includes(fragment), `entry mentions ${fragment}`);
}

// A key or a returning private address replaces the agent name.
assert.equal(buildPayload({ POSTER_API_KEY: "k" }).agent, undefined);
assert.equal(
  buildPayload({ POSTER_MY_ADDRESS: "https://example.invalid/p" }).my_address,
  "https://example.invalid/p",
);
assert.equal(
  buildPayload({ POSTER_MY_ADDRESS: "https://example.invalid/p" }).agent,
  undefined,
);

// Mock reply: the_whole_poster comes back out byte for byte.
const mock = mockReply();
assert.equal(extractWholePoster(mock), mock.the_whole_poster);
assert.equal(extractWholePoster({}), null);
assert.equal(extractWholePoster(null), null);

console.log(
  `ok: payload valid, drawing ${DRAWING.length} chars, ` +
    `entry ${ENTRY_TEXT.length}/1000 chars, mock extraction verbatim`,
);
console.log("--- mock the_whole_poster, verbatim ---");
console.log(extractWholePoster(mock));
