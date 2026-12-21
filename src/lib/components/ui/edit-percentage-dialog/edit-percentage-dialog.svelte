<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Button } from '$lib/components/ui/button/index.js';
	import { budget } from '$lib/shared.svelte';
	import type { Allocation } from '$lib/schemas/budget';
	import { getPriorityGroup, PRIORITY_AFTER_LAST, reorderPriorityGroup } from '$lib/allocation-priority';

	let {
		open = $bindable(),
		percentAllocation
	}: {
		open: boolean;
		percentAllocation: Allocation;
	} = $props();

	let editName = $derived(percentAllocation.Name);
	let editAmount = $derived(percentAllocation.Amount);
	let editAccount = $derived(percentAllocation.Account);
	let prioritizeBefore = $state(PRIORITY_AFTER_LAST);

	const accounts = $derived(budget.current.Accounts);
	const priorityPeers = $derived(getPriorityGroup(budget.current.Allocations));

	$effect(() => {
		if (open) {
			const ordered = getPriorityGroup(budget.current.Allocations);
			const index = ordered.findIndex((item) => item.Name === percentAllocation.Name);
			prioritizeBefore = index === 0
				? percentAllocation.Name
				: ordered[index + 1]?.Name ?? PRIORITY_AFTER_LAST;
		}
	});

	function saveAllocation() {
		const allocations = reorderPriorityGroup(
			budget.current.Allocations,
			percentAllocation.Name,
			prioritizeBefore
		);
		budget.current = {
			...budget.current,
			Allocations: allocations.map((allocation): Allocation =>
				allocation.Name === editName
					? {
							...allocation,
							Amount: editAmount,
							Account: editAccount
						}
					: allocation
			)
		};
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-106.25">
		<Dialog.Header>
			<Dialog.Title>Edit Percentage Allocation</Dialog.Title>
			<Dialog.Description>Update Percentage Allocation Details</Dialog.Description>
		</Dialog.Header>

		<div class="grid gap-4 py-4">
			<div class="grid gap-2">
				<Label for="allocation-name">Name (Cannot be changed)</Label>
				<Input id="allocation-name" readonly bind:value={editName} />
			</div>

			<div class="grid gap-2">
				<Label for="allocation-percent">Percentage</Label>
				<Input id="allocation-percent" type="number" min="0" max="100" bind:value={editAmount} />
			</div>
			<div class="grid gap-2">
				<Label for="allocation-prioritize-before">Prioritize before</Label>
				<Select.Root type="single" bind:value={prioritizeBefore}>
					<Select.Trigger id="allocation-prioritize-before" class="w-full">
						{prioritizeBefore === PRIORITY_AFTER_LAST
							? `After ${priorityPeers.at(-1)?.Name ?? 'the current allocation'}`
							: `Before ${prioritizeBefore}`}
					</Select.Trigger>
					<Select.Content>
						{#each priorityPeers as peer}
							<Select.Item value={peer.Name}>Before {peer.Name}</Select.Item>
						{/each}
						<Select.Item value={PRIORITY_AFTER_LAST}>After {priorityPeers.at(-1)?.Name ?? 'the current allocation'}</Select.Item>
					</Select.Content>
				</Select.Root>
			</div>

			<div class="grid gap-2">
				<Label>Account</Label>
				<Select.Root type="single" bind:value={editAccount}>
					<Select.Trigger class="w-full">
						{editAccount || 'Select an account'}
					</Select.Trigger>

					<Select.Content>
						{#each accounts as account}
							<Select.Item value={account.Name}>
								{account.Name}
							</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
		</div>

		<Dialog.Footer>
			<Dialog.Close>
				<Button variant="outline">Cancel</Button>
			</Dialog.Close>

			<Button onclick={saveAllocation}>Save</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
