'use client';
import { api } from '@/lib/api';
import type { Photo } from '@/lib/types';
import type { AdminStats } from '@/lib/types';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Page() {
	const [stats, setStats] = useState<AdminStats | null>(null);
	const [recentPhotos, setRecentPhotos] = useState<Photo[]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		loadDashboard();
	}, []);

	async function loadDashboard() {
		try {
			const [adminStats, photosRes] = await Promise.all([
				api.getAdminStats(),
				api.getPhotos(undefined, 6)
			]);
			setStats(adminStats);
			setRecentPhotos(photosRes.data);
		} catch (e) {
			console.error('Failed to load dashboard:', e);
		} finally {
			setLoading(false);
		}
	}

	function formatBytes(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
		return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
	}

	return (
		<>
			<h1 className="text-2xl font-medium mb-8">Dashboard</h1>
			{loading ? (
				<div className="text-text-muted">Loading...</div>
			) : stats ? (
				<>
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
						<div className="bg-surface border border-border rounded-lg p-6">
							<div className="text-3xl font-mono font-medium">{stats.roll_count}</div>
							<div className="text-sm text-text-muted mt-1">Rolls</div>
						</div>
						<div className="bg-surface border border-border rounded-lg p-6">
							<div className="text-3xl font-mono font-medium">{stats.photo_count}</div>
							<div className="text-sm text-text-muted mt-1">Photos</div>
						</div>
						<div className="bg-surface border border-border rounded-lg p-6">
							<div className="text-3xl font-mono font-medium">{stats.collection_count}</div>
							<div className="text-sm text-text-muted mt-1">Collections</div>
						</div>
						<div className="bg-surface border border-border rounded-lg p-6">
							<div className="text-3xl font-mono font-medium">{formatBytes(stats.storage_bytes)}</div>
							<div className="text-sm text-text-muted mt-1">Storage</div>
						</div>
					</div>

					{recentPhotos.length > 0 ? (
						<>
							<h2 className="text-lg font-medium mb-4">Recent Photos</h2>
							<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
								{recentPhotos.map((photo) => {
									return (
										<div key={photo.id} className="aspect-square bg-surface rounded-md overflow-hidden">
											<img
												src={photo.urls.thumb}
												alt={photo.title || ''}
												className="w-full h-full object-cover"
											/>
										</div>
									);
								})}
							</div>
						</>
					) : stats.roll_count === 0 ? (
						<div className="text-center py-16 bg-surface border border-border rounded-lg">
							<p className="text-text-muted mb-4">No rolls yet. Start by creating your first roll.</p>
							<Link
								href="/admin/rolls"
								className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-md text-sm font-medium transition-colors inline-block"
							>
								Go to Rolls
							</Link>
						</div>
					) : null}
				</>
			) : null}
		</>
	);
}
