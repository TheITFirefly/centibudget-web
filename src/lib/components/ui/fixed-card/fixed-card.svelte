<script lang="ts">
	import { budget } from '$lib/shared.svelte';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import Separator from '$lib/components/ui/separator/separator.svelte';
	import { EditFixedDialog } from '$lib/components/ui/edit-fixed-dialog/index.js';
	import { Check, X, Pencil, Trash } from '@lucide/svelte';
	import type { Allocation } from '$lib/schemas/budget';

	let {
		fixedAllocation,
		priority = 1,
		showActions = false
	}: {
		fixedAllocation: Allocation;
		priority: number;
		showActions: boolean;
	} = $props();

	let editOpen = $state(false);
	let confirmDelete = $state(false);

	function deleteAllocation() {
		if (!confirmDelete) {
			confirmDelete = true;
			return;
		}

		budget.current = {
			...budget.current,
			Allocations: budget.current.Allocations.filter(
				(allocation) => allocation.Name !== fixedAllocation.Name
			)
		};
		confirmDelete = false;
	}
</script>

<Card.Root role="group" aria-label={`Priority ${priority}: $${fixedAllocation.Amount} is allocated to ${fixedAllocation.Account} (${fixedAllocation.Name})`}>
	<Card.Header aria-hidden="true">
		<Card.Title class="text-center">
			{priority}. 
			{fixedAllocation.Name}
		</Card.Title>
	</Card.Header>

	<Card.Content class="text-center" aria-hidden="true">
		<p class="text-3xl font-bold">${fixedAllocation.Amount}</p>
		<p class="text-sm text-muted-foreground">Linked Account</p>
		<p class="font-medium">{fixedAllocation.Account}</p>
	</Card.Content>

	<Card.Footer>
		{#if showActions}
			{#if confirmDelete}
				<Button variant="ghost" onclick={() => (confirmDelete = false)}>
					<X />
				</Button>
			{:else}
				<Button
					variant="ghost"
					onclick={() => (editOpen = true)}
					aria-label={`Edit fixed allocation ${fixedAllocation.Name}`}
				>
					<Pencil aria-hidden="true" />
				</Button>
				<EditFixedDialog bind:open={editOpen} {fixedAllocation} />
			{/if}

			<Separator orientation="vertical" class="h-6" />

			<Button variant="ghost" onclick={deleteAllocation}>
				{#if confirmDelete}
					<Check />
				{:else}
					<Trash />
				{/if}
			</Button>
		{/if}
	</Card.Footer>
</Card.Root>
