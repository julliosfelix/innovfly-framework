<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<h1>Applications</h1>

{#if data.applications.length === 0}
	<p>Nenhuma Application cadastrada.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Slug</th>
				<th>Nome</th>
				<th>Criado em</th>
			</tr>
		</thead>
		<tbody>
			{#each data.applications as application (application.id)}
				<tr>
					<td>{application.slug}</td>
					<td>{application.name}</td>
					<td>{new Date(application.created_at).toLocaleString()}</td>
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
