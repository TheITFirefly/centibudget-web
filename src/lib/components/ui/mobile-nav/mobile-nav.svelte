<script>
	import { buttonVariants } from '$lib/components/ui/button/index.js';
	import * as Popover from '$lib/components/ui/popover/index.js';
	import { resolve } from '$app/paths';
	import { Menu, X } from '@lucide/svelte';
	import { afterNavigate } from '$app/navigation';
	import { DarkModeButton } from '$lib/components/ui/dark-mode-button/index.js';
	import { budget, acknowledgedNotifications } from '$lib/shared.svelte';
	import { getActionableItems } from '$lib/actionable-items';

	//Make Navigation Menu close on navigation  in mobile devices
	let open = $state(false);
	const notificationCount = $derived(
		getActionableItems(budget.current, new Date(), acknowledgedNotifications.current)
			.filter((item) => !acknowledgedNotifications.current.includes(item.id)).length
	);
	afterNavigate(() => {
		open = false;
	});

	//Prevent scrolling if the menu is open
	$effect(() => {
		document.body.style.overflow = open ? 'hidden' : '';
	});
</script>

<nav class="fixed top-0 w-full bg-background sm:hidden">
	<div class="flex items-center justify-between px-4 py-2 shadow-md">
		<Popover.Root bind:open>
			<Popover.Trigger
				class={buttonVariants({ variant: 'outline', size: 'icon' })}
				aria-label="Toggle menu"
			>
				{#if open}
					<X />
				{:else}
					<Menu />
				{/if}
			</Popover.Trigger>
			<Popover.Content
				class="bg-background/95 w-(--bits-popover-content-available-width) h-(--bits-popover-content-available-height) rounded-none border-none sm:hidden"
			>
				<a href={resolve('/')} class="block text-2xl font-medium">Home</a>
				<a href={resolve('/funding-sources')} class="block text-2xl font-medium">Funding</a>
				<a href={resolve('/accounts')} class="block text-2xl font-medium">Accounts</a>
				<a href={resolve('/allocations')} class="block text-2xl font-medium">Allocations</a>
				<a href={resolve('/notifications')} class="block text-2xl font-medium">
					Notifications {#if notificationCount > 0}<span aria-hidden="true">({notificationCount})</span><span class="sr-only">, {notificationCount} unacknowledged notifications</span>{/if}
				</a>
				<a href={resolve('/simulation')} class="block text-2xl font-medium">Simulation</a>
				<a href={resolve('/budget-tools')} class="block text-2xl font-medium">Budget Tools</a>
			</Popover.Content>
		</Popover.Root>
		<DarkModeButton></DarkModeButton>
	</div>
</nav>
