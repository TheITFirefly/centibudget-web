<script lang="ts">
	import { formatCurrency } from '$lib/formatters';
	import type { Account } from '$lib/schemas/budget';
	import { Button } from '$lib/components/ui/button/index.js';
	import { ShoppingCart } from '@lucide/svelte';
	import { AddTransactionDialog } from '$lib/components/ui/add-transaction-dialog/index.js';

	let {
		account
	}: {
		account: Account;
	} = $props();

	const balance = $derived(account.Balance ?? 0);
	const formattedBalance = $derived(formatCurrency(balance));
	let transactionDialogOpen = $state(false);
</script>

<div
	class="h-40 w-40 border rounded-lg flex flex-col overflow-hidden transition-all duration-300 bg-card"
>
	<!-- Header -->
	<div class="text-center font-semibold py-2 border-b">
		{account.Name}
	</div>

	<!-- Body -->
	<div class="flex-1 flex items-center justify-center text-lg font-bold">
		{formattedBalance}
	</div>
	<div class="flex justify-center border-t">
		<Button
			variant="ghost"
			class="w-full rounded-none"
			aria-label={`Make a purchase or withdrawal from ${account.Name}`}
			onclick={() => (transactionDialogOpen = true)}
		>
			<ShoppingCart aria-hidden="true" />
		</Button>
	</div>
</div>

<AddTransactionDialog bind:open={transactionDialogOpen} {account} />
