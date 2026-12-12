'use client';
import { api } from '@/lib/api';
import type { Collection } from '@/lib/types';
import { toasts } from '@/lib/stores/toast';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PrivateImage from '@/components/admin/PrivateImage';

export default function Page() {
	const router = useRouter();

	const [collections, setCollections] = useState<Collection[]>([]);
	const [loading, setLoading] = useState(true);
	const [creating, setCreating] = useState(false);

	// Confirm dialog state
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);

	useEffect(() => {
		loadCollections();
	}, []);

	async function loadCollections() {
		try {
			setCollections(await api.getAdminCollections());
		} catch (e) {
			console.error('Failed to load collections:', e);
			toasts.error('Failed to load collections');
		} finally {
			setLoading(false);
		}
	}

	async function handleCreate() {
		setCreating(true);
		try {
			const coll = await api.createCollection({ title: 'Untitled Collection' });
			router.push(`/admin/collections/${coll.id}`);
		} catch (e) {
			console.error('Failed to create collection:', e);
			toasts.error('Failed to create collection');
		} finally {
			setCreating(false);
		}
	}

	function requestDelete(id: string, e: React.MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		setConfirmAction(() => () => doDelete(id));
		setConfirmOpen(true);
	}

	async function doDelete(id: string) {
		setConfirmOpen(false);
		try {
			await api.deleteCollection(id);
			setCollections(collections.filter((c) => c.id !== id));
			toasts.success('Collection deleted');
		} catch (e) {
			console.error('Failed to delete collection:', e);
			toasts.error('Failed to delete collection');
		}
	}

	return (
		<>
			<ConfirmDialog
				open={confirmOpen}
				title="Delete Collection"
				message="Delete this collection? Photos will not be deleted."
				confirmLabel="Delete"
				onConfirm={() => {
					if (confirmAction) confirmAction();
				}}
				onCancel={() => {
					setConfirmOpen(false);
					setConfirmAction(null);
				}}
			/>
			<div>
				<div className="flex items-center justify-between mb-6">
					<h1 className="text-2xl font-medium">Collections</h1>
					<button
						onClick={handleCreate}
						disabled={creating}
						className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-md text-sm font-medium transition-colors disabled:opacity-50"
					>
						{creating ? 'Creating...' : '+ New Collection'}
					</button>
				</div>

				{loading ? (
					<p className="text-text-muted">Loading...</p>
				) : collections.length === 0 ? (
					<div className="text-center py-16 bg-surface border border-border rounded-lg">
						<p className="text-text-muted mb-4">No collections yet. Create one to get started.</p>
						<button
							onClick={handleCreate}
							disabled={creating}
							className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-md text-sm font-medium transition-colors disabled:opacity-50"
						>
							{creating ? 'Creating...' : '+ New Collection'}
						</button>
					</div>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
						{collections.map((coll) => {
							return (
								<Link
									key={coll.id}
									href={`/admin/collections/${coll.id}`}
									className="bg-surface border border-border rounded-lg overflow-hidden hover:border-text-muted/30 transition-colors group relative"
								>
									{coll.cover_url ? (
										<div className="aspect-[3/2] overflow-hidden">
											<PrivateImage
												path={coll.cover_url}
												alt={coll.title}
												className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
											/>
										</div>
									) : (
										<div className="aspect-[3/2] bg-surface-hover flex items-center justify-center">
											<span className="text-text-muted/40 text-sm">No cover</span>
										</div>
									)}
									<div className="p-4">
										<h2 className="font-semibold text-text">{coll.title}</h2>
										<p className="text-xs text-text-muted/60 mt-1">
											{coll.photo_count ?? 0} photo{(coll.photo_count ?? 0) !== 1 ? 's' : ''}
										</p>
									</div>
									<button
										onClick={(e) => requestDelete(coll.id, e)}
										className="absolute top-2 right-2 px-2 py-1 rounded bg-black/60 text-error/70 hover:text-error text-xs opacity-0 group-hover:opacity-100 transition-opacity"
									>
										Delete
									</button>
								</Link>
							);
						})}
					</div>
				)}
			</div>{' '}
		</>
	);
}
