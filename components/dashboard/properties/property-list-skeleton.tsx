import { Skeleton } from "@/components/ui/skeleton";
import { PropertyDetailLayout } from "./property-detail-layout";

const roomKeys = ["r1", "r2", "r3", "r4"];

export function PropertyListSkeleton() {
	return (
		<div aria-hidden="true" className="space-y-3 pt-3 sm:pt-4">
			<div className="flex items-center gap-2">
				<Skeleton className="size-9 shrink-0 rounded-full" />
				<Skeleton className="h-9 min-w-0 flex-1 rounded-lg" />
				<Skeleton className="size-9 shrink-0 rounded-full" />
			</div>
			<PropertyDetailLayout
				header={
					<>
						<Skeleton className="size-11 shrink-0 rounded-xl sm:size-12" />
						<div className="flex-1 space-y-2">
							<Skeleton className="h-5 w-44 max-w-[60%]" />
							<Skeleton className="h-4 w-32" />
						</div>
						<Skeleton className="size-8 rounded-full" />
						<Skeleton className="size-8 rounded-full" />
					</>
				}
			>
				<div className="space-y-3">
					<Skeleton className="h-8 w-28 rounded-lg" />
					<div className="space-y-2">
						{roomKeys.map((key) => (
							<Skeleton key={key} className="h-14 w-full rounded-xl" />
						))}
					</div>
				</div>
				<div className="space-y-3">
					<Skeleton className="h-8 w-28 rounded-lg" />
					<Skeleton className="h-14 w-full rounded-xl" />
					<Skeleton className="h-7 w-40 rounded-full" />
				</div>
			</PropertyDetailLayout>
		</div>
	);
}
