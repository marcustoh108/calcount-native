// Premium purchases: the right store package is picked for each plan, Premium is read from the
// "premium" entitlement, and store errors become messages a person can act on.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  clearPrice,
  freeTrialFor,
  hasPremium,
  packageForPlan,
  planOffers,
  purchaseErrorMessage,
  withTimeout,
  yearlySaving,
} from "../lib/purchases/plans.ts";

const pkg = (identifier, packageType) => ({ identifier, packageType });

test("each plan picks its own package, by type or by RevenueCat's default identifier", () => {
  const offering = [pkg("$rc_monthly", "MONTHLY"), pkg("$rc_annual", "ANNUAL")];
  assert.equal(packageForPlan(offering, "yearly")?.identifier, "$rc_annual");
  assert.equal(packageForPlan(offering, "monthly")?.identifier, "$rc_monthly");
  assert.equal(packageForPlan([pkg("yearly", "CUSTOM")], "yearly")?.identifier, "yearly");
  assert.equal(packageForPlan([pkg("$rc_lifetime", "LIFETIME")], "yearly"), undefined);
});

test("Premium comes only from an active 'premium' entitlement", () => {
  assert.equal(hasPremium({ entitlements: { active: { premium: {} } } }), true);
  assert.equal(hasPremium({ entitlements: { active: { pro: {} } } }), false);
  assert.equal(hasPremium({ entitlements: { active: {} } }), false);
  assert.equal(hasPremium(null), false);
});

test("a cancelled purchase shows nothing; other failures explain what to do", () => {
  assert.equal(purchaseErrorMessage({ code: "1", userCancelled: true }), null);
  assert.equal(purchaseErrorMessage({ code: "1" }), null);
  assert.match(purchaseErrorMessage({ code: "10" }), /internet/);
  assert.match(purchaseErrorMessage({ code: "6" }), /Restore purchases/);
  assert.match(purchaseErrorMessage(new Error("boom")), /haven't been charged/);
});

test("a store call that hangs is stopped instead of leaving the screen waiting", async () => {
  await assert.rejects(withTimeout(new Promise(() => {}), 20, "timed out"), /timed out/);
  assert.equal(await withTimeout(Promise.resolve(5), 1000, "timed out"), 5);
});

test("prices always say which currency they are in", () => {
  assert.equal(clearPrice("$79.99", "SGD"), "S$79.99");
  assert.equal(clearPrice("$13.99", "USD"), "US$13.99");
  assert.equal(clearPrice("$ 9.99", "AUD"), "A$9.99");
  assert.equal(clearPrice("-$5.00", "CAD"), "-CA$5.00");
  assert.equal(clearPrice("$4.99", "XYZ"), "XYZ 4.99");
  // Already clear: left alone.
  assert.equal(clearPrice("S$79.99", "SGD"), "S$79.99");
  assert.equal(clearPrice("US$13.99", "USD"), "US$13.99");
  assert.equal(clearPrice("R$ 49,90", "BRL"), "R$ 49,90");
  assert.equal(clearPrice("SGD 79.99", "SGD"), "SGD 79.99");
  assert.equal(clearPrice("€9.99", "EUR"), "€9.99");
  assert.equal(clearPrice("$79.99", ""), "$79.99");
});

const product = (price, priceString, extra = {}) => ({ price, priceString, currencyCode: "SGD", ...extra });

test("the trial is offered only to people Google Play says are eligible", () => {
  assert.equal(freeTrialFor(product(1, "$1", { defaultOption: { freePhase: { billingCycleCount: 1 } } })), true);
  assert.equal(freeTrialFor(product(1, "$1", { defaultOption: { freePhase: null } })), false);
  assert.equal(freeTrialFor(product(1, "$1", { defaultOption: null })), false);
  assert.equal(freeTrialFor(product(1, "$1")), undefined);
});

test("plan offers carry clear prices, the monthly cost of a year, and the yearly saving", () => {
  const offers = planOffers([
    {
      identifier: "$rc_annual",
      packageType: "ANNUAL",
      product: product(79.99, "$79.99", { pricePerMonthString: "$6.67", defaultOption: { freePhase: {} } }),
    },
    { identifier: "$rc_monthly", packageType: "MONTHLY", product: product(13.99, "$13.99", { defaultOption: { freePhase: null } }) },
  ]);
  assert.deepEqual(offers.yearly, { price: "S$79.99", perMonth: "S$6.67", freeTrial: true, amount: 79.99 });
  assert.deepEqual(offers.monthly, { price: "S$13.99", perMonth: undefined, freeTrial: false, amount: 13.99 });
  assert.equal(yearlySaving(offers), "Save 52%");
  assert.equal(yearlySaving({ yearly: offers.yearly }), undefined);
  assert.equal(yearlySaving({ yearly: { ...offers.yearly, amount: 200 }, monthly: offers.monthly }), undefined);
});

test("purchases are set up for both stores with public SDK keys only", async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(new URL("../lib/purchases/PremiumContext.tsx", import.meta.url), "utf8");
  assert.match(src, /android: "goog_[A-Za-z0-9]+"/);
  assert.match(src, /ios: "appl_[A-Za-z0-9]+"/);
  assert.doesNotMatch(src, /sk_[A-Za-z0-9]{10,}/);
});
