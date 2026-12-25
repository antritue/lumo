"use client";

import { useFormatter } from "next-intl";
import { formatCurrency } from "@/lib/utils";

export function usePrepaidFormat() {
	const format = useFormatter();
	return {
		money: formatCurrency,
		date: (date: string) =>
			format.dateTime(new Date(date), {
				dateStyle: "long",
				timeZone: "Asia/Ho_Chi_Minh",
			}),
	};
}
