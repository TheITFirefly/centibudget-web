<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Label } from '$lib/components/ui/label';
	import { budget, acknowledgedNotifications } from '$lib/shared.svelte';
	import { getActionableItems, formatMoney, type ActionableItem } from '$lib/actionable-items';
	import { getPriorityGroup } from '$lib/allocation-priority';

	let actionableItems = $derived(
		getActionableItems(budget.current, new Date(), acknowledgedNotifications.current)
			.filter((item) => !acknowledgedNotifications.current.includes(item.id))
	);
	let selectedItem = $state<ActionableItem | null>(null);
	let paydayDialogOpen = $state(false);
	let paidAmount = $state('');
	let paidDate = $state('');
	let remainderAccount = $state('');
	let errorMessage = $state('');
	let accounts = $derived(budget.current.Accounts);

	function openPayday(item: Extract<ActionableItem, { kind: 'payday' }>) {
		selectedItem = item;
		paidAmount = item.suggestedAmount.toFixed(2);
		paidDate = item.expectedDate;
		remainderAccount = accounts[0]?.Name ?? '';
		errorMessage = '';
		paydayDialogOpen = true;
	}

	function acknowledge(id: string) {
		acknowledgedNotifications.current = [...acknowledgedNotifications.current, id];
		selectedItem = null;
		paydayDialogOpen = false;
	}

	function savePayday() {
		if (!selectedItem || selectedItem.kind !== 'payday') return;
		const total = Math.round(Number(paidAmount) * 100) / 100;
		if (!Number.isFinite(total) || total <= 0) {
			errorMessage = 'Enter a payment amount greater than zero.';
			return;
		}
		if (!paidDate || !remainderAccount) {
			errorMessage = 'Choose a payment date and an account for unallocated income.';
			return;
		}

		let remaining = total;
		const deposits: { account: string; amount: number; name: string }[] = [];
		for (const allocation of getPriorityGroup(budget.current.Allocations)) {
			if (allocation.Type === 'Fixed') {
				const amount = Math.min(remaining, Math.max(0, Math.round(allocation.Amount * 100) / 100));
				if (amount > 0) deposits.push({ account: allocation.Account, amount, name: allocation.Name });
				remaining = Math.round((remaining - amount) * 100) / 100;
			} else {
				const amount = Math.min(remaining, Math.max(0, Math.round(remaining * allocation.Amount) / 100));
				if (amount > 0) deposits.push({ account: allocation.Account, amount, name: allocation.Name });
				remaining = Math.round((remaining - amount) * 100) / 100;
			}
		}
		if (remaining > 0) deposits.push({ account: remainderAccount, amount: remaining, name: `Unallocated income (${selectedItem.name})` });

		const updatedAccounts = budget.current.Accounts.map((account) => {
			const accountDeposits = deposits.filter((deposit) => deposit.account === account.Name);
			if (account.Name !== remainderAccount && accountDeposits.length === 0) return account;
			return {
				...account,
				Balance: account.Balance + accountDeposits.reduce((sum, deposit) => sum + deposit.amount, 0),
				Transactions: [
					...account.Transactions,
					...accountDeposits.map((deposit) => ({ Name: deposit.name, Amount: deposit.amount, Date: paidDate }))
				]
			};
		});
		budget.current = {
			...budget.current,
			Accounts: updatedAccounts,
			'Funding Sources': budget.current['Funding Sources'].map((source) =>
				source.Name === selectedItem?.name
					? { ...source, 'Pay Timing': { ...source['Pay Timing'], 'Last Paid': paidDate } }
					: source
			)
		};
		acknowledge(selectedItem.id);
	}

	function markSubscriptionPaid(item: Extract<ActionableItem, { kind: 'subscription' }>) {
		budget.current = {
			...budget.current,
			Accounts: budget.current.Accounts.map((account) => account.Name === item.allocation.Account
				? {
					...account,
					Balance: account.Balance - item.amount,
					Transactions: [...account.Transactions, { Name: item.name, Amount: -item.amount, Date: item.expectedDate }]
				}
				: account),
			Allocations: budget.current.Allocations.map((allocation) => allocation.Name === item.name && allocation.Type === 'Subscription'
				? { ...allocation, 'Last Paid': item.expectedDate }
				: allocation)
		};
		acknowledge(item.id);
	}
</script>

<svelte:head><title>Notifications - CentiBudget</title></svelte:head>

<h1 class="text-4xl text-heading text-center">Notifications</h1>
{#if actionableItems.length === 0}
	<p class="text-center text-muted-foreground py-10">You’re all caught up.</p>
{:else}
	<ul class="max-w-3xl mx-auto px-4 py-6 space-y-4">
		{#each actionableItems as item (item.id)}
			<li class="rounded-xl border bg-card p-4 space-y-3">
				{#if item.kind === 'payday'}
					<h2 class="text-xl font-semibold">Payment expected: {item.name}</h2>
					<p>Expected {item.expectedDate}. Suggested amount {formatMoney(item.suggestedAmount)}.</p>
					<Button onclick={() => openPayday(item)}>Verify payment</Button>
				{:else}
					<h2 class="text-xl font-semibold">Subscription due: {item.name}</h2>
					<p>{formatMoney(item.amount)} expected {item.expectedDate} from {item.allocation.Account}.</p>
					<div class="flex gap-2">
						<Button onclick={() => markSubscriptionPaid(item)}>Mark paid</Button>
						<Button variant="outline" onclick={() => acknowledge(item.id)}>Skip this time</Button>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<Dialog.Root bind:open={paydayDialogOpen}>
	{#if selectedItem?.kind === 'payday'}
		<Dialog.Content class="sm:max-w-lg">
			<Dialog.Header>
				<Dialog.Title>Verify payment: {selectedItem.name}</Dialog.Title>
				<Dialog.Description>Expected date {selectedItem.expectedDate}; suggested amount {formatMoney(selectedItem.suggestedAmount)}.</Dialog.Description>
			</Dialog.Header>
			<div class="grid gap-4 py-4">
				<div class="grid gap-1">
					<Label for="verified-pay-amount">Amount received</Label>
					<Input id="verified-pay-amount" type="number" min="0.01" step="0.01" bind:value={paidAmount} />
				</div>
				<div class="grid gap-1">
					<Label for="verified-pay-date">Date received</Label>
					<Input id="verified-pay-date" type="date" bind:value={paidDate} />
				</div>
				<div class="grid gap-1">
					<Label>Account for unallocated income</Label>
					<Select.Root type="single" bind:value={remainderAccount}>
						<Select.Trigger class="w-full">{remainderAccount || 'Select an account'}</Select.Trigger>
						<Select.Content>{#each accounts as account}<Select.Item value={account.Name}>{account.Name}</Select.Item>{/each}</Select.Content>
					</Select.Root>
				</div>
			</div>
			{#if errorMessage}<p role="alert" class="text-destructive mb-3">{errorMessage}</p>{/if}
			<Dialog.Footer>
				<Dialog.Close><Button variant="outline">Cancel</Button></Dialog.Close>
				<Button onclick={savePayday}>Apply allocations</Button>
			</Dialog.Footer>
		</Dialog.Content>
	{/if}
</Dialog.Root>
