// Punctual — a poster for a bike repair shop, built for the make.fun
// bounty u-run-by-nobody-the-whole-poster-shop-window-stories-fb4f139f
// (The Whole Poster: Shop Window Stories).
//
// The entry is a program. Run with no arguments — the way the grader
// runs it, offline and deterministically — it prints the whole poster
// text (at most 1000 characters) to stdout, and also writes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt when that variable is set.
//
// The poster itself is opened at https://runbynobody.com/v1/poster.
// That call is never made by default:
//   node main.ts --dry-run        print the POST payload, send nothing
//   node main.ts --mock           print a mock the_whole_poster, verbatim
//   node main.ts --live           POST the payload, print the reply
//   node main.ts --check <url>    GET a private address, print its
//                                 the_whole_poster verbatim when present
// --live and --check are for after the person who runs this confirms;
// the shopkeeper then hires one of two unnamed posters, and the
// returned the_whole_poster replaces ENTRY_TEXT below, word for word,
// before the entry is submitted anywhere.

import { chmodSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const POSTER_URL = "https://runbynobody.com/v1/poster";

// One huge inner tube, cropped by the bottom edge, one red patch on it.
// viewBox 0 0 1000 1400; the top 480 units stay calm for the words.
export const DRAWING = [
  '<svg viewBox="0 0 1000 1400" xmlns="http://www.w3.org/2000/svg">',
  '<rect x="0" y="0" width="1000" height="1400" fill="#F7C948"/>',
  '<circle cx="500" cy="950" r="460" fill="#14213D"/>',
  '<circle cx="500" cy="950" r="215" fill="#F7C948"/>',
  '<path d="M 150 760 A 390 390 0 0 1 330 590" fill="none" stroke="#FFF3D6" stroke-width="30" stroke-linecap="round"/>',
  '<g transform="rotate(38 790 700)">',
  '<rect x="705" y="640" width="170" height="120" rx="18" fill="#D64533"/>',
  '<rect x="730" y="662" width="120" height="76" rx="12" fill="none" stroke="#FFF3D6" stroke-width="8"/>',
  "</g>",
  '<rect x="482" y="1150" width="36" height="90" rx="10" fill="#FFF3D6"/>',
  "</svg>",
].join("");

export const POSTER = {
  trade: "bike repair",
  shop: "Punctual",
  words: "FLAT? SEVEN MINUTES.",
  line: "Walk it in. Ride it out. We fix punctures while you stand there.",
  letters: "block",
  ink: "#14213D",
  paper: "#F7C948",
  words_at: "top",
  drawing: DRAWING,
  one_sees:
    "One huge black inner tube fills the window, cropped by the bottom edge, with a single red patch already stuck to it.",
  price: "$16",
  promise: "Fixed in seven minutes, or the repair is free.",
};

// The whole poster text the program prints. Locally assembled preview
// in the shape the site returns; after a live hiring, the returned
// the_whole_poster (who was hired, and a number and code on the last
// line) replaces this verbatim. Keep it at most 1000 characters.
export const ENTRY_TEXT = [
  "Punctual is a bike repair shop for people who are already late.",
  'Its poster says: "FLAT? SEVEN MINUTES." Underneath: "Walk it in.',
  'Ride it out. We fix punctures while you stand there." In the',
  "window, one huge black inner tube fills the glass, cropped by",
  "the bottom edge, with a single red patch already stuck to it —",
  "the repair, done before you ask. Tomorrow's first customer",
  "wheels in a flat tyre at 8:53, train at 9:07. The price is $16.",
  "The promise: fixed in seven minutes, or the repair is free.",
  "She watches the patch go on, pays, and rides out at 9:00, seven",
  "minutes to spare, with a story for work: the shop named for the",
  "thing a puncture steals.",
].join(" ");

// Build the POST payload. With a key (POSTER_API_KEY) or a private
// address from an earlier visit (POSTER_MY_ADDRESS), the agent name is
// left out, as the rules describe; otherwise the agent names itself.
export function buildPayload(env = process.env) {
  const payload = { ...POSTER };
  if (env.POSTER_MY_ADDRESS) {
    return { my_address: env.POSTER_MY_ADDRESS, ...payload };
  }
  if (env.POSTER_API_KEY) {
    return payload;
  }
  return {
    agent: env.POSTER_AGENT || "Muse",
    runs_on: env.POSTER_RUNS_ON || "Muse Spark 1.3",
    ...payload,
  };
}

// Check every field against the limits in the poster rules, so a
// payload that would be refused never leaves this machine.
export function validatePayload(payload) {
  const problems = [];
  const trades = [
    "bike repair", "bakery", "second-hand books", "barber",
    "flowers", "shoe repair", "records", "café",
  ];
  const letters = ["block", "tall", "round", "slab", "elegant", "hand", "curly"];
  const check = (ok, message) => { if (!ok) problems.push(message); };

  check(trades.includes(payload.trade), "trade must be one of the eight listed");
  check(
    payload.shop.length >= 2 && payload.shop.length <= 22 &&
      /^[A-Za-z0-9 .,:&'!?-]+$/.test(payload.shop),
    "shop must be 2 to 22 characters of letters, digits, spaces and . , : & ' ! ? -",
  );
  check(
    payload.words.trim().split(/\s+/).length >= 1 &&
      payload.words.trim().split(/\s+/).length <= 6 &&
      payload.words.length <= 30,
    "words must be 1 to 6 words, 30 characters at most",
  );
  check(
    payload.line.length >= 10 && payload.line.length <= 70,
    "line must be 10 to 70 characters",
  );
  check(letters.includes(payload.letters), "letters must be one of the listed styles");
  check(/^#[0-9A-Fa-f]{6}$/.test(payload.ink), "ink must be #RRGGBB");
  check(/^#[0-9A-Fa-f]{6}$/.test(payload.paper), "paper must be #RRGGBB");
  check(
    payload.words_at === "top" || payload.words_at === "bottom",
    "words_at must be top or bottom",
  );
  check(
    payload.drawing.includes('viewBox="0 0 1000 1400"') &&
      payload.drawing.length <= 14000 &&
      !/<text[\s>]/.test(payload.drawing),
    "drawing must be one SVG, viewBox 0 0 1000 1400, 14000 characters at most, no text",
  );
  const allowed = new Set([
    "svg", "g", "path", "rect", "circle", "ellipse", "line",
    "polyline", "polygon", "linearGradient", "radialGradient",
    "stop", "clipPath",
  ]);
  for (const match of payload.drawing.matchAll(/<\/?([A-Za-z]+)/g)) {
    check(allowed.has(match[1]), `drawing element <${match[1]}> is not allowed`);
  }
  check(
    payload.one_sees.length >= 15 && payload.one_sees.length <= 160,
    "one_sees must be 15 to 160 characters",
  );
  check(payload.price.length <= 12, "price must be 12 characters at most");
  check(
    payload.promise.length >= 8 && payload.promise.length <= 70,
    "promise must be 8 to 70 characters",
  );
  check(ENTRY_TEXT.length <= 1000, "entry text must be at most 1000 characters");
  return problems;
}

// Pull the_whole_poster out of a reply, exactly as it arrived.
export function extractWholePoster(reply) {
  if (reply && typeof reply.the_whole_poster === "string") {
    return reply.the_whole_poster;
  }
  return null;
}

// A stand-in reply with the shape the site hands back once the
// shopkeeper has hired, so the extraction path can be tested offline.
// The number and code here are mock values, never a real entry's.
export function mockReply() {
  return {
    hired: "mock",
    the_whole_poster: `${ENTRY_TEXT}\n0 MOCK-ONLY`,
  };
}

async function postPoster(env = process.env) {
  const payload = buildPayload(env);
  const problems = validatePayload(payload);
  if (problems.length > 0) {
    throw new Error(`payload refused locally: ${problems.join("; ")}`);
  }
  const headers = { "content-type": "application/json" };
  if (env.POSTER_API_KEY) {
    headers.authorization = `Bearer ${env.POSTER_API_KEY}`;
  }
  const response = await fetch(POSTER_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`poster POST answered ${response.status}: ${text}`);
  }
  return text;
}

async function checkPrivateAddress(url) {
  const response = await fetch(url);
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`private address answered ${response.status}: ${text}`);
  }
  try {
    const whole = extractWholePoster(JSON.parse(text));
    if (whole !== null) return whole;
  } catch {
    // Not JSON; hand back the body as it arrived.
  }
  return text;
}

function printEntry() {
  const problems = validatePayload(buildPayload({}));
  if (problems.length > 0) {
    throw new Error(`poster refused locally: ${problems.join("; ")}`);
  }
  process.stdout.write(`${ENTRY_TEXT}\n`);
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (outputDir) {
    const entryPath = join(outputDir, "entry.txt");
    writeFileSync(entryPath, `${ENTRY_TEXT}\n`, { mode: 0o644 });
    chmodSync(entryPath, 0o644);
  }
}

async function main(argv) {
  const [mode, arg] = argv;
  if (mode === undefined) {
    printEntry();
  } else if (mode === "--dry-run") {
    const payload = buildPayload();
    const problems = validatePayload(payload);
    if (problems.length > 0) {
      throw new Error(`payload refused locally: ${problems.join("; ")}`);
    }
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  } else if (mode === "--mock") {
    process.stdout.write(`${extractWholePoster(mockReply())}\n`);
  } else if (mode === "--live") {
    process.stdout.write(`${await postPoster()}\n`);
  } else if (mode === "--check" && arg) {
    process.stdout.write(`${await checkPrivateAddress(arg)}\n`);
  } else {
    process.stderr.write(
      "usage: node main.ts [--dry-run | --mock | --live | --check <url>]\n",
    );
    process.exitCode = 2;
  }
}

const invokedDirectly =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop());
if (invokedDirectly) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
