export function formatCurrency(value: number | null | undefined): string {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD"
	}).format(value ?? 0);
}

export function formatDate(date: Date | string | null | undefined): string {
	if (!date) return "—";

	// Budget dates are date-only values. Parse them in local time instead of
	// treating YYYY-MM-DD as UTC, which can display the previous day in the US.
	const d = typeof date === "string"
		? (() => {
			const [year, month, day] = date.split("-").map(Number);
			return new Date(year, month - 1, day);
		})()
		: date;

	return d.toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}

export function formatDays(value: number | null | undefined): string {
	if (value == null) return "—";
	return `${value} day${value === 1 ? "" : "s"}`;
}
