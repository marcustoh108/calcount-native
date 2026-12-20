// App Store guideline 1.4.1: health information in the app cites its sources, and the
// sources are easy to find from the screens that show health figures.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { HEALTH_SOURCE_GROUPS } from "../lib/health/sources.ts";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("every source group has at least one https link with a title and publisher", () => {
  assert.ok(HEALTH_SOURCE_GROUPS.length >= 8);
  for (const group of HEALTH_SOURCE_GROUPS) {
    assert.ok(group.topic && group.usedFor, group.topic);
    assert.ok(group.sources.length > 0, group.topic);
    for (const s of group.sources) {
      assert.match(s.url, /^https:\/\/[a-z0-9.-]+\.[a-z]+\//, s.url);
      assert.ok(s.title && s.publisher, s.url);
    }
  }
});

test("the sources cover each health topic the app gives figures for", () => {
  const text = JSON.stringify(HEALTH_SOURCE_GROUPS);
  for (const needle of ["BMI", "Mifflin", "Compendium", "Sodium", "sugar", "Saturated fat", "kidney", "Gout", "Celiac", "allerg", "Open Food Facts"]) {
    assert.match(text, new RegExp(needle, "i"), needle);
  }
});

test("screens that show health figures link to the sources screen", () => {
  assert.match(read("components/SafetyList.tsx"), /<SourcesLink/);
  assert.match(read("app/(tabs)/personal.tsx"), /<SourcesLink/);
  assert.match(read("app/(tabs)/trends.tsx"), /<SourcesLink/);
  assert.match(read("components/TipsCard.tsx"), /<SourcesLink/);
  assert.match(read("components/PhysioTipCard.tsx"), /<SourcesLink/);
  assert.match(read("app/(tabs)/settings.tsx"), /router\.push\("\/sources"\)/);
  assert.match(read("app/_layout.tsx"), /name="sources"/);
});

test("the camera permission button uses neutral wording (guideline 5.1.1)", () => {
  const scan = read("app/(tabs)/scan.tsx");
  assert.doesNotMatch(scan, /Grant camera access/);
  assert.match(scan, /"Continue"/);
});
