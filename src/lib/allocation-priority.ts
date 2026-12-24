import type { Allocation } from '$lib/schemas/budget';

export const PRIORITY_AFTER_LAST = '__priority_after_last__';

export function getPriorityGroup(allocations: Allocation[]) {
	return allocations
		.filter((allocation) => allocation.Type === 'Fixed' || allocation.Type === 'Percentage')
		.toSorted((a, b) => (a.Priority ?? Number.MAX_SAFE_INTEGER) - (b.Priority ?? Number.MAX_SAFE_INTEGER));
}

/** Moves an allocation before the selected peer (or to an end) and renumbers its group. */
export function reorderPriorityGroup(
	allocations: Allocation[],
	movingName: string,
	anchorName: string
) {
	const group = getPriorityGroup(allocations).filter((item) => item.Name !== movingName);
	const moving = allocations.find((item) => item.Name === movingName && (item.Type === 'Fixed' || item.Type === 'Percentage'));
	if (!moving) return allocations;

	const insertAt = anchorName === PRIORITY_AFTER_LAST
			? group.length
			: Math.max(0, group.findIndex((item) => item.Name === anchorName));
	group.splice(insertAt, 0, moving);

	const reordered = new Map(group.map((item, index) => [item.Name, index + 1] as const));
	return allocations.map((item) =>
		item.Type === 'Fixed' || item.Type === 'Percentage'
			? { ...item, Priority: reordered.get(item.Name) ?? item.Priority }
			: item
	);
}
