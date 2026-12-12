'use client';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useState } from 'react';

export default function Page() {
	const router = useRouter();

	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [error, setError] = useState('');
	const [success, setSuccess] = useState(false);
	const [loading, setLoading] = useState(false);

	async function handleSubmit(e: React.SyntheticEvent) {
		e.preventDefault();
		setError('');
		setSuccess(false);

		if (newPassword !== confirmPassword) {
			setError('New passwords do not match');
			return;
		}
		if (
			[...newPassword].length < 15 ||
			!newPassword.trim() ||
			new TextEncoder().encode(newPassword).length > 72
		) {
			setError('Use at least 15 characters, up to 72 bytes. The password cannot be blank.');
			return;
		}

		setLoading(true);
		try {
			await api.changePassword(currentPassword, newPassword);
			setSuccess(true);
			setCurrentPassword('');
			setNewPassword('');
			setConfirmPassword('');
		} catch (e) {
			setError(e instanceof Error ? e.message : 'Failed to change password');
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="max-w-md">
			<h1 className="text-2xl font-medium mb-6">Account</h1>

			<div className="bg-surface border border-border rounded-lg p-6">
				<h2 className="font-medium mb-4">Change Password</h2>

				{error ? (
					<div className="mb-4 p-3 bg-error/10 border border-error/20 rounded-md text-error text-sm">
						{error}
					</div>
				) : null}
				{success ? (
					<div className="mb-4 p-3 bg-success/10 border border-success/20 rounded-md text-success text-sm">
						Password changed. All sessions have been signed out.
						<button className="underline" onClick={() => router.replace('/admin/login')}>
							Log in again
						</button>
					</div>
				) : (
					<form onSubmit={handleSubmit} className="space-y-4">
						<div>
							<label htmlFor="current" className="block text-sm text-text-muted mb-1">
								Current Password
							</label>
							<input
								id="current"
								type="password"
								value={currentPassword}
								onChange={(e) => setCurrentPassword(e.target.value)}
								required
								className="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent"
							/>
						</div>
						<div>
							<label htmlFor="new" className="block text-sm text-text-muted mb-1">
								New Password
							</label>
							<input
								id="new"
								type="password"
								value={newPassword}
								onChange={(e) => setNewPassword(e.target.value)}
								required
								minLength={15}
								className="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent"
							/>
						</div>
						<div>
							<label htmlFor="confirm" className="block text-sm text-text-muted mb-1">
								Confirm New Password
							</label>
							<input
								id="confirm"
								type="password"
								value={confirmPassword}
								onChange={(e) => setConfirmPassword(e.target.value)}
								required
								className="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent"
							/>
						</div>
						<button
							type="submit"
							disabled={loading}
							className="px-4 py-2 bg-text text-bg rounded-md text-sm font-medium disabled:opacity-50"
						>
							{loading ? 'Changing...' : 'Change Password'}
						</button>
					</form>
				)}
			</div>
		</div>
	);
}
