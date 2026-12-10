export interface Room {
	id: string;
	propertyId: string;
	name: string;
	monthlyRent: number | null;
	notes: string | null;
	createdAt?: string;
	updatedAt?: string;
	/** Set by GET /api/rooms/:id for free users past the payment-enabled cap. */
	paymentLocked?: boolean;
}

export interface EffectiveRoomService {
	propertyServiceId: string;
	serviceName: string;
	unitLabel: string | null;
	pricingType: "flat" | "variable";
	flatAmount: number | null;
	unitPrice: number | null;
	isMetered?: boolean;
	isEnabled: boolean;
	isOverridden: boolean;
}
