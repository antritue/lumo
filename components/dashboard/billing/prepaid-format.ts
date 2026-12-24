"use client";

import { useFormatter } from "next-intl";

export function usePrepaidFormat() {
	const format = useFormatter();
	return {
		money: (amount: number) =>
			format.number(amount, { style: "currency", currency: "VND" }),
		date: (date: string) =>
			format.dateTime(new Date(date), {
				dateStyle: "long",
				timeZone: "Asia/Ho_Chi_Minh",
			}),
	};
}
