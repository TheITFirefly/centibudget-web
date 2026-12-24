<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { budget, simulationBudget } from '$lib/shared.svelte';
	import { formatCurrency } from '$lib/formatters';
	import { localToday, simulateBudget } from '$lib/simulation';
	import { getPriorityGroup } from '$lib/allocation-priority';
	import type { Allocation, AllocationPeriod, AllocationType, Budget } from '$lib/schemas/budget';

	let endDate = $state('');
	let unallocatedAccount = $state('');
	let name = $state('');
	let kind = $state<'Fixed' | 'Percentage' | 'Subscription'>('Fixed');
	let amount = $state('');
	let accountName = $state('');
	let period = $state<AllocationPeriod>('Monthly');
	let lastPaid = $state('');
	let errorMessage = $state('');
	let simulation = $derived(simulationBudget.current);
	let simulationSavingsGoals = $derived(
		simulation?.Allocations.filter((allocation) => allocation.Type === 'Savings Goal') ?? []
	);
	let simulationOtherAllocations = $derived(
		simulation?.Allocations.filter((allocation) => allocation.Type !== 'Savings Goal') ?? []
	);
	let result = $derived(
		simulation && endDate ? simulateBudget(simulation, endDate, unallocatedAccount) : null
	);

	$effect(() => {
		if (!endDate) {
			const date = new Date();
			date.setFullYear(date.getFullYear() + 1);
			endDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
		}
		if (simulation && !unallocatedAccount) unallocatedAccount = simulation.Accounts[0]?.Name ?? '';
	});

	function startSimulation() {
		const copy = JSON.parse(JSON.stringify(budget.current)) as Budget;
		simulationBudget.current = copy;
		unallocatedAccount = copy.Accounts[0]?.Name ?? '';
		name = '';
		errorMessage = '';
	}

	function discardSimulation() {
		simulationBudget.current = null;
		unallocatedAccount = '';
		name = '';
		errorMessage = '';
	}

	function addSimulationAllocation() {
		if (!simulation) return;
		const cleanName = name.trim();
		const value = Math.round(Number(amount) * 100) / 100;
		if (!cleanName || simulation.Allocations.some((item) => item.Name === cleanName)) {
			errorMessage = 'Enter a unique allocation name.';
			return;
		}
		if (!accountName || !Number.isFinite(value) || value <= 0) {
			errorMessage = 'Choose an account and enter an amount greater than zero.';
			return;
		}
		if (kind === 'Percentage' && value > 100) {
			errorMessage = 'A percentage must be 100 or less.';
			return;
		}
		const allocation: Allocation = {
			Name: cleanName,
			Type: kind,
			Period: kind === 'Subscription' ? period : kind === 'Percentage' ? 'Constant' : 'One-time',
			'Last Paid': kind === 'Subscription' ? (lastPaid || null) : null,
			Amount: value,
			Account: accountName,
			...(['Fixed', 'Percentage'].includes(kind)
				? { Priority: Math.max(0, ...simulation.Allocations.map((item) => item.Priority ?? 0)) + 1 }
				: {})
		};
		simulationBudget.current = { ...simulation, Allocations: [...simulation.Allocations, allocation] };
		name = '';
		amount = '';
		errorMessage = '';
	}

	function removeAllocation(allocationName: string) {
		if (!simulation) return;
		const remaining = simulation.Allocations.filter((item) => item.Name !== allocationName);
		const ordered = getPriorityGroup(remaining);
		const priorities = new Map(ordered.map((item, index) => [item.Name, index + 1] as const));
		simulationBudget.current = {
			...simulation,
			Allocations: remaining.map((item) =>
				item.Type === 'Fixed' || item.Type === 'Percentage'
					? { ...item, Priority: priorities.get(item.Name) ?? item.Priority }
					: item
			)
		};
	}
</script>

<svelte:head><title>Simulation - CentiBudget</title></svelte:head>

<h1 class="text-4xl text-heading text-center">Budget Simulation</h1>
<p class="mx-auto my-3 max-w-3xl px-4 text-center text-muted-foreground">
	Plan future account balances from scheduled income and subscriptions. Changes here stay in a separate simulation budget.
</p>

{#if !simulation}
	<div class="mx-auto mt-8 max-w-xl rounded-xl border bg-card p-6 text-center">
		<h2 class="text-2xl font-semibold">Start a simulation</h2>
		<p class="my-3">This creates a separate copy of your active budget for planning.</p>
		<Button onclick={startSimulation}>Create simulation copy</Button>
	</div>
{:else}
	<div class="mx-auto max-w-6xl space-y-8 px-4 py-6">
		<section aria-labelledby="simulation-controls-heading" class="rounded-xl border bg-card p-5">
			<div class="flex flex-wrap items-end gap-4">
				<div class="grid gap-2">
					<label for="simulation-end-date" class="text-sm font-medium">Simulate through</label>
					<input id="simulation-end-date" class="h-10 rounded-md border bg-background px-3" type="date" min={localToday()} bind:value={endDate} />
				</div>
				<div class="grid min-w-56 flex-1 gap-2">
					<label class="text-sm font-medium">Unallocated income goes to</label>
					<Select.Root type="single" bind:value={unallocatedAccount}>
						<Select.Trigger class="w-full">{unallocatedAccount || 'Select an account'}</Select.Trigger>
						<Select.Content>{#each simulation.Accounts as account}<Select.Item value={account.Name}>{account.Name}</Select.Item>{/each}</Select.Content>
					</Select.Root>
				</div>
				<Button variant="outline" onclick={discardSimulation}>Discard simulation</Button>
			</div>
		</section>

		<section aria-labelledby="account-results-heading">
			<h2 id="account-results-heading" class="mb-4 text-2xl font-semibold">Projected accounts</h2>
			{#if result}
				<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{#each result.accounts as account}
						<li class="rounded-xl border bg-card p-5">
							<h3 class="font-semibold">{account.name}</h3>
							<p class="mt-2 text-sm text-muted-foreground">Starting balance {formatCurrency(account.startBalance)}</p>
							<p class="text-2xl font-bold">{formatCurrency(account.endBalance)}</p>
							<p class={account.change > 0 ? 'font-medium text-green-700 dark:text-green-400' : account.change < 0 ? 'font-medium text-red-700 dark:text-red-400' : 'font-medium text-muted-foreground'}>
								{account.change > 0 ? '+' : ''}{formatCurrency(account.change)} {account.change > 0 ? 'net gain' : account.change < 0 ? 'net loss' : 'no change'}
							</p>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section aria-labelledby="simulation-allocations-heading" class="space-y-4">
			{#if simulationSavingsGoals.length > 0}
				<section aria-labelledby="simulation-goals-heading" class="space-y-3">
					<h2 id="simulation-goals-heading" class="text-2xl font-semibold">Savings goals</h2>
					<ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{#each simulationSavingsGoals as goal}
							{@const projectedBalance = result?.accounts.find((account) => account.name === goal.Account)?.endBalance ?? 0}
							{@const willBeMet = projectedBalance >= goal.Amount}
							<li class="rounded-xl border bg-card p-4">
								<h3 class="font-semibold">{goal.Name}</h3>
								<p class="text-sm text-muted-foreground">{formatCurrency(projectedBalance)} of {formatCurrency(goal.Amount)} in {goal.Account}</p>
								<p class={willBeMet ? 'mt-2 font-medium text-green-700 dark:text-green-400' : 'mt-2 font-medium text-amber-700 dark:text-amber-400'}>
									{willBeMet ? 'Projected to be met' : 'Not projected to be met'}
								</p>
							</li>
						{/each}
					</ul>
				</section>
			{/if}

			<h2 id="simulation-allocations-heading" class="text-2xl font-semibold">Simulation allocations and subscriptions</h2>
			<ul class="space-y-2">
				{#each simulationOtherAllocations as allocation}
					<li class="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
						<span class="font-medium">{allocation.Name}</span>
						<span class="text-sm text-muted-foreground">{allocation.Type} · {allocation.Type === 'Percentage' ? `${allocation.Amount}%` : formatCurrency(allocation.Amount)} · {allocation.Account}</span>
						<Button class="ml-auto" variant="outline" aria-label={`Remove ${allocation.Name} from simulation`} onclick={() => removeAllocation(allocation.Name)}>{allocation.Type === 'Subscription' ? 'Cancel subscription' : 'Remove from simulation'}</Button>
					</li>
				{/each}
			</ul>

			<form class="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3" onsubmit={(event) => { event.preventDefault(); addSimulationAllocation(); }}>
				<h3 class="text-lg font-semibold sm:col-span-2 lg:col-span-3">Add to simulation</h3>
				<div class="grid gap-1"><label for="sim-allocation-name">Name</label><input id="sim-allocation-name" class="h-10 rounded-md border bg-background px-3" bind:value={name} /></div>
				<div class="grid gap-1"><label for="sim-allocation-type">Type</label><select id="sim-allocation-type" class="h-10 rounded-md border bg-background px-3" bind:value={kind}><option value="Fixed">Fixed</option><option value="Percentage">Percentage</option><option value="Subscription">Subscription</option></select></div>
				<div class="grid gap-1"><label for="sim-allocation-amount">{kind === 'Percentage' ? 'Percent' : 'Amount'}</label><input id="sim-allocation-amount" class="h-10 rounded-md border bg-background px-3" type="number" min="0.01" step="0.01" bind:value={amount} /></div>
				<div class="grid gap-1"><label for="sim-allocation-account">Account</label><select id="sim-allocation-account" class="h-10 rounded-md border bg-background px-3" bind:value={accountName}><option value="">Select account</option>{#each simulation.Accounts as account}<option value={account.Name}>{account.Name}</option>{/each}</select></div>
				{#if kind === 'Subscription'}
					<div class="grid gap-1"><label for="sim-sub-period">Period</label><select id="sim-sub-period" class="h-10 rounded-md border bg-background px-3" bind:value={period}><option>Weekly</option><option>Biweekly</option><option>Monthly</option><option>Yearly</option></select></div>
					<div class="grid gap-1"><label for="sim-sub-last-paid">Last paid</label><input id="sim-sub-last-paid" class="h-10 rounded-md border bg-background px-3" type="date" bind:value={lastPaid} /></div>
				{/if}
				{#if errorMessage}<p class="text-destructive sm:col-span-2 lg:col-span-3" role="alert">{errorMessage}</p>{/if}
				<div class="sm:col-span-2 lg:col-span-3"><Button type="submit">Add to simulation</Button></div>
			</form>
		</section>
	</div>
{/if}
