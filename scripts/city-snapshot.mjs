#!/usr/bin/env node
/**
 * City snapshot (INSID-348): fetch every city-scoped list surface from a running
 * server and save normalised output, so two snapshots can be diffed.
 *
 *   node scripts/city-snapshot.mjs <outDir> [--base http://localhost:3000] [--city lahore]
 *   node scripts/city-snapshot.mjs --diff <dirA> <dirB>
 *
 * Without --city nothing city-related is sent (what store builds do today).
 * With --city the slug goes in ?city= and the X-City-Slug header.
 *
 * JSON responses are saved with volatile keys removed. HTML pages are reduced
 * to the ordered list of place/event/category links they render, since that's
 * what city scoping changes.
 */
import fs from "node:fs";
import path from "node:path";

const VOLATILE_KEYS = new Set([
  "generated_at", "generatedAt", "compiledAt", "compiled_at", "server_time",
  "serverTime", "now", "timestamp", "requestId", "request_id", "cachedAt",
  "expires_at_ms", "fetchedAt",
]);

const LISTING = "kababjees-shaheed-e-millat-rd";
const EVENT = "kuch-adhura-sa";
const CATEGORY = "restaurants";

/** [name, path, kind] — kind "json" or "html". */
const TARGETS = [
  // Mobile API (the app)
  ["m-home-feed", "/api/mobile/v1/home/feed", "json"],
  ["m-home-opener", "/api/mobile/v1/home/opener", "json"],
  ["m-categories", "/api/mobile/v1/categories", "json"],
  ["m-banks", "/api/mobile/v1/banks", "json"],
  ["m-deals", "/api/mobile/v1/deals", "json"],
  ["m-deals-p2", "/api/mobile/v1/deals?page=2", "json"],
  ["m-events", "/api/mobile/v1/events", "json"],
  ["m-events-recent", "/api/mobile/v1/events/recently-announced", "json"],
  ["m-events-for-you", "/api/mobile/v1/events/for-you", "json"],
  ["m-listings", "/api/mobile/v1/listings", "json"],
  ["m-listings-cat", `/api/mobile/v1/listings?category=${CATEGORY}`, "json"],
  ["m-listings-trending", "/api/mobile/v1/listings/trending", "json"],
  ["m-listings-top", "/api/mobile/v1/listings/top-rated", "json"],
  ["m-listings-gems", "/api/mobile/v1/listings/hidden-gems", "json"],
  ["m-listings-new", "/api/mobile/v1/listings/recently-added", "json"],
  ["m-search", "/api/mobile/v1/search?q=pizza", "json"],
  ["m-search-places", "/api/mobile/v1/search/places?q=cafe", "json"],
  ["m-intents", "/api/mobile/v1/discovery/intents", "json"],
  ["m-intent-date", "/api/mobile/v1/discovery/intents/date-night", "json"],
  ["m-listing-detail", `/api/mobile/v1/listings/${LISTING}`, "json"],
  ["m-event-detail", `/api/mobile/v1/events/${EVENT}`, "json"],
  // Web API routes (client-side fetches)
  ["w-api-search", "/api/search?q=pizza", "json"],
  ["w-api-events", "/api/events", "json"],
  ["w-api-discounts", "/api/discounts", "json"],
  ["w-api-listings", "/api/listings/paginated", "json"],
  ["w-api-category", `/api/listings/category/${CATEGORY}`, "json"],
  ["w-api-guide", "/api/listings/guide", "json"],
  ["w-api-categories", "/api/categories", "json"],
  ["w-api-bank-cards", "/api/bank-cards", "json"],
  ["w-api-discovery", "/api/discovery", "json"],
  // Web pages
  ["p-home", "/", "html"],
  ["p-listings", "/listings", "html"],
  ["p-category", `/listings/${CATEGORY}`, "html"],
  ["p-events", "/events", "html"],
  ["p-discounts", "/discounts", "html"],
  ["p-search", "/search?q=pizza", "html"],
  ["p-place", `/listing/${LISTING}`, "html"],
  ["p-event", `/events/${EVENT}`, "html"],
];

function stripVolatile(value) {
  if (Array.isArray(value)) return value.map(stripVolatile);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (!VOLATILE_KEYS.has(k)) out[k] = stripVolatile(v);
    }
    return out;
  }
  return value;
}

function linksFromHtml(html) {
  const seen = new Set();
  const out = [];
  const re = /href="(\/(?:listing|listings|events|discounts)\/[^"#?]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      out.push(m[1]);
    }
  }
  return out;
}

function withCity(p, city) {
  if (!city) return p;
  return p + (p.includes("?") ? "&" : "?") + "city=" + encodeURIComponent(city);
}

async function snapshot(outDir, base, city) {
  fs.mkdirSync(outDir, { recursive: true });
  const summary = [];
  for (const [name, p, kind] of TARGETS) {
    const url = base + withCity(p, city);
    const headers = city ? { "X-City-Slug": city } : {};
    let status = 0;
    let body;
    try {
      const res = await fetch(url, { headers, redirect: "manual" });
      status = res.status;
      const text = await res.text();
      if (kind === "json") {
        try {
          body = stripVolatile(JSON.parse(text));
        } catch {
          body = { nonJson: text.slice(0, 300) };
        }
      } else {
        body = { links: linksFromHtml(text) };
      }
    } catch (err) {
      body = { fetchError: String(err) };
    }
    fs.writeFileSync(path.join(outDir, name + ".json"), JSON.stringify({ status, body }, null, 1));
    const size = kind === "html" ? body.links?.length : JSON.stringify(body).length;
    summary.push(`${String(status).padEnd(4)} ${name.padEnd(20)} ${kind === "html" ? size + " links" : size + " bytes"}`);
    console.log(summary.at(-1));
  }
  fs.writeFileSync(path.join(outDir, "_summary.txt"), summary.join("\n") + "\n");
}

function diff(a, b) {
  let same = 0;
  const changed = [];
  for (const [name] of TARGETS) {
    const fa = path.join(a, name + ".json");
    const fb = path.join(b, name + ".json");
    if (!fs.existsSync(fa) || !fs.existsSync(fb)) {
      changed.push(name + " (missing)");
      continue;
    }
    if (fs.readFileSync(fa, "utf8") === fs.readFileSync(fb, "utf8")) same++;
    else changed.push(name);
  }
  console.log(`identical: ${same}/${TARGETS.length}`);
  if (changed.length) console.log("different: " + changed.join(", "));
  return changed.length === 0;
}

const args = process.argv.slice(2);
if (args[0] === "--diff") {
  process.exit(diff(args[1], args[2]) ? 0 : 1);
} else {
  const outDir = args[0];
  if (!outDir) {
    console.error("usage: city-snapshot.mjs <outDir> [--base URL] [--city slug] | --diff <a> <b>");
    process.exit(2);
  }
  const base = args.includes("--base") ? args[args.indexOf("--base") + 1] : "http://localhost:3000";
  const city = args.includes("--city") ? args[args.indexOf("--city") + 1] : null;
  await snapshot(outDir, base, city);
}
