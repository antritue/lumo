import { z } from "zod";

export const sepayWebhookPayloadSchema = z.object({
	id: z.number().int(),
	gateway: z.string().optional(),
	transactionDate: z.string().optional(),
	accountNumber: z.string(),
	subAccount: z
		.string()
		.nullable()
		.optional()
		.transform((value) => value || null),
	code: z.string().nullable().optional(),
	content: z.string().optional(),
	transferType: z.string(),
	description: z.string().nullable().optional(),
	transferAmount: z.number().int().positive(),
	accumulated: z.number().int().nullable().optional(),
	referenceCode: z.string().nullable().optional(),
});
