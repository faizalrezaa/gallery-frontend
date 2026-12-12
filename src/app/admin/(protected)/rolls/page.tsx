'use client';
import { api } from '@/lib/api';
import type { Roll } from '@/lib/types';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PrivateImage from '@/components/admin/PrivateImage';

export default function Page() {
	const router = useRouter();

	const [rolls, setRolls] = useState<Roll[]>([]);
	const [loading, setLoading] = useState(true);
	const [creating, setCreating] = useState(false);

	useEffect(() => {
		loadRolls();
	}, []);

	async function loadRolls() {
		try {
			setRolls(await api.getRolls());
		} catch (e) {
			console.error('Failed to load rolls:', e);
		} finally {
			setLoading(false);
		}
	}

	async function handleCreate() {
		setCreating(true);
		try {
			const roll = await api.createRoll({ title: 'Untitled Roll' });
			router.push(`/admin/rolls/${roll.id}`);
		} catch (e) {
			console.error('Failed to create roll:', e);
		} finally {
			setCreating(false);
		}
	}

	return (
		<div>
			<div className="flex items-center justify-between mb-6">
				<h1 className="text-2xl font-medium">Rolls</h1>
				<button
					onClick={handleCreate}
					disabled={creating}
					className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-md text-sm font-medium transition-colors disabled:opacity-50"
				>
					{creating ? 'Creating...' : '+ New Roll'}
				</button>
			</div>

			{loading ? (
				<p className="text-text-muted">Loading...</p>
			) : rolls.length === 0 ? (
				<div className="text-center py-16 bg-surface border border-border rounded-lg">
					<p className="text-text-muted mb-4">No rolls yet. Create one to get started.</p>
					<button
						onClick={handleCreate}
						disabled={creating}
						className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-md text-sm font-medium transition-colors disabled:opacity-50"
					>
						{creating ? 'Creating...' : '+ New Roll'}
					</button>
				</div>
			) : (
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
					{rolls.map((roll) => {
						return (
							<Link
								key={roll.id}
								href={`/admin/rolls/${roll.id}`}
								className="bg-surface border border-border rounded-lg overflow-hidden hover:border-text-muted/30 transition-colors group"
							>
								{roll.cover_url ? (
									<div className="aspect-[3/2] overflow-hidden">
										<PrivateImage
											path={roll.cover_url}
											alt={roll.title}
											className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
										/>
									</div>
								) : (
									<div className="aspect-[3/2] bg-surface-hover flex items-center justify-center">
										<span className="text-text-muted/40 text-sm">No cover</span>
									</div>
								)}
								<div className="p-4">
									<div className="flex items-center gap-2 mb-1">
										<h2 className="font-semibold text-text">{roll.title}</h2>
										<span
											className={`px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide ${roll.published ? 'bg-success/15 text-success' : 'bg-amber-500/15 text-amber-400'}`}
										>
											{roll.published ? 'Published' : 'Draft'}
										</span>
									</div>
									{roll.camera || roll.film_stock ? (
										<p className="text-sm text-text-muted">
											{[roll.camera, roll.film_stock].filter(Boolean).join(' \u00b7 ')}
										</p>
									) : null}
									<p className="text-xs text-text-muted/60 mt-1">
										{roll.photo_count ?? 0} photo{(roll.photo_count ?? 0) !== 1 ? 's' : ''}
									</p>
								</div>
							</Link>
						);
					})}
				</div>
			)}
		</div>
	);
}
