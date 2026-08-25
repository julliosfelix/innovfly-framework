<script lang="ts">
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<h1>Login — InnovFly Platform Admin</h1>

<form method="POST">
	{#if form?.error}
		<p class="error">{form.error}</p>
	{/if}
	<label>
		Email
		<input type="email" name="email" required autocomplete="username" />
	</label>
	<label>
		Senha
		<input type="password" name="password" required autocomplete="current-password" />
	</label>
	<button type="submit">Entrar</button>
</form>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		max-width: 20rem;
	}
	.error {
		color: #b91c1c;
	}
</style>
