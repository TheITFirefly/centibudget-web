<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { budget } from '$lib/shared.svelte';
	import type { Account } from '$lib/schemas/budget';

	let {
		open = $bindable(),
		account
	}: {
		open: boolean;
		account: Account;
	} = $props();

	function localDate() {
		const date = new Date();
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
	}

	let name = $state('');
	let amount = $state('');
	let date = $state(localDate());
	let errorMessage = $state('');

	$effect(() => {
		if (open) {
			name = '';
			amount = '';
			date = localDate();
			errorMessage = '';
		}
	});

	function addTransaction() {
		const value = Math.round(Number(amount) * 100) / 100;
		if (!name.trim()) {
			errorMessage = 'Enter a transaction name.';
			return;
		}
		if (!Number.isFinite(value) || value <= 0) {
			errorMessage = 'Enter an amount greater than zero.';
			return;
		}
		if (!date) {
			errorMessage = 'Choose a transaction date.';
			return;
		}

		budget.current = {
			...budget.current,
			Accounts: budget.current.Accounts.map((currentAccount) =>
				currentAccount.Name === account.Name
					? {
							...currentAccount,
							Balance: Math.round((currentAccount.Balance - value) * 100) / 100,
							Transactions: [
								...currentAccount.Transactions,
								{ Name: name.trim(), Amount: -value, Date: date }
							]
						}
					: currentAccount
			)
		};
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-[425px]">
		<Dialog.Header>
			<Dialog.Title>Add Transaction</Dialog.Title>
			<Dialog.Description>Record a purchase or withdrawal from {account.Name}.</Dialog.Description>
		</Dialog.Header>

		<div class="grid gap-4 py-4">
			<div class="grid gap-2">
				<Label for="transaction-name-input">Transaction name</Label>
				<Input id="transaction-name-input" placeholder="Groceries" bind:value={name} />
			</div>
			<div class="grid gap-2">
				<Label for="transaction-amount-input">Amount withdrawn</Label>
				<Input id="transaction-amount-input" type="number" min="0.01" step="0.01" bind:value={amount} />
			</div>
			<div class="grid gap-2">
				<Label for="transaction-date-input">Date</Label>
				<Input id="transaction-date-input" type="date" bind:value={date} />
			</div>
		</div>

		{#if errorMessage}<p role="alert" class="text-destructive mb-3">{errorMessage}</p>{/if}
		<Dialog.Footer>
			<Dialog.Close><Button variant="outline">Cancel</Button></Dialog.Close>
			<Button onclick={addTransaction}>Save Transaction</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
