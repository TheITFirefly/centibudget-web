import type { Allocation, Budget, FundingSource, PayTimingPeriod } from '$lib/schemas/budget';

export type ActionableItem =
	| { id: string; kind: 'payday'; name: string; expectedDate: string; suggestedAmount: number; fundingSource: FundingSource }
	| { id: string; kind: 'subscription'; name: string; expectedDate: string; amount: number; allocation: Allocation };

function parseDate(value: string) {
	const [year, month, day] = value.split('-').map(Number);
	return new Date(year, month - 1, day);
}

function dateString(date: Date) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addPeriod(date: Date, period: PayTimingPeriod | Allocation['Period']) {
	const next = new Date(date);
	if (period === 'Weekly') next.setDate(next.getDate() + 7);
	else if (period === 'Biweekly') next.setDate(next.getDate() + 14);
	else if (period === 'Monthly') {
		const day = next.getDate();
		next.setDate(1);
		next.setMonth(next.getMonth() + 1);
		const finalDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
		next.setDate(Math.min(day, finalDay));
	} else if (period === 'Yearly') next.setFullYear(next.getFullYear() + 1);
	else return null;
	return next;
}

function latestDueDate(first: string, period: PayTimingPeriod | Allocation['Period'], today: Date) {
	let due = parseDate(first);
	if (due > today) return null;
	if (period === 'One-time') return dateString(due);
	for (let count = 0; count < 10000; count += 1) {
		const next = addPeriod(due, period);
		if (!next || next > today) break;
		due = next;
	}
	return dateString(due);
}

function estimatePay(source: FundingSource) {
	const period = source['Pay Timing'].Period;
	if (source['Funding Type'] === 'Hourly') {
		return source.Rate * (source['Hours Per Pay Period'] ?? 0);
	}
	const periodsPerYear = { Weekly: 52, Biweekly: 26, Monthly: 12, Yearly: 1, 'One-time': 1 };
	return source.Rate / periodsPerYear[period];
}

export function getActionableItems(
	budget: Budget,
	today = new Date(),
	acknowledgedIds: string[] = []
): ActionableItem[] {
	today.setHours(0, 0, 0, 0);
	const items: ActionableItem[] = [];
	budget['Funding Sources'].forEach((source, index) => {
		const timing = source['Pay Timing'];
		const firstPayDate = timing['First Pay Date'];
		if (!firstPayDate) return;
		let expectedDate: string | null = parseDate(firstPayDate) <= today ? firstPayDate : null;
		if (timing['Last Paid']) {
			const next = addPeriod(parseDate(timing['Last Paid']), timing.Period);
			expectedDate = next && next <= today ? dateString(next) : null;
		}
		if (!expectedDate) return;
		const endDate = timing['End Date'];
		if (endDate && expectedDate > endDate) return;
		items.push({
			id: `payday:${index}:${source.Name}:${expectedDate}`,
			kind: 'payday',
			name: source.Name,
			expectedDate,
			suggestedAmount: estimatePay(source),
			fundingSource: source
		});
	});
	budget.Allocations.forEach((allocation) => {
		if (allocation.Type !== 'Subscription' || !allocation['Last Paid']) return;
		const prefix = `subscription:${allocation.Name}:`;
		const acknowledgedDate = acknowledgedIds
			.filter((id) => id.startsWith(prefix))
			.map((id) => id.slice(prefix.length))
			.sort()
			.at(-1);
		const baseline = acknowledgedDate && acknowledgedDate > allocation['Last Paid']
			? acknowledgedDate
			: allocation['Last Paid'];
		const next = addPeriod(parseDate(baseline), allocation.Period);
		if (!next) return;
		const expectedDate = latestDueDate(dateString(next), allocation.Period, today);
		if (!expectedDate) return;
		items.push({
			id: `subscription:${allocation.Name}:${expectedDate}`,
			kind: 'subscription',
			name: allocation.Name,
			expectedDate,
			amount: allocation.Amount,
			allocation
		});
	});
	return items.sort((a, b) => a.expectedDate.localeCompare(b.expectedDate));
}

export function formatMoney(value: number) {
	return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(value);
}
