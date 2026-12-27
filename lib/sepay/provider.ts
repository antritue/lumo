import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export interface SepayBankConfig {
	bankName: string;
	mainAccountNumber: string;
	virtualAccount: string | null;
	accountHolder: string | null;
}

const REFERENCE_PREFIX = "LUMO";
const REFERENCE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export function getSepayBankConfig(): SepayBankConfig {
	const bankName = process.env.SEPAY_BANK_NAME;
	const mainAccountNumber = process.env.SEPAY_BANK_ACCOUNT;
	const virtualAccount = process.env.SEPAY_VA_ACCOUNT?.trim() || null;

	if (!bankName || !mainAccountNumber) {
		throw new Error("SePay bank details are not configured");
	}

	return {
		bankName,
		mainAccountNumber,
		virtualAccount,
		accountHolder: process.env.SEPAY_ACCOUNT_HOLDER ?? null,
	};
}

export function getReceivingAccount(bankConfig: SepayBankConfig): string {
	return bankConfig.virtualAccount ?? bankConfig.mainAccountNumber;
}

export function generateOrderReference() {
	const bytes = randomBytes(6);
	const suffix = Array.from(
		bytes,
		(byte) => REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length],
	).join("");

	return `${REFERENCE_PREFIX}${suffix}`;
}

export function buildVietQrUrl(
	amountVnd: number,
	memo: string,
	bankConfig: SepayBankConfig,
) {
	const url = new URL("https://vietqr.app/img");
	url.searchParams.set("acc", getReceivingAccount(bankConfig));
	url.searchParams.set("bank", bankConfig.bankName);
	url.searchParams.set("amount", String(amountVnd));
	url.searchParams.set("des", memo);
	url.searchParams.set("template", "compact");
	return url.toString();
}

export function verifySepayWebhookSignature({
	rawBody,
	signature,
	timestamp,
	secret,
	nowSeconds = Math.floor(Date.now() / 1000),
}: {
	rawBody: string;
	signature: string | null;
	timestamp: string | null;
	secret: string | undefined;
	nowSeconds?: number;
}) {
	if (!secret || !signature || !timestamp) {
		return false;
	}

	const parsedTimestamp = Number(timestamp);
	if (
		!Number.isInteger(parsedTimestamp) ||
		Math.abs(nowSeconds - parsedTimestamp) > 300
	) {
		return false;
	}

	const expected = `sha256=${createHmac("sha256", secret)
		.update(`${timestamp}.${rawBody}`)
		.digest("hex")}`;

	const expectedBuffer = Buffer.from(expected);
	const signatureBuffer = Buffer.from(signature);

	if (expectedBuffer.length !== signatureBuffer.length) {
		return false;
	}

	return timingSafeEqual(expectedBuffer, signatureBuffer);
}
