import type { Allocation, Budget, PayTimingPeriod } from '$lib/schemas/budget';
import { getPriorityGroup } from '$lib/allocation-priority';

export interface SimulationResult {
	accounts: { name: string; startBalance: number; endBalance: number; change: number }[];
	events: { date: string; description: string }[];
}

function parseDate(value: string) {
	const [year, month, day] = value.split('-').map(Number);
	return new Date(year, month - 1, day);
}

function toDateString(value: Date) {
	return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

function occurrence(anchor: Date, count: number, period: PayTimingPeriod | Allocation['Period']) {
	if (period === 'Weekly' || period === 'Biweekly') {
		const result = new Date(anchor);
		result.setDate(result.getDate() + count * (period === 'Weekly' ? 7 : 14));
		return result;
	}
	if (period === 'Monthly') {
		const month = anchor.getMonth() + count;
		const lastDay = new Date(anchor.getFullYear(), month + 1, 0).getDate();
		return new Date(anchor.getFullYear(), month, Math.min(anchor.getDate(), lastDay));
	}
	if (period === 'Yearly') {
		const year = anchor.getFullYear() + count;
		const lastDay = new Date(year, anchor.getMonth() + 1, 0).getDate();
		return new Date(year, anchor.getMonth(), Math.min(anchor.getDate(), lastDay));
	}
	return count === 0 ? new Date(anchor) : null;
}

function estimatePay(source: Budget['Funding Sources'][number]) {
	if (source['Funding Type'] === 'Hourly') return source.Rate * (source['Hours Per Pay Period'] ?? 0);
	const periods = { Weekly: 52, Biweekly: 26, Monthly: 12, Yearly: 1, 'One-time': 1 };
	return source.Rate / periods[source['Pay Timing'].Period];
}

export function simulateBudget(budget: Budget, endDate: string, unallocatedAccount: string): SimulationResult {
	const start = new Date();
	start.setHours(0, 0, 0, 0);
	const end = parseDate(endDate);
	const balances = new Map<string, number>(budget.Accounts.map((account) => [account.Name, account.Balance] as const));
	const initial = new Map<string, number>(budget.Accounts.map((account) => [account.Name, account.Balance] as const));
	const events: SimulationResult['events'] = [];
	if (end < start) return { accounts: [], events };

	const schedule: { date: Date; type: 'income' | 'subscription'; source?: Budget['Funding Sources'][number]; allocation?: Allocation }[] = [];
	for (const source of budget['Funding Sources']) {
		const firstDate = source['Pay Timing']['First Pay Date'];
		if (!firstDate) continue;
		const anchor = parseDate(firstDate);
		for (let count = 0; count < 10000; count += 1) {
			const date = occurrence(anchor, count, source['Pay Timing'].Period);
			if (!date || date > end) break;
			if (date >= start && (!source['Pay Timing']['End Date'] || toDateString(date) <= source['Pay Timing']['End Date'])) {
				schedule.push({ date, type: 'income', source });
			}
			if (source['Pay Timing'].Period === 'One-time') break;
		}
	}
	for (const allocation of budget.Allocations) {
		if (allocation.Type !== 'Subscription') continue;
		const anchor = allocation['Last Paid'] ? parseDate(allocation['Last Paid']) : start;
		for (let count = 1; count < 10000; count += 1) {
			const date = occurrence(anchor, count, allocation.Period);
			if (!date || date > end) break;
			if (date >= start) schedule.push({ date, type: 'subscription', allocation });
			if (allocation.Period === 'One-time') break;
		}
	}
	schedule.sort((a, b) =>
		a.date.getTime() - b.date.getTime() ||
		(a.type === b.type ? 0 : a.type === 'income' ? -1 : 1)
	);

	for (const event of schedule) {
		const date = toDateString(event.date);
		if (event.type === 'subscription' && event.allocation) {
			const account = event.allocation.Account;
			balances.set(account, (balances.get(account) ?? 0) - event.allocation.Amount);
			events.push({ date, description: `${event.allocation.Name} paid: -$${event.allocation.Amount.toFixed(2)}` });
			continue;
		}
		if (!event.source) continue;
		let remaining = Math.round(estimatePay(event.source) * 100) / 100;
		for (const allocation of getPriorityGroup(budget.Allocations)) {
			const value = allocation.Type === 'Fixed'
				? Math.min(remaining, Math.max(0, Math.round(allocation.Amount * 100) / 100))
				: Math.min(remaining, Math.max(0, Math.round(remaining * allocation.Amount) / 100));
			if (value > 0) balances.set(allocation.Account, (balances.get(allocation.Account) ?? 0) + value);
			remaining = Math.round((remaining - value) * 100) / 100;
		}
		if (remaining > 0 && unallocatedAccount) {
			balances.set(unallocatedAccount, (balances.get(unallocatedAccount) ?? 0) + remaining);
		}
		events.push({ date, description: `${event.source.Name} pay received: $${estimatePay(event.source).toFixed(2)}` });
	}

	return {
		accounts: budget.Accounts.map((account) => {
			const startBalance = initial.get(account.Name) ?? 0;
			const endBalance = balances.get(account.Name) ?? startBalance;
			return { name: account.Name, startBalance, endBalance, change: Math.round((endBalance - startBalance) * 100) / 100 };
		}),
		events
	};
}

export function localToday() {
	return toDateString(new Date());
}
