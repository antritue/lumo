export type PaymentStatus = "pending" | "paid";

export interface PaymentRecord {
	id: string;
	roomId: string;
	period: string; // Format: YYYY-MM (e.g., "2025-03" for March 2025)
	rentAmount: number;
	status: PaymentStatus;
	payerTenantId: string | null;
	payerName: string | null;
}

/** Fields a PATCH may change. Omit a field to leave it as stored. */
export type RentPaymentChanges = Partial<
	Pick<PaymentRecord, "period" | "rentAmount" | "status">
>;

export interface ServiceCharge {
	serviceId: string;
	serviceName: string;
	pricingType: "flat" | "variable";
	unitLabel?: string | null;
	unitPrice?: number | null;
	flatAmount?: number | null;
	usage?: number | null;
	isMetered?: boolean;
	previousReading?: number | null;
	currentReading?: number | null;
	total: number;
}
