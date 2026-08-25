<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<h1>Tenants</h1>

{#if data.tenants.length === 0}
	<p>Nenhum Tenant cadastrado.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Nome</th>
				<th>Ativo</th>
				<th>Criado em</th>
			</tr>
		</thead>
		<tbody>
			{#each data.tenants as tenant (tenant.id)}
				<tr>
					<td>{tenant.name}</td>
					<td>{tenant.is_active ? 'Sim' : 'Não'}</td>
					<td>{new Date(tenant.created_at).toLocaleString()}</td>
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
