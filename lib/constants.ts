export const DATABASE_TABLES = {
	PROPERTIES: "properties",
	ROOMS: "rooms",
	TENANTS: "tenants",
	RENT_PAYMENTS: "rent_payments",
	RENT_PAYMENT_CHARGES: "rent_payment_charges",
	PROPERTY_SERVICES: "property_services",
	ROOM_SERVICE_OVERRIDES: "room_service_overrides",
	USER_ENTITLEMENTS: "user_entitlements",
	ORDERS: "orders",
	PAYMENT_EVENTS: "payment_events",
};

export const FREE_ROOM_LIMIT = 10;

export const PREPAID_PLANS = {
	quarterly: { amountVnd: 300_000, months: 3 },
	yearly: { amountVnd: 1_000_000, months: 12 },
} as const;

export type PrepaidPlan = keyof typeof PREPAID_PLANS;

export const PREPAID_PLAN_IDS = Object.keys(PREPAID_PLANS) as PrepaidPlan[];

export const MAX_BULK_ROOM_COUNT = 10;

export const CURRENCY_CODE = "VND";

export const LOCALE_COOKIE_NAME = "NEXT_LOCALE";

export const locales = ["en", "vi"] as const;
export const defaultLocale = "en" as const;

export type Locale = (typeof locales)[number];

export const YEARLY_SAVINGS_VND =
	(PREPAID_PLANS.yearly.months / PREPAID_PLANS.quarterly.months) *
		PREPAID_PLANS.quarterly.amountVnd -
	PREPAID_PLANS.yearly.amountVnd;
