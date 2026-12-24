<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { budget } from '$lib/shared.svelte';
	import type { FundingSource, FundingType, PayTimingPeriod } from '$lib/schemas/budget';

	let {
		open = $bindable(),
		fundingSource,
		fundingSourceIndex
	}: {
		open: boolean;
		fundingSource: FundingSource;
		fundingSourceIndex: number;
	} = $props();

	let name = $state('');
	let fundingType = $state<FundingType>('Hourly');
	let rate = $state(0);
	let hours = $state(0);
	let period = $state<PayTimingPeriod>('Biweekly');
	let startDate = $state('');
	let firstPayDate = $state('');
	let lastPaid = $state('');
	let endDate = $state('');
	let errorMessage = $state('');
	const idPrefix = $derived(`edit-funding-${fundingSourceIndex}`);

	$effect(() => {
		if (open) {
			name = fundingSource.Name;
			fundingType = fundingSource['Funding Type'];
			rate = fundingSource.Rate;
			hours = fundingSource['Hours Per Pay Period'] ?? 0;
			period = fundingSource['Pay Timing'].Period;
			startDate = fundingSource['Pay Timing']['Start Date'] ?? '';
			firstPayDate = fundingSource['Pay Timing']['First Pay Date'] ?? '';
			lastPaid = fundingSource['Pay Timing']['Last Paid'] ?? '';
			endDate = fundingSource['Pay Timing']['End Date'] ?? '';
			errorMessage = '';
		}
	});

	function saveFundingSource() {
		const cleanName = name.trim();
		if (!cleanName) {
			errorMessage = 'Enter a funding source name.';
			return;
		}
		if (cleanName !== fundingSource.Name && budget.current['Funding Sources'].some((source, index) => index !== fundingSourceIndex && source.Name.toLowerCase() === cleanName.toLowerCase())) {
			errorMessage = 'A funding source with that name already exists.';
			return;
		}
		if (!Number.isFinite(rate) || rate <= 0) {
			errorMessage = 'Enter a rate greater than zero.';
			return;
		}
		if (fundingType === 'Hourly' && (!Number.isFinite(hours) || hours <= 0)) {
			errorMessage = 'Enter hours per pay period greater than zero.';
			return;
		}
		budget.current = {
			...budget.current,
			'Funding Sources': budget.current['Funding Sources'].map((source, index) =>
				index === fundingSourceIndex
					? {
							Name: cleanName,
							'Funding Type': fundingType,
							Rate: Number(rate),
							'Hours Per Pay Period': fundingType === 'Hourly' ? Number(hours) : null,
							'Pay Timing': {
								'First Pay Date': firstPayDate || undefined,
								'Last Paid': lastPaid || null,
								'End Date': endDate || null,
								'Period': period,
								'Start Date': startDate || null
							}
						}
					: source
			)
		};
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-[500px]">
		<Dialog.Header>
			<Dialog.Title>Edit Funding Source</Dialog.Title>
			<Dialog.Description>Update the job details and pay schedule for {fundingSource.Name}.</Dialog.Description>
		</Dialog.Header>

		<div class="grid max-h-[65vh] gap-4 overflow-y-auto py-2 pr-1">
			<div class="grid gap-2">
				<Label for={`${idPrefix}-name`}>Name</Label>
				<Input id={`${idPrefix}-name`} bind:value={name} />
			</div>
			<div class="grid gap-2">
				<Label for={`${idPrefix}-type`}>Funding type</Label>
				<Select.Root type="single" bind:value={fundingType}>
					<Select.Trigger id={`${idPrefix}-type`} class="w-full">{fundingType}</Select.Trigger>
					<Select.Content>
						<Select.Item value="Hourly">Hourly</Select.Item>
						<Select.Item value="Salary">Salary</Select.Item>
					</Select.Content>
				</Select.Root>
			</div>
			<div class="grid gap-2">
				<Label for={`${idPrefix}-rate`}>{fundingType === 'Hourly' ? 'Hourly rate' : 'Annual salary'}</Label>
				<Input id={`${idPrefix}-rate`} type="number" min="0.01" step="0.01" bind:value={rate} />
			</div>
			{#if fundingType === 'Hourly'}
				<div class="grid gap-2">
					<Label for={`${idPrefix}-hours`}>Hours per pay period</Label>
					<Input id={`${idPrefix}-hours`} type="number" min="0.01" step="0.25" bind:value={hours} />
				</div>
			{/if}
			<div class="grid gap-2">
				<Label for={`${idPrefix}-period`}>Pay period</Label>
				<Select.Root type="single" bind:value={period}>
					<Select.Trigger id={`${idPrefix}-period`} class="w-full">{period}</Select.Trigger>
					<Select.Content>
						<Select.Item value="Weekly">Weekly</Select.Item>
						<Select.Item value="Biweekly">Biweekly</Select.Item>
						<Select.Item value="Monthly">Monthly</Select.Item>
						<Select.Item value="Yearly">Yearly</Select.Item>
						<Select.Item value="One-time">One-time</Select.Item>
					</Select.Content>
				</Select.Root>
			</div>
			<div class="grid gap-2">
				<Label for={`${idPrefix}-start`}>Start date (optional)</Label>
				<Input id={`${idPrefix}-start`} type="date" bind:value={startDate} />
			</div>
			<div class="grid gap-2">
				<Label for={`${idPrefix}-first-pay`}>Next or first pay date</Label>
				<Input id={`${idPrefix}-first-pay`} type="date" bind:value={firstPayDate} />
			</div>
			<div class="grid gap-2">
				<Label for={`${idPrefix}-last-paid`}>Last paid date (optional)</Label>
				<Input id={`${idPrefix}-last-paid`} type="date" bind:value={lastPaid} />
			</div>
			<div class="grid gap-2">
				<Label for={`${idPrefix}-end`}>End date (optional)</Label>
				<Input id={`${idPrefix}-end`} type="date" bind:value={endDate} />
			</div>
		</div>
		{#if errorMessage}<p class="text-destructive" role="alert">{errorMessage}</p>{/if}
		<Dialog.Footer>
			<Dialog.Close><Button variant="outline">Cancel</Button></Dialog.Close>
			<Button onclick={saveFundingSource}>Save Changes</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
