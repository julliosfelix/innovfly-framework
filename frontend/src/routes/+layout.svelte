<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import type { LayoutData } from './$types';
	import type { Snippet } from 'svelte';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>InnovFly Platform Admin</title>
</svelte:head>

{#if data.user}
	<header>
		<nav>
			<a href="/">Dashboard</a>
			<a href="/users">Users</a>
			<a href="/tenants">Tenants</a>
			<a href="/applications">Applications</a>
			<a href="/memberships">Memberships</a>
		</nav>
		<div class="session">
			<span>{data.user.email}</span>
			<form method="POST" action="/logout">
				<button type="submit">Sair</button>
			</form>
		</div>
	</header>
{/if}

<main>
	{@render children()}
</main>

<style>
	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.75rem 1.5rem;
		border-bottom: 1px solid #ddd;
	}
	nav {
		display: flex;
		gap: 1rem;
	}
	.session {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	main {
		padding: 1.5rem;
	}
</style>
