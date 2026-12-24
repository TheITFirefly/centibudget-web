import type { Budget } from './budget';

/** Migrates persisted budget documents to the current schema version. */
export function migrateBudget(data: Budget): Budget {
	if (data['Schema Version'] === '2.0.1') {
		let nextPercentagePriority = 1;
		const allocations = data.Allocations.map((allocation) => {
			if (allocation.Type === 'Fixed') {
				return { ...allocation, Type: 'Savings Goal' as const };
			}
			if (allocation.Type === 'Percentage') {
				return { ...allocation, Priority: nextPercentagePriority++ };
			}
			return allocation;
		});
		return migrateBudget({ ...data, 'Schema Version': '2.0.2', Allocations: allocations });
	}
	if (data['Schema Version'] === '2.0.2') {
		const fundingSources = data['Funding Sources'].map((source) => ({
			...source,
			'Pay Timing': { ...source['Pay Timing'], 'Last Paid': null }
		}));
		return { ...data, 'Schema Version': '2.0.3', 'Funding Sources': fundingSources };
	}
	return data;
}
