<script lang="ts">
	import { api } from '$lib/api';
	import { goto } from '$app/navigation';

	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let error = $state('');
	let success = $state(false);
	let loading = $state(false);

	async function handleSubmit(e: Event) {
		e.preventDefault();
		error = '';
		success = false;

		if (newPassword !== confirmPassword) {
			error = 'New passwords do not match';
			return;
		}
		if ([...newPassword].length < 15 || !newPassword.trim() || new TextEncoder().encode(newPassword).length > 72) {
			error = 'Use at least 15 characters, up to 72 bytes. The password cannot be blank.';
			return;
		}

		loading = true;
		try {
			await api.changePassword(currentPassword, newPassword);
			success = true;
			currentPassword = '';
			newPassword = '';
			confirmPassword = '';
		} catch (e) {
			error = e instanceof Error ? e.message : 'Failed to change password';
		} finally {
			loading = false;
		}
	}
</script>

<div class="max-w-md">
	<h1 class="text-2xl font-medium mb-6">Account</h1>

	<div class="bg-surface border border-border rounded-lg p-6">
		<h2 class="font-medium mb-4">Change Password</h2>

		{#if error}
			<div class="mb-4 p-3 bg-error/10 border border-error/20 rounded-md text-error text-sm">{error}</div>
		{/if}
		{#if success}
			<div class="mb-4 p-3 bg-success/10 border border-success/20 rounded-md text-success text-sm">
				Password changed. All sessions have been signed out.
				<button class="underline" onclick={() => goto('/admin/login')}>Log in again</button>
			</div>
		{:else}
			<form onsubmit={handleSubmit} class="space-y-4">
				<div>
					<label for="current" class="block text-sm text-text-muted mb-1">Current Password</label>
					<input id="current" type="password" bind:value={currentPassword} required class="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent" />
				</div>
				<div>
					<label for="new" class="block text-sm text-text-muted mb-1">New Password</label>
					<input id="new" type="password" bind:value={newPassword} required minlength="15" class="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent" />
				</div>
				<div>
					<label for="confirm" class="block text-sm text-text-muted mb-1">Confirm New Password</label>
					<input id="confirm" type="password" bind:value={confirmPassword} required class="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent" />
				</div>
				<button type="submit" disabled={loading} class="px-4 py-2 bg-text text-bg rounded-md text-sm font-medium disabled:opacity-50">
					{loading ? 'Changing...' : 'Change Password'}
				</button>
			</form>
		{/if}
	</div>
</div>
