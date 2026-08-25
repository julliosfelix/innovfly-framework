<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<h1>Users</h1>

{#if form?.error}
	<p class="error">{form.error}</p>
{/if}

<form method="POST" action="?/create" class="create-form">
	<h2>Novo User</h2>
	<label>
		Email
		<input type="email" name="email" required />
	</label>
	<label>
		Senha
		<input type="password" name="password" required />
	</label>
	<label>
		Nome completo
		<input type="text" name="full_name" required />
	</label>
	<label class="checkbox">
		<input type="checkbox" name="is_master_admin" />
		Master Admin
	</label>
	<button type="submit">Criar</button>
</form>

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
				<th></th>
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
					<td>
						{#if user.is_master_admin}
							<span class="muted">Master Admin não pode ser inativado</span>
						{:else if user.is_active}
							<form method="POST" action="?/deactivate">
								<input type="hidden" name="user_id" value={user.id} />
								<button type="submit">Inativar</button>
							</form>
						{/if}
					</td>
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
	.create-form .checkbox {
		flex-direction: row;
		align-items: center;
		gap: 0.5rem;
	}
	.error {
		color: #b91c1c;
	}
	.muted {
		color: #6b7280;
		font-size: 0.9em;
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
