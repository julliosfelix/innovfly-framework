<script lang="ts">
	import type { LayoutData } from './$types';

	let { data }: { data: LayoutData } = $props();
</script>

<h1>Dashboard</h1>
<p>Bem-vindo(a), {data.user?.full_name}.</p>

<ul>
	<li><a href="/users">Users</a></li>
	<li><a href="/tenants">Tenants</a></li>
	<li><a href="/applications">Applications</a></li>
</ul>
