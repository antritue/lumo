import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleSepayWebhook } from "./route";

const mockProcessTransfer = vi.fn();

vi.mock("@/lib/sepay/payments", () => ({
	processTransfer: (...args: unknown[]) => mockProcessTransfer(...args),
}));

vi.mock("@/lib/supabase-admin", () => ({
	createSupabaseAdminClient: () => ({}),
}));

const secret = "test-webhook-secret";
const originalEnv = { ...process.env };

const payload = {
	id: 92704,
	gateway: "VPB",
	transactionDate: "2026-12-12 10:57:36",
	accountNumber: "0000000001",
	subAccount: "",
	code: "LUMOA1B2C3",
	content: "LUMOA1B2C3 chuyen tien",
	transferType: "in",
	description: "NGUYEN VAN A chuyen tien",
	transferAmount: 300000,
	accumulated: 0,
	referenceCode: "FT2612345678",
};

function createRequest(
	body: unknown,
	options: {
		signingSecret?: string;
		timestamp?: number;
	} = {},
) {
	const rawBody = typeof body === "string" ? body : JSON.stringify(body);
	const timestamp = String(options.timestamp ?? Math.floor(Date.now() / 1000));
	const signature = `sha256=${createHmac(
		"sha256",
		options.signingSecret ?? secret,
	)
		.update(`${timestamp}.${rawBody}`)
		.digest("hex")}`;

	return new NextRequest("http://localhost:3000/api/sepay/webhook", {
		method: "POST",
		body: rawBody,
		headers: {
			"content-type": "application/json",
			"x-sepay-signature": signature,
			"x-sepay-timestamp": timestamp,
		},
	});
}

describe("POST /api/sepay/webhook", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		process.env.SEPAY_WEBHOOK_SECRET = secret;
		mockProcessTransfer.mockResolvedValue("paid");
	});

	afterEach(() => {
		process.env = { ...originalEnv };
		vi.restoreAllMocks();
	});

	it("verifies the raw-body signature and replies success true when the order is paid", async () => {
		const res = await handleSepayWebhook(createRequest(payload));

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ success: true });
		expect(mockProcessTransfer).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({
				source: "webhook",
				transactionId: "92704",
				reference: "LUMOA1B2C3",
				amountVnd: 300000,
				bankReference: "FT2612345678",
				transferType: "in",
				accountNumber: "0000000001",
				subAccount: null,
				rawPayload: payload,
			}),
		);
	});

	it("passes the virtual account from the payload to the transfer processor", async () => {
		await handleSepayWebhook(
			createRequest({ ...payload, subAccount: "AGBSPX0CJ83EY8" }),
		);

		expect(mockProcessTransfer).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ subAccount: "AGBSPX0CJ83EY8" }),
		);
	});

	it("passes a null virtual account when the payload omits it", async () => {
		const { subAccount: _omitted, ...withoutSubAccount } = payload;
		await handleSepayWebhook(createRequest(withoutSubAccount));

		expect(mockProcessTransfer).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ subAccount: null }),
		);
	});

	it("rejects a bad signature without processing", async () => {
		const res = await handleSepayWebhook(
			createRequest(payload, { signingSecret: "wrong-secret" }),
		);

		expect(res.status).toBe(401);
		expect(await res.json()).toEqual({ success: false });
		expect(mockProcessTransfer).not.toHaveBeenCalled();
	});

	it("rejects everything when the webhook secret is not configured", async () => {
		delete process.env.SEPAY_WEBHOOK_SECRET;
		const res = await handleSepayWebhook(createRequest(payload));

		expect(res.status).toBe(401);
		expect(mockProcessTransfer).not.toHaveBeenCalled();
	});

	it("rejects a signed request older than five minutes", async () => {
		const res = await handleSepayWebhook(
			createRequest(payload, {
				timestamp: Math.floor(Date.now() / 1000) - 301,
			}),
		);

		expect(res.status).toBe(401);
		expect(mockProcessTransfer).not.toHaveBeenCalled();
	});

	it.each(["unmatched", "wrong_amount", "second_payment"])(
		"replies success false for a %s transfer",
		async (outcome) => {
			mockProcessTransfer.mockResolvedValue(outcome);

			const res = await handleSepayWebhook(createRequest(payload));

			expect(res.status).toBe(200);
			expect(await res.json()).toEqual({ success: false });
		},
	);

	it("returns 400 for an invalid JSON body", async () => {
		const res = await handleSepayWebhook(createRequest("not-json"));

		expect(res.status).toBe(400);
		expect(mockProcessTransfer).not.toHaveBeenCalled();
	});

	it("returns 400 for an incomplete payload", async () => {
		const res = await handleSepayWebhook(
			createRequest({ ...payload, transferAmount: 0 }),
		);

		expect(res.status).toBe(400);
		expect(mockProcessTransfer).not.toHaveBeenCalled();
	});

	it("returns 500 when storage or activation fails so SePay retries", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		mockProcessTransfer.mockRejectedValue(new Error("DB down"));

		const res = await handleSepayWebhook(createRequest(payload));

		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ success: false });
		expect(mockProcessTransfer).toHaveBeenCalledOnce();
	});
});
