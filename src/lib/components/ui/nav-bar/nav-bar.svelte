<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { RouteId } from '$app/types';
	import * as NavigationMenu from '$lib/components/ui/navigation-menu/index.js';
	import { DarkModeButton } from '$lib/components/ui/dark-mode-button/index.js';
	import { budget, acknowledgedNotifications } from '$lib/shared.svelte';
	import { getActionableItems } from '$lib/actionable-items';

	const pathname = $derived(page.url.pathname);
	const isActive = (path: RouteId) => {
		const resolvedPath = resolve(path);
		return pathname === resolvedPath || pathname.startsWith(`${resolvedPath}/`);
	};
	const notificationCount = $derived(
		getActionableItems(budget.current, new Date(), acknowledgedNotifications.current)
			.filter((item) => !acknowledgedNotifications.current.includes(item.id)).length
	);
</script>

<NavigationMenu.Root
  class="bg-background fixed top-0 shadow-md w-full max-w-full hidden sm:flex py-1 z-50"
>
	<NavigationMenu.List class="flex items-center gap-2">
		<NavigationMenu.Item>
			<NavigationMenu.Link
				href={resolve('/')}
				class={isActive('/') ? 'text-primary font-semibold bg-accent' : ''}
				aria-current={isActive('/') ? 'page' : undefined}
			>
				Home
			</NavigationMenu.Link>
		</NavigationMenu.Item>

		<NavigationMenu.Item>
			<NavigationMenu.Link
				href={resolve('/funding-sources')}
				class={isActive('/funding-sources') ? 'text-primary font-semibold bg-accent' : ''}
				aria-current={isActive('/funding-sources') ? 'page' : undefined}
			>
				Funding
			</NavigationMenu.Link>
		</NavigationMenu.Item>

		<NavigationMenu.Item>
			<NavigationMenu.Link
				href={resolve('/accounts')}
				class={isActive('/accounts') ? 'text-primary font-semibold bg-accent' : ''}
				aria-current={isActive('/accounts') ? 'page' : undefined}
			>
				Accounts
			</NavigationMenu.Link>
		</NavigationMenu.Item>

		<NavigationMenu.Item>
			<NavigationMenu.Link
				href={resolve('/allocations')}
				class={isActive('/allocations') ? 'text-primary font-semibold bg-accent' : ''}
				aria-current={isActive('/allocations') ? 'page' : undefined}
			>
				Allocations
			</NavigationMenu.Link>
		</NavigationMenu.Item>

		<NavigationMenu.Item>
			<NavigationMenu.Link
				href={resolve('/notifications')}
				class={isActive('/notifications') ? 'text-primary font-semibold bg-accent' : ''}
				aria-current={isActive('/notifications') ? 'page' : undefined}
			>
				Notifications
				{#if notificationCount > 0}
					<span class="ml-1 inline-flex min-w-5 justify-center rounded-full bg-primary px-1 text-xs text-primary-foreground" aria-hidden="true">{notificationCount}</span>
					<span class="sr-only">{notificationCount} unacknowledged notifications</span>
				{/if}
			</NavigationMenu.Link>
		</NavigationMenu.Item>

		<NavigationMenu.Item>
			<NavigationMenu.Link
				href={resolve('/simulation')}
				class={isActive('/simulation') ? 'text-primary font-semibold bg-accent' : ''}
				aria-current={isActive('/simulation') ? 'page' : undefined}
			>
				Simulation
			</NavigationMenu.Link>
		</NavigationMenu.Item>

		<NavigationMenu.Item>
			<NavigationMenu.Link
				href={resolve('/budget-tools')}
				class={isActive('/budget-tools') ? 'text-primary font-semibold bg-accent' : ''}
				aria-current={isActive('/budget-tools') ? 'page' : undefined}
			>
				Budget Tools
			</NavigationMenu.Link>
		</NavigationMenu.Item>

		<DarkModeButton />
	</NavigationMenu.List>
</NavigationMenu.Root>
