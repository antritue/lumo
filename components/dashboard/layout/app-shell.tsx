import { AuthReminderBanner } from "../auth/auth-reminder-banner";
import { PaymentWatcher } from "../billing/payment-watcher";
import { TourCard } from "../tour/tour-card";
import { AppHeader } from "./header";
import { MobileNav } from "./mobile-nav";
import { AppSidebar } from "./sidebar";

interface AppShellProps {
	children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
	return (
		<div className="min-h-screen bg-background">
			<PaymentWatcher />
			<AppHeader />
			<AppSidebar />
			<main className="pt-16 pb-16 lg:pl-64 lg:pb-0">
				<div className="p-4 sm:p-6">
					<AuthReminderBanner />
					{children}
				</div>
			</main>
			<MobileNav />
			<TourCard />
		</div>
	);
}
