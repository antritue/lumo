import type { ReactNode } from "react";

interface PropertyDetailLayoutProps {
	header: ReactNode;
	children: ReactNode;
}

export function PropertyDetailLayout({
	header,
	children,
}: PropertyDetailLayoutProps) {
	return (
		<section className="min-w-0 rounded-xl bg-card p-4 sm:p-5">
			<div className="flex items-center gap-3 border-b border-border/60 pb-4 sm:gap-4">
				{header}
			</div>
			<div className="mt-5 grid min-w-0 gap-6 md:grid-cols-[minmax(0,1.65fr)_minmax(13rem,1fr)] md:gap-x-6 lg:gap-x-7">
				{children}
			</div>
		</section>
	);
}
