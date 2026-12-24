<script lang="ts">
	import { formatDate, formatDays } from '$lib/formatters';
	import type { AllocationPeriod, FundingSource } from '$lib/schemas/budget';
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

	function calculateNextPayDate(lastPaidDate: string, period: AllocationPeriod): Date {
		const lastPaid = new Date(lastPaidDate);
		const nextPayDate = new Date(lastPaid);

		switch (period) {
			case 'Weekly':
				nextPayDate.setDate(lastPaid.getDate() + 7);
				break;

			case 'Biweekly':
				nextPayDate.setDate(lastPaid.getDate() + 14);
				break;

			case 'Monthly':
				nextPayDate.setMonth(lastPaid.getMonth() + 1);
				break;

			case 'Yearly':
				nextPayDate.setFullYear(lastPaid.getFullYear() + 1);
				break;
		}

		return nextPayDate;
	}

	function daysUntilNextPayDate(nextPayDate: Date) {
		const today = new Date();
		const timeDifference = nextPayDate.getTime() - today.getTime();
		return Math.floor(timeDifference / (1000 * 3600 * 24)); // Convert milliseconds to days
	}

	const nextPayDate = $derived.by(() => {
		const timing = fundingSource['Pay Timing'];
		if (!timing?.['First Pay Date']) return null;

		return calculateNextPayDate(timing['First Pay Date'], timing.Period);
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
