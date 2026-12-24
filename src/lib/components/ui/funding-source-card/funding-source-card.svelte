<script lang="ts">
	import { formatDate, formatDays } from '$lib/formatters';
	import type { FundingSource, PayTimingPeriod } from '$lib/schemas/budget';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Pencil } from '@lucide/svelte';
	import { EditFundingSourceDialog } from '$lib/components/ui/edit-funding-source-dialog/index.js';

	let {
		fundingSource,
		fundingSourceIndex = 0,
		showActions = false
	}: {
		fundingSource: FundingSource;
		fundingSourceIndex?: number;
		showActions?: boolean;
	} = $props();
	let editOpen = $state(false);

	function parseDate(value: string) {
		const [year, month, day] = value.split('-').map(Number);
		return new Date(year, month - 1, day);
	}

	function addPayPeriod(date: Date, period: PayTimingPeriod) {
		const next = new Date(date);
		if (period === 'Weekly') next.setDate(next.getDate() + 7);
		else if (period === 'Biweekly') next.setDate(next.getDate() + 14);
		else if (period === 'Monthly') {
			const day = next.getDate();
			next.setDate(1);
			next.setMonth(next.getMonth() + 1);
			next.setDate(Math.min(day, new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()));
		} else if (period === 'Yearly') next.setFullYear(next.getFullYear() + 1);
		else return null;
		return next;
	}

	function calculateNextPayDate(anchorDate: string, period: PayTimingPeriod, includeAnchor: boolean) {
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		let nextPayDate = parseDate(anchorDate);
		while (includeAnchor ? nextPayDate < today : nextPayDate <= today) {
			const next = addPayPeriod(nextPayDate, period);
			if (!next) return null;
			nextPayDate = next;
		}
		return nextPayDate;
	}

	function daysUntilNextPayDate(nextPayDate: Date) {
		const today = new Date();
		const nextDay = Date.UTC(nextPayDate.getFullYear(), nextPayDate.getMonth(), nextPayDate.getDate());
		const todayDay = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
		return Math.round((nextDay - todayDay) / (1000 * 3600 * 24));
	}

	const nextPayDate = $derived.by(() => {
		const timing = fundingSource['Pay Timing'];
		const anchor = timing?.['Last Paid'] ?? timing?.['First Pay Date'];
		if (!anchor) return null;

		const next = calculateNextPayDate(anchor, timing.Period, !timing['Last Paid']);
		if (next && timing['End Date'] && next > parseDate(timing['End Date'])) return null;
		return next;
	});

	const daysLeft = $derived(nextPayDate ? daysUntilNextPayDate(nextPayDate) : 0);
	const formattedDate = $derived(formatDate(nextPayDate));
	const formattedDays = $derived(formatDays(daysLeft));
</script>

<div
	class={`w-64 ${showActions ? 'h-32' : 'h-24'} border rounded-lg flex flex-col overflow-hidden transition-all duration-300 hover:shadow-sm bg-card`}
>
	<div class="flex flex-1 items-center justify-between px-3">
		<span class="text-sm font-semibold">{fundingSource.Name}</span>
		<div class="flex flex-col items-end text-xs">
			<span>{formattedDate}</span>
			<span class="my-1 w-full border-t"></span>
			<span class="text-muted-foreground">{formattedDays}</span>
		</div>
	</div>
	{#if showActions}
		<div class="border-t">
			<Button
				variant="ghost"
				class="w-full rounded-none"
				aria-label={`Edit funding source ${fundingSource.Name}`}
				onclick={() => (editOpen = true)}
			>
				<Pencil aria-hidden="true" />
				<span class="ml-2">Edit</span>
			</Button>
		</div>
		<EditFundingSourceDialog bind:open={editOpen} {fundingSource} {fundingSourceIndex} />
	{/if}
</div>
