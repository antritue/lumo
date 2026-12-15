import { createContext, useContext } from "react";

export type MotionLocale = "en" | "vi";

// Text in [[double brackets]] is drawn in the accent colour (see toWords in helpers.tsx).
interface MotionCopy {
	kicker: string;
	hook: [string, string];
	problem: { top: string; muted: string; struck: string };
	board: [string, string, string];
	history: [string, string];
	pricing: [string, string];
	pricingSub: string;
	free: { title: string; sub: string; features: string[]; cta: string };
	outro: string;
	launchApp: string;
	property: string;
	roomName: (id: string) => string;
	roomsCount: (n: number) => string;
	statusPaid: string;
	statusPending: string;
	statusNotRecorded: string;
	summary: {
		collected: string;
		pending: string;
		notRecorded: string;
		collectedHint: (paid: number, total: number) => string;
		pendingHint: (n: number) => string;
		notRecordedHint: string;
	};
	months: string[];
	monthsPaid: (paid: number) => string;
}

const EN: MotionCopy = {
	kicker: "For independent landlords",
	hook: ["Rent tracking,", "made [[simple]]"],
	problem: { top: "Still tracking rent", muted: "in", struck: "spreadsheets?" },
	board: ["Know who", "has paid", "at a glance"],
	history: ["Every month,", "on record"],
	pricing: ["Simple, honest", "[[pricing]]"],
	pricingSub: "Start free with up to 10 rooms. Upgrade when you need more",
	free: {
		title: "Free",
		sub: "No sign-up needed",
		features: ["Up to 10 rooms", "All core features", "No card required"],
		cta: "Start free",
	},
	outro: "Clarity, without the [[complexity]]",
	launchApp: "Launch App",
	property: "Sunrise House",
	roomName: (id) => `Room ${id}`,
	roomsCount: (n) => `${n} ${n === 1 ? "room" : "rooms"}`,
	statusPaid: "Paid",
	statusPending: "Pending",
	statusNotRecorded: "Not recorded",
	summary: {
		collected: "Collected",
		pending: "Pending",
		notRecorded: "Not recorded",
		collectedHint: (paid, total) => `${paid} of ${total} rooms paid`,
		pendingHint: (n) => `${n} ${n === 1 ? "room" : "rooms"} awaiting payment`,
		notRecordedHint: "Add records to see complete data",
	},
	months: [
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec",
	],
	monthsPaid: (paid) => `${paid} of 12 months paid`,
};

// Wording follows the app's own Vietnamese strings (messages/vi.json) where they exist.
const VI: MotionCopy = {
	kicker: "Dành cho chủ nhà trọ",
	hook: ["Theo dõi tiền thuê,", "thật [[đơn giản]]"],
	problem: {
		top: "Vẫn theo dõi tiền thuê",
		muted: "bằng",
		struck: "Excel?",
	},
	board: ["Phòng nào", "đã đóng tiền,", "thấy ngay"],
	history: ["Mỗi tháng,", "không bỏ sót."],
	pricing: ["Giá đơn giản,", "[[minh bạch]]"],
	pricingSub: "Bắt đầu miễn phí với tối đa 10 phòng. Nâng cấp khi bạn cần thêm",
	free: {
		title: "Miễn phí",
		sub: "Không cần đăng ký",
		features: ["Tối đa 10 phòng", "Tất cả tính năng chính", "Không cần thẻ"],
		cta: "Bắt đầu miễn phí",
	},
	outro: "Rõ ràng, không [[phức tạp]]",
	launchApp: "Mở ứng dụng",
	property: "Nhà trọ Bình Minh",
	roomName: (id) => `Phòng ${id}`,
	roomsCount: (n) => `${n} phòng`,
	statusPaid: "Đã đóng",
	statusPending: "Chờ đóng",
	statusNotRecorded: "Chưa ghi nhận",
	summary: {
		collected: "Đã thu",
		pending: "Chờ thanh toán",
		notRecorded: "Chưa ghi nhận",
		collectedHint: (paid, total) => `${paid}/${total} phòng đã đóng`,
		pendingHint: (n) => `${n} phòng chờ thanh toán`,
		notRecordedHint: "Thêm ghi nhận để xem đầy đủ dữ liệu",
	},
	months: [
		"Tháng 1",
		"Tháng 2",
		"Tháng 3",
		"Tháng 4",
		"Tháng 5",
		"Tháng 6",
		"Tháng 7",
		"Tháng 8",
		"Tháng 9",
		"Tháng 10",
		"Tháng 11",
		"Tháng 12",
	],
	monthsPaid: (paid) => `${paid}/12 tháng đã đóng`,
};

export const COPY: Record<MotionLocale, MotionCopy> = { en: EN, vi: VI };

export const CopyContext = createContext<MotionCopy>(EN);

export function useCopy(): MotionCopy {
	return useContext(CopyContext);
}
