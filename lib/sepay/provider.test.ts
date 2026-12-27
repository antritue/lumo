import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
	buildVietQrUrl,
	generateOrderReference,
	getReceivingAccount,
	getSepayBankConfig,
	verifySepayWebhookSignature,
} from "./provider";

const originalEnv = { ...process.env };

describe("SePay helpers", () => {
	afterEach(() => {
		process.env = { ...originalEnv };
	});

	it("builds a VietQR image URL from the given bank details", () => {
		const url = new URL(
			buildVietQrUrl(300_000, "LUMOA1B2C3", {
				bankName: "VPB",
				mainAccountNumber: "0000000001",
				virtualAccount: null,
				accountHolder: "LUMO",
			}),
		);

		expect(url.origin + url.pathname).toBe("https://vietqr.app/img");
		expect(url.searchParams.get("acc")).toBe("0000000001");
		expect(url.searchParams.get("bank")).toBe("VPB");
		expect(url.searchParams.get("amount")).toBe("300000");
		expect(url.searchParams.get("des")).toBe("LUMOA1B2C3");
		expect(url.searchParams.get("template")).toBe("compact");
	});

	it("requires bank details to be configured", () => {
		delete process.env.SEPAY_BANK_NAME;
		delete process.env.SEPAY_BANK_ACCOUNT;

		expect(() => getSepayBankConfig()).toThrow(
			"SePay bank details are not configured",
		);
	});

	it("reads the optional virtual account from the environment", () => {
		process.env.SEPAY_BANK_NAME = "VPB";
		process.env.SEPAY_BANK_ACCOUNT = "0000002313";
		process.env.SEPAY_VA_ACCOUNT = "AGBSPX0CJ83EY8";
		delete process.env.SEPAY_ACCOUNT_HOLDER;

		expect(getSepayBankConfig()).toEqual({
			bankName: "VPB",
			mainAccountNumber: "0000002313",
			virtualAccount: "AGBSPX0CJ83EY8",
			accountHolder: null,
		});
	});

	it.each([undefined, "", "   "])(
		"treats a missing or blank virtual account as unset (%p)",
		(va) => {
			process.env.SEPAY_BANK_NAME = "VPB";
			process.env.SEPAY_BANK_ACCOUNT = "0000002313";
			if (va === undefined) {
				delete process.env.SEPAY_VA_ACCOUNT;
			} else {
				process.env.SEPAY_VA_ACCOUNT = va;
			}

			expect(getSepayBankConfig().virtualAccount).toBeNull();
		},
	);

	it("uses the virtual account as the receiving account and QR acc when configured", () => {
		const config = {
			bankName: "VPB",
			mainAccountNumber: "0000002313",
			virtualAccount: "AGBSPX0CJ83EY8",
			accountHolder: null,
		};

		expect(getReceivingAccount(config)).toBe("AGBSPX0CJ83EY8");
		const url = new URL(buildVietQrUrl(300_000, "LUMOA1B2C3", config));
		expect(url.searchParams.get("acc")).toBe("AGBSPX0CJ83EY8");
	});

	it("falls back to the bank account when no virtual account is configured", () => {
		const config = {
			bankName: "VPB",
			mainAccountNumber: "0000000001",
			virtualAccount: null,
			accountHolder: null,
		};

		expect(getReceivingAccount(config)).toBe("0000000001");
		const url = new URL(buildVietQrUrl(300_000, "LUMOA1B2C3", config));
		expect(url.searchParams.get("acc")).toBe("0000000001");
	});

	it("generates a unique LUMO reference with six alphanumeric characters", () => {
		const references = new Set(
			Array.from({ length: 30 }, () => generateOrderReference()),
		);

		for (const reference of references) {
			expect(reference).toMatch(/^LUMO[A-Z0-9]{6}$/);
		}
		expect(references.size).toBe(30);
	});
});

describe("verifySepayWebhookSignature", () => {
	const secret = "test-secret";
	const rawBody = '{"id":1,"content":"LUMOA1B2C3"}';
	const timestamp = "1765534500";

	const sign = (body: string, ts: string, key: string) =>
		`sha256=${createHmac("sha256", key).update(`${ts}.${body}`).digest("hex")}`;

	it("accepts the exact raw body and a fresh timestamp", () => {
		expect(
			verifySepayWebhookSignature({
				rawBody,
				signature: sign(rawBody, timestamp, secret),
				timestamp,
				secret,
				nowSeconds: 1765534500,
			}),
		).toBe(true);
	});

	it("rejects a changed body, signature or timestamp", () => {
		expect(
			verifySepayWebhookSignature({
				rawBody: `${rawBody} `,
				signature: sign(rawBody, timestamp, secret),
				timestamp,
				secret,
				nowSeconds: 1765534500,
			}),
		).toBe(false);
		expect(
			verifySepayWebhookSignature({
				rawBody,
				signature: "sha256=deadbeef",
				timestamp,
				secret,
				nowSeconds: 1765534500,
			}),
		).toBe(false);
		expect(
			verifySepayWebhookSignature({
				rawBody,
				signature: sign(rawBody, timestamp, secret),
				timestamp,
				secret,
				nowSeconds: 1765534801,
			}),
		).toBe(false);
	});

	it("fails closed when the secret or headers are missing", () => {
		expect(
			verifySepayWebhookSignature({
				rawBody,
				signature: sign(rawBody, timestamp, secret),
				timestamp,
				secret: undefined,
				nowSeconds: 1765534500,
			}),
		).toBe(false);
		expect(
			verifySepayWebhookSignature({
				rawBody,
				signature: null,
				timestamp,
				secret,
				nowSeconds: 1765534500,
			}),
		).toBe(false);
	});
});
