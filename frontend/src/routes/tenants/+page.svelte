<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<h1>Tenants</h1>

{#if form?.error}
	<p class="error">{form.error}</p>
{/if}

<form method="POST" action="?/create" class="create-form">
	<h2>Novo Tenant</h2>
	<label>
		Nome
		<input type="text" name="name" required />
	</label>
	<button type="submit">Criar</button>
</form>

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
	.create-form {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 20rem;
		margin-bottom: 1.5rem;
	}
	.error {
		color: #b91c1c;
	}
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
