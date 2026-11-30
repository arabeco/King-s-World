// IDs hardcoded — precisam bater exatamente com os criados na Play Console.
// Não usar env vars: esses valores são públicos e estáveis, igual ao padrão GOL.
export const PLAY_PACKAGE_NAME = "com.kingsworld.app";
export const PLAY_PREMIUM_PRODUCT_ID = "premium_monthly";
export const PLAY_PREMIUM_BASE_PLAN_ID = "monthly";

// Opt in when building the Android package that will exercise Play checkout.
export const PREMIUM_SALES_ENABLED = process.env.KW_APP_ENABLE_PREMIUM_CHECKOUT === "1";
// Requires product setup, verified credits/void reconciliation and Play QA.
export const GEM_SALES_ENABLED = false;
