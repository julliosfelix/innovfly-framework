<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	function userEmail(userId: string): string {
		return data.users.find((u) => u.id === userId)?.email ?? userId;
	}

	function tenantName(tenantId: string): string {
		return data.tenants.find((t) => t.id === tenantId)?.name ?? tenantId;
	}

	function applicationName(applicationId: string): string {
		return data.applications.find((a) => a.id === applicationId)?.slug ?? applicationId;
	}
</script>

<h1>Memberships</h1>

{#if form?.error}
	<p class="error">{form.error}</p>
{/if}

<form method="POST" action="?/createMembership" class="create-form">
	<h2>Vincular User → Tenant</h2>
	<label>
		User
		<select name="user_id" required>
			<option value="" disabled selected>Selecione</option>
			{#each data.users as user (user.id)}
				<option value={user.id}>{user.email}</option>
			{/each}
		</select>
	</label>
	<label>
		Tenant
		<select name="tenant_id" required>
			<option value="" disabled selected>Selecione</option>
			{#each data.tenants as tenant (tenant.id)}
				<option value={tenant.id}>{tenant.name}</option>
			{/each}
		</select>
	</label>
	<button type="submit">Vincular</button>
</form>

{#if data.memberships.length === 0}
	<p>Nenhuma Membership cadastrada.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>User</th>
				<th>Tenant</th>
				<th>Ativo</th>
				<th>Application Access</th>
				<th>Conceder acesso</th>
			</tr>
		</thead>
		<tbody>
			{#each data.memberships as membership (membership.id)}
				<tr>
					<td>{userEmail(membership.user_id)}</td>
					<td>{tenantName(membership.tenant_id)}</td>
					<td>{membership.is_active ? 'Sim' : 'Não'}</td>
					<td>
						{#if data.accessByMembership[membership.id]?.length}
							{data.accessByMembership[membership.id]
								.map((a) => applicationName(a.application_id))
								.join(', ')}
						{:else}
							—
						{/if}
					</td>
					<td>
						<form method="POST" action="?/grantAccess" class="inline-form">
							<input type="hidden" name="membership_id" value={membership.id} />
							<select name="application_id" required>
								<option value="" disabled selected>Application</option>
								{#each data.applications as application (application.id)}
									<option value={application.id}>{application.slug}</option>
								{/each}
							</select>
							<button type="submit">Conceder</button>
						</form>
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
	.inline-form {
		display: flex;
		gap: 0.5rem;
		align-items: center;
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
