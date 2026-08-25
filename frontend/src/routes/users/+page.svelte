<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<h1>Users</h1>

{#if data.users.length === 0}
	<p>Nenhum User cadastrado.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Email</th>
				<th>Nome</th>
				<th>Master Admin</th>
				<th>Ativo</th>
				<th>Criado em</th>
			</tr>
		</thead>
		<tbody>
			{#each data.users as user (user.id)}
				<tr>
					<td>{user.email}</td>
					<td>{user.full_name}</td>
					<td>{user.is_master_admin ? 'Sim' : 'Não'}</td>
					<td>{user.is_active ? 'Sim' : 'Não'}</td>
					<td>{new Date(user.created_at).toLocaleString()}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	table {
		border-collapse: collapse;
		width: 100%;
	}
	th,
	td {
		text-align: left;
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid #ddd;
	}
</style>
