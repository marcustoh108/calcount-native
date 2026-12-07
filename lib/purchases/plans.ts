/**
 * Plain helpers for YumBalance Premium (no SDK imports, so they can be unit-tested).
 * Purchases themselves are handled by RevenueCat in `PremiumContext.tsx`.
 */

/** The RevenueCat entitlement that Premium unlocks. Must match the identifier in RevenueCat. */
export const ENTITLEMENT_ID = "premium";

export type PlanId = "yearly" | "monthly";

/** RevenueCat package types for each plan, plus the identifiers it gives packages by default. */
const PLAN_MATCH: Record<PlanId, { type: string; ids: string[] }> = {
  yearly: { type: "ANNUAL", ids: ["$rc_annual", "yearly", "annual"] },
  monthly: { type: "MONTHLY", ids: ["$rc_monthly", "monthly"] },
};

interface PackageLike {
  identifier: string;
  packageType: string;
}

/** Finds the package in the current offering that sells this plan. */
export function packageForPlan<P extends PackageLike>(packages: readonly P[], plan: PlanId): P | undefined {
  const match = PLAN_MATCH[plan];
  return (
    packages.find((p) => p.packageType === match.type) ??
    packages.find((p) => match.ids.includes(p.identifier.toLowerCase()))
  );
}

interface CustomerInfoLike {
  entitlements: { active: Record<string, unknown> };
}

/** True when the customer currently has Premium (including during a free trial). */
export function hasPremium(info: CustomerInfoLike | null | undefined): boolean {
  return Boolean(info?.entitlements?.active?.[ENTITLEMENT_ID]);
}

/** RevenueCat error codes the app explains to people (see PURCHASES_ERROR_CODE). */
const MESSAGES: Record<string, string> = {
  "2": "Google Play or the App Store had a problem. Please try again in a few minutes.",
  "3": "Purchases aren't allowed on this device. Check your store account or parental controls.",
  "5": "This plan isn't available right now. Please try again later.",
  "6": "You already have this subscription. Tap Restore purchases to unlock it.",
  "10": "No internet connection. Check your connection and try again.",
  "20": "Your payment is pending. Premium unlocks as soon as the store confirms it.",
  "23": "Purchases aren't set up correctly yet. Please try again later.",
};

/**
 * A message for a failed purchase or restore, or null when the person simply cancelled
 * (nothing to say in that case).
 */
export function purchaseErrorMessage(err: unknown): string | null {
  const e = (err ?? {}) as { code?: unknown; userCancelled?: unknown };
  if (e.userCancelled === true || String(e.code) === "1") return null;
  return MESSAGES[String(e.code)] ?? "Something went wrong with the purchase. You haven't been charged. Please try again.";
}

/** Rejects with `message` if the promise doesn't settle in time, so a screen never waits forever. */
export function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Currencies that stores often show with a bare "$" (or "¥"), mapped to a prefix nobody can
 * mistake. Anything not listed keeps the store's own symbol, or gets its ISO code when the
 * symbol is a bare "$".
 */
const CLEAR_PREFIX: Record<string, string> = {
  SGD: "S$",
  USD: "US$",
  AUD: "A$",
  CAD: "CA$",
  NZD: "NZ$",
  HKD: "HK$",
  TWD: "NT$",
  MXN: "MX$",
  BRL: "R$",
};

/**
 * Makes a store price unambiguous, e.g. "$79.99" in Singapore dollars becomes "S$79.99".
 * Prices that already name their currency ("S$79.99", "SGD 79.99", "€9.99") are left as they are.
 */
export function clearPrice(priceString: string, currencyCode: string | null | undefined): string {
  const code = (currencyCode ?? "").toUpperCase();
  if (!code) return priceString;
  // Only a "$" with no letter right before it is bare ("US$", "S$" and "R$" already say which).
  if (!/(^|[^A-Za-z])\$/.test(priceString)) return priceString;
  const prefix = CLEAR_PREFIX[code] ?? `${code} `;
  return priceString.replace(/(^|[^A-Za-z])\$\s*/, (_m, before: string) => `${before}${prefix}`);
}

interface ProductLike {
  price: number;
  priceString: string;
  currencyCode: string;
  pricePerMonthString?: string | null;
  introPrice?: { price: number } | null;
  /** Google Play: the offer the store will use for this person (only offers they're eligible for). */
  defaultOption?: { freePhase: unknown | null } | null;
}

export interface PlanOffer {
  /** Billed price with a clear currency, e.g. "S$79.99". */
  price: string;
  /** About how much the plan costs per month, with a clear currency (yearly plan only). */
  perMonth?: string;
  /** True if this person gets a free trial on this plan; undefined when the store can't say. */
  freeTrial?: boolean;
  /** Raw amount, to work out the yearly saving. */
  amount: number;
}

/**
 * Whether this person gets a free trial. Google Play only returns offers the person is eligible
 * for, so a free phase in the default offer means a trial and none means they already used it.
 * The App Store doesn't say, so that stays unknown there.
 */
export function freeTrialFor(product: ProductLike): boolean | undefined {
  if (product.defaultOption !== undefined) return Boolean(product.defaultOption?.freePhase);
  return undefined;
}

/** The plans in the current offering, with clear prices and whether a trial applies. */
export function planOffers<P extends PackageLike & { product: ProductLike }>(
  packages: readonly P[],
): Partial<Record<PlanId, PlanOffer>> {
  const out: Partial<Record<PlanId, PlanOffer>> = {};
  for (const plan of ["yearly", "monthly"] as const) {
    const pkg = packageForPlan(packages, plan);
    if (!pkg) continue;
    const p = pkg.product;
    out[plan] = {
      price: clearPrice(p.priceString, p.currencyCode),
      perMonth: plan === "yearly" && p.pricePerMonthString ? clearPrice(p.pricePerMonthString, p.currencyCode) : undefined,
      freeTrial: freeTrialFor(p),
      amount: p.price,
    };
  }
  return out;
}

/** "Save 52%" for the yearly plan against twelve monthly payments, or undefined if it isn't cheaper. */
export function yearlySaving(offers: Partial<Record<PlanId, PlanOffer>>): string | undefined {
  const yearly = offers.yearly?.amount;
  const monthly = offers.monthly?.amount;
  if (!yearly || !monthly) return undefined;
  const percent = Math.floor((1 - yearly / (monthly * 12)) * 100);
  return percent > 0 ? `Save ${percent}%` : undefined;
}
