<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { budget } from '$lib/shared.svelte';
	import type { Allocation } from '$lib/schemas/budget';

	let {
		open = $bindable(),
		savingsGoalAllocation,
		accountBalance
	}: {
		open: boolean;
		savingsGoalAllocation: Allocation;
		accountBalance: number;
	} = $props();

	let amount = $state('');
	let errorMessage = $state('');

	$effect(() => {
		if (open) {
			amount = savingsGoalAllocation.Amount.toFixed(2);
			errorMessage = '';
		}
	});

	function completeGoal() {
		const withdrawal = Math.round(Number(amount) * 100) / 100;
		if (!Number.isFinite(withdrawal) || withdrawal <= 0) {
			errorMessage = 'Enter an amount greater than zero.';
			return;
		}
		if (withdrawal > accountBalance) {
			errorMessage = 'The amount cannot exceed the current account balance.';
			return;
		}

		const transactionDate = new Date();
		const date = `${transactionDate.getFullYear()}-${String(transactionDate.getMonth() + 1).padStart(2, '0')}-${String(transactionDate.getDate()).padStart(2, '0')}`;
		budget.current = {
			...budget.current,
			Accounts: budget.current.Accounts.map((account) =>
				account.Name === savingsGoalAllocation.Account
					? {
							...account,
							Balance: Math.round((account.Balance - withdrawal) * 100) / 100,
							Transactions: [
								...account.Transactions,
								{
									Name: `Achieved: ${savingsGoalAllocation.Name}`,
									Amount: -withdrawal,
									Date: date
								}
							]
						}
					: account
			),
			Allocations: budget.current.Allocations.filter(
				(allocation) => allocation.Name !== savingsGoalAllocation.Name
			)
		};
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-[425px]">
		<Dialog.Header>
			<Dialog.Title>Complete {savingsGoalAllocation.Name}?</Dialog.Title>
			<Dialog.Description>
				This withdraws money from {savingsGoalAllocation.Account} and removes this savings goal.
			</Dialog.Description>
		</Dialog.Header>

		<div class="grid gap-2 py-4">
			<Label for="goal-withdrawal-amount">Amount to withdraw (up to the current balance)</Label>
			<Input
				id="goal-withdrawal-amount"
				type="number"
				min="0.01"
				max={accountBalance}
				step="0.01"
				bind:value={amount}
			/>
		</div>
		{#if errorMessage}<p role="alert" class="text-destructive mb-3">{errorMessage}</p>{/if}
		<Dialog.Footer>
			<Dialog.Close><Button variant="outline">Cancel</Button></Dialog.Close>
			<Button onclick={completeGoal}>Confirm and remove goal</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
