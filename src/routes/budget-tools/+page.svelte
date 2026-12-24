<script lang="ts">
	import Textarea from '$lib/components/ui/textarea/textarea.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Label } from '$lib/components/ui/label';
	import { budget } from '$lib/shared.svelte';
	import { validateBudget } from '$lib/utils';
	import { migrateBudget } from '$lib/schemas/migrations';

	let text = $state(JSON.stringify(budget.current, null, 2));
	let status = $state('');
	let fileInput: HTMLInputElement | undefined;
	let accountName = $state('');
	let clearTransactionsOpen = $state(false);
	let accounts = $derived(budget.current.Accounts);
	let selectedAccount = $derived(accounts.find((account) => account.Name === accountName));

	function reloadFromStorage() {
		text = JSON.stringify(budget.current, null, 2);
		status = 'Reloaded the active budget from local storage.';
	}

	function importJson() {
		try {
			const parsed = migrateBudget(JSON.parse(text));
			const result = validateBudget(parsed);
			if (!result.valid) {
				status = 'Import failed: the budget does not match the current schema.';
				console.error(result.errors);
				return;
			}
			budget.current = parsed;
			text = JSON.stringify(parsed, null, 2);
			status = 'Budget imported successfully.';
		} catch {
			status = 'Import failed: the text is not valid JSON.';
		}
	}

	async function importFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		text = await file.text();
		importJson();
		input.value = '';
	}

	function exportFile() {
		const date = new Date();
		const datePart = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
		const blob = new Blob([JSON.stringify(budget.current, null, 2)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = `budget-${datePart}.json`;
		link.click();
		URL.revokeObjectURL(url);
		status = `Exported budget-${datePart}.json.`;
	}

	function clearTransactions() {
		if (!selectedAccount) return;
		budget.current = {
			...budget.current,
			Accounts: budget.current.Accounts.map((account) =>
				account.Name === selectedAccount.Name ? { ...account, Transactions: [] } : account
			)
		};
		text = JSON.stringify(budget.current, null, 2);
		status = `Cleared transaction history for ${selectedAccount.Name}. Its balance was preserved.`;
		clearTransactionsOpen = false;
	}
</script>

<svelte:head>
	<title>Budget Tools - CentiBudget</title>
</svelte:head>

<div class="mx-auto max-w-6xl px-3 sm:px-5">
	<h1 class="my-4 text-3xl font-semibold sm:text-4xl">Budget Tools</h1>
	<p class="mb-4 text-muted-foreground">View, edit, import, and export your budget data.</p>

	<div
		class="sticky top-14 z-40 -mx-3 border-y bg-background/95 px-3 py-3 backdrop-blur sm:-mx-5 sm:px-5"
	>
		<div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
			<Button onclick={() => fileInput?.click()}>Import file</Button>
			<input
				bind:this={fileInput}
				class="sr-only"
				type="file"
				accept="application/json,.json"
				aria-label="Choose a budget JSON file"
				onchange={importFile}
			/>
			<Button variant="outline" onclick={exportFile}>Export file</Button>
			<Button variant="outline" onclick={importJson}>Apply JSON</Button>
			<Button variant="outline" onclick={reloadFromStorage}>Reload</Button>
		</div>
		{#if status}
			<p class="mt-2 text-sm" role="status" aria-live="polite">{status}</p>
		{/if}
	</div>

	<details class="my-6 rounded-lg border bg-card p-4">
		<summary class="cursor-pointer font-semibold">Advanced actions</summary>
		<div class="mt-4 grid gap-3 sm:max-w-lg">
			<p class="text-sm text-muted-foreground">
				Clear transaction history for one account to reduce local storage size. The account’s
				current balance will stay the same.
			</p>
			<Label for="transaction-account-selector">Account</Label>
			<Select.Root type="single" bind:value={accountName}>
				<Select.Trigger id="transaction-account-selector" class="w-full"
					>{accountName || 'Select an account'}</Select.Trigger
				>
				<Select.Content>
					{#each accounts as account}
						<Select.Item value={account.Name}
							>{account.Name} ({account.Transactions.length} transactions)</Select.Item
						>
					{/each}
				</Select.Content>
			</Select.Root>
			<Button
				variant="destructive"
				disabled={!selectedAccount || selectedAccount.Transactions.length === 0}
				onclick={() => (clearTransactionsOpen = true)}
			>
				Clear account transactions
			</Button>
		</div>
	</details>

	<label for="budget-json-input" class="mt-4 block font-medium">Budget JSON</label>
	<Textarea
		id="budget-json-input"
		bind:value={text}
		class="mt-2 min-h-[65vh] w-full resize-y font-mono text-xs leading-relaxed sm:text-sm"
		spellcheck="false"
	/>
</div>

<Dialog.Root bind:open={clearTransactionsOpen}>
	{#if selectedAccount}
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Clear transactions for {selectedAccount.Name}?</Dialog.Title>
				<Dialog.Description>
					This permanently removes {selectedAccount.Transactions.length} transaction records from this
					account. Its current balance will remain {selectedAccount.Balance}.
				</Dialog.Description>
			</Dialog.Header>
			<Dialog.Footer>
				<Dialog.Close><Button variant="outline">Cancel</Button></Dialog.Close>
				<Button variant="destructive" onclick={clearTransactions}>Clear transactions</Button>
			</Dialog.Footer>
		</Dialog.Content>
	{/if}
</Dialog.Root>
