'use client';
import { api, setAccessToken } from '@/lib/api';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Page() {
	const router = useRouter();

	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(false);

	async function handleSubmit(e: React.SyntheticEvent) {
		e.preventDefault();
		setError('');
		setLoading(true);
		try {
			const res = await api.login(email, password);
			setAccessToken(res.access_token);
			router.push('/admin');
		} catch (e) {
			setError(e instanceof Error ? e.message : 'Login failed');
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="min-h-screen flex items-center justify-center">
			<div className="w-full max-w-sm p-8">
				<h1 className="text-2xl font-medium mb-6">Admin Login</h1>

				{error ? (
					<div className="mb-4 p-3 bg-error/10 border border-error/20 rounded-md text-error text-sm">
						{error}
					</div>
				) : null}

				<form onSubmit={handleSubmit} className="space-y-4">
					<div>
						<label htmlFor="email" className="block text-sm text-text-muted mb-1">
							Email
						</label>
						<input
							id="email"
							type="email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							required
							className="w-full px-3 py-2 bg-surface border border-border rounded-md text-text focus:outline-none focus:border-accent"
						/>
					</div>
					<div>
						<label htmlFor="password" className="block text-sm text-text-muted mb-1">
							Password
						</label>
						<input
							id="password"
							type="password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							required
							className="w-full px-3 py-2 bg-surface border border-border rounded-md text-text focus:outline-none focus:border-accent"
						/>
					</div>
					<button
						type="submit"
						disabled={loading}
						className="w-full py-2 bg-text text-bg rounded-md font-medium hover:bg-text/90 transition-colors disabled:opacity-50"
					>
						{loading ? 'Logging in...' : 'Log in'}
					</button>
				</form>
			</div>
		</div>
	);
}
