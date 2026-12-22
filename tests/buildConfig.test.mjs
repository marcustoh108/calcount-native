// Store builds are made in Expo's cloud (EAS), which never sees the git-ignored .env.local. If the
// server settings were missing there, the released app would open on the "server not configured"
// screen. These checks keep the build settings in line with the store declarations.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const json = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const eas = json("eas.json");
const app = json("app.json").expo;

function envFor(profile) {
  const p = eas.build[profile];
  return { ...(p.extends ? envFor(p.extends) : {}), ...(p.env ?? {}) };
}

for (const profile of ["preview", "production"]) {
  test(`the ${profile} build gets the server URL and public anon key`, () => {
    const env = envFor(profile);
    assert.match(env.EXPO_PUBLIC_SUPABASE_URL ?? "", /^https:\/\/[a-z0-9]+\.supabase\.co$/);
    const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
    assert.ok(key.length > 20, "anon key missing");
    // Only the public anon key may be bundled into the app, never a service or secret key.
    const role = key.startsWith("eyJ") ? JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role : null;
    assert.ok(role === "anon" || key.startsWith("sb_publishable_"), "only the public anon key may be built in");
  });
}

test("the production build is an app bundle for Google Play", () => {
  assert.equal(eas.build.production.android.buildType, "app-bundle");
});

test("the advertising ID permission is blocked, matching the Play declaration", () => {
  assert.ok(app.android.blockedPermissions.includes("com.google.android.gms.permission.AD_ID"));
});

test("store identifiers match the Play and App Store records", () => {
  assert.equal(app.android.package, "com.avencia.yumbalance");
  assert.equal(app.ios.bundleIdentifier, "com.avencia.yumbalance");
});

test("the app is linked to Avencia's Expo project, so builds land in the company account", () => {
  assert.equal(app.owner, "www.avencia-solutions.com");
  assert.equal(app.extra.eas.projectId, "6e7059f9-e03f-4ffd-a8e2-38a5340383a9");
});

test("Android asks only for the camera: photos come through the system photo picker, and nothing records audio", () => {
  assert.deepEqual(app.android.permissions, ["CAMERA"]);
  for (const permission of [
    "android.permission.READ_MEDIA_IMAGES",
    "android.permission.READ_MEDIA_VIDEO",
    "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
    "android.permission.READ_EXTERNAL_STORAGE",
    "android.permission.WRITE_EXTERNAL_STORAGE",
    "android.permission.RECORD_AUDIO",
    "android.permission.SYSTEM_ALERT_WINDOW",
  ]) {
    assert.ok(app.android.blockedPermissions.includes(permission), `${permission} must stay blocked`);
  }
});

test("the iPhone build is iPhone-only and declares no special encryption for App Store export rules", () => {
  assert.equal(app.ios.supportsTablet, false);
  assert.equal(app.ios.config.usesNonExemptEncryption, false);
});

test("Netlify publishes every merge to main: no ignore rule that cancels production deploys", async () => {
  const { readFile } = await import("node:fs/promises");
  const toml = await readFile(new URL("../netlify.toml", import.meta.url), "utf8");
  assert.doesNotMatch(toml, /^\s*ignore\s*=/m);
  assert.match(toml, /^\s*publish\s*=\s*"public"/m);
});

test("the YumBalance page links to both stores, App Store badge first", () => {
  const page = readFileSync(new URL("../website/src/pages/yumbalance.html", import.meta.url), "utf8");
  const rows = page.match(/<div class="store-row"[\s\S]*?<\/div>/g) ?? [];
  assert.equal(rows.length, 2);
  for (const row of rows) {
    assert.ok(row.indexOf("app-store-badge.svg") < row.indexOf("google-play-badge.png"), "App Store badge comes first");
    assert.match(row, /apps\.apple\.com\/app\/yumbalance-ai-calorie-counter\/id6845175086/);
    assert.match(row, /play\.google\.com\/store\/apps\/details\?id=com\.avencia\.yumbalance/);
  }
  assert.doesNotMatch(page, /coming to the App Store/);
  assert.match(page, /id="get-app"/);
});
