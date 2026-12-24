import defaultSchema from "$lib/schemas/default-app-load.json";
import { LocalStorage } from "$lib/storage.svelte";
import type { Budget } from "$lib/schemas/budget";
import { migrateBudget } from "$lib/schemas/migrations";

const initialBudget = migrateBudget(defaultSchema as Budget);
if (typeof localStorage !== 'undefined') {
	const stored = localStorage.getItem('Budget');
	if (stored) {
		const parsed = migrateBudget(JSON.parse(stored) as Budget);
		localStorage.setItem('Budget', JSON.stringify(parsed));
	}
}

export const budget = new LocalStorage<Budget>("Budget", initialBudget);
export const acknowledgedNotifications = new LocalStorage<string[]>('AcknowledgedNotifications', []);
export const simulationBudget = new LocalStorage<Budget | null>('SimulationBudget', null);
