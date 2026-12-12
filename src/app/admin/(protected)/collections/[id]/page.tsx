'use client';
import { api } from '@/lib/api';
import type { Collection, Photo } from '@/lib/types';
import { toasts } from '@/lib/stores/toast';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Icon from '@/components/Icon';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useWindowKeydown, useContainerWidth, useUnsavedChanges, distribute } from '@/lib/layout';
import Link from 'next/link';
import PrivateImage from '@/components/admin/PrivateImage';

export default function Page() {
	const router = useRouter();

	const collectionId = useParams<{ id: string }>().id;
	const [collection, setCollection] = useState<Collection | null>(null);
	const [allPhotos, setAllPhotos] = useState<Photo[]>([]);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [deleting, setDeleting] = useState(false);

	// Form state
	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');

	const isDirty =
		!!collection && (title !== collection.title || description !== (collection.description ?? ''));

	// Photo picker state
	const [showPicker, setShowPicker] = useState(false);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const [savedIds, setSavedIds] = useState<string[]>([]);
	const [savingPhotos, setSavingPhotos] = useState(false);
	const pickerChanged = JSON.stringify(selectedIds) !== JSON.stringify(savedIds);

	// Reorder state
	const [reordering, setReordering] = useState(false);
	const [reorderPhotos, setReorderPhotos] = useState<Photo[]>([]);
	const [savingReorder, setSavingReorder] = useState(false);
	const [dragIndex, setDragIndex] = useState<number | null>(null);

	// Confirm dialog state
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [confirmTitle, setConfirmTitle] = useState('');
	const [confirmMessage, setConfirmMessage] = useState('');
	const [confirmLabel, setConfirmLabel] = useState('Delete');
	const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);

	const photos = collection?.photos || [];

	// Masonry columns
	const [gridWidth, measureWidth] = useContainerWidth();
	const columnCount = gridWidth < 500 ? 2 : gridWidth < 800 ? 3 : 4;
	const distributed = distribute(photos, columnCount);

	const reorderDistributed = distribute(reorderPhotos, columnCount);

	const reorderIndexOf = new Map(reorderPhotos.map((photo, index) => [photo.id, index]));

	useEffect(() => {
		loadCollection();
	}, [collectionId]);

	useUnsavedChanges(isDirty);

	function syncFormFromCollection(data: Collection) {
		setTitle(data.title);
		setDescription(data.description || '');

		const ids = (data.photos || []).map((p) => p.id);
		setSelectedIds([...ids]);
		setSavedIds([...ids]);
	}

	async function loadCollection() {
		setLoading(true);
		try {
			const data = await api.getAdminCollection(collectionId);
			setCollection(data);
			syncFormFromCollection(data);
		} catch (e) {
			console.error('Failed to load collection:', e);
			toasts.error('Failed to load collection');
		} finally {
			setLoading(false);
		}
	}

	async function loadAllPhotos() {
		try {
			const res = await api.getAdminPhotos();
			setAllPhotos(res.data);
		} catch (e) {
			console.error('Failed to load photos:', e);
			toasts.error('Failed to load photos');
		}
	}

	async function saveCollection() {
		if (!collection) return;
		setSaving(true);
		try {
			const updated = await api.updateCollection(collection.id, {
				title: title.trim(),
				description: description.trim() || null
			} as Partial<Collection>);
			setCollection({ ...collection, ...updated });
			syncFormFromCollection({ ...collection, ...updated });
			toasts.success('Collection saved');
		} catch (e) {
			console.error('Failed to save:', e);
			toasts.error('Failed to save collection');
		} finally {
			setSaving(false);
		}
	}

	function requestDeleteCollection() {
		setConfirmTitle('Delete Collection');
		setConfirmMessage('This will permanently delete this collection. Photos will not be deleted.');
		setConfirmLabel('Delete Collection');
		setConfirmAction(() => () => doDeleteCollection());
		setConfirmOpen(true);
	}

	async function doDeleteCollection() {
		if (!collection) return;
		setConfirmOpen(false);
		setDeleting(true);
		try {
			await api.deleteCollection(collection.id);
			toasts.success('Collection deleted');
			router.push('/admin/collections');
		} catch (e) {
			console.error('Failed to delete:', e);
			toasts.error('Failed to delete collection');
			setDeleting(false);
		}
	}

	// Photo picker
	function openPicker() {
		loadAllPhotos();
		setShowPicker(true);
	}

	function closePicker() {
		setShowPicker(false);
		// Reset selection if unsaved
		if (pickerChanged) {
			setSelectedIds([...savedIds]);
		}
	}

	function togglePhoto(photoId: string) {
		const idx = selectedIds.indexOf(photoId);
		if (idx >= 0) {
			setSelectedIds(selectedIds.filter((id) => id !== photoId));
		} else {
			setSelectedIds([...selectedIds, photoId]);
		}
	}

	async function savePickerSelection() {
		if (!collection) return;
		setSavingPhotos(true);
		try {
			const photoList = selectedIds.map((id, i) => ({ photo_id: id, sort_order: i }));
			await api.setCollectionPhotos(collection.id, photoList);
			setSavedIds([...selectedIds]);
			setShowPicker(false);
			await loadCollection();
			toasts.success('Photos updated');
		} catch (e) {
			console.error('Failed to save photos:', e);
			toasts.error('Failed to save photos');
		} finally {
			setSavingPhotos(false);
		}
	}

	// Remove photo from collection
	async function removePhoto(photo: Photo, e: React.MouseEvent) {
		e.stopPropagation();
		if (!collection) return;
		const remaining = photos
			.filter((p) => p.id !== photo.id)
			.map((p, i) => ({ photo_id: p.id, sort_order: i }));
		try {
			await api.setCollectionPhotos(collection.id, remaining);
			await loadCollection();
			toasts.success('Photo removed');
		} catch (e) {
			console.error('Failed to remove photo:', e);
			toasts.error('Failed to remove photo');
		}
	}

	// Set cover photo
	async function setCoverInline(photo: Photo, e: React.MouseEvent) {
		e.stopPropagation();
		if (!collection) return;
		try {
			const updated = await api.updateCollection(collection.id, {
				cover_photo: photo.id
			} as Partial<Collection>);
			setCollection({ ...collection, ...updated });
			toasts.success('Cover photo updated');
		} catch (e) {
			console.error('Failed to set cover:', e);
			toasts.error('Failed to set cover photo');
		}
	}

	// Reorder
	function enterReorderMode() {
		setReorderPhotos([...photos]);
		setReordering(true);
	}

	function cancelReorder() {
		setReordering(false);
		setReorderPhotos([]);
		setDragIndex(null);
	}

	async function saveReorder() {
		if (!collection) return;
		setSavingReorder(true);
		try {
			const orders = reorderPhotos.map((p, i) => ({ photo_id: p.id, sort_order: i }));
			await api.setCollectionPhotos(collection.id, orders);
			await loadCollection();
			toasts.success('Photo order saved');
			setReordering(false);
			setReorderPhotos([]);
		} catch (e) {
			console.error('Failed to save order:', e);
			toasts.error('Failed to save photo order');
		} finally {
			setSavingReorder(false);
		}
	}

	function handleDragStart(index: number) {
		setDragIndex(index);
	}

	function handleDragOver(e: React.DragEvent, index: number) {
		e.preventDefault();
		if (dragIndex === null || dragIndex === index) return;
		const updated = [...reorderPhotos];
		const [moved] = updated.splice(dragIndex, 1);
		updated.splice(index, 0, moved);
		setReorderPhotos(updated);
		setDragIndex(index);
	}

	function handleDragEnd() {
		setDragIndex(null);
	}

	function handleKeyboardSave(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key === 's') {
			e.preventDefault();
			if (reordering) {
				saveReorder();
			} else if (showPicker && pickerChanged) {
				savePickerSelection();
			} else if (isDirty) {
				saveCollection();
			}
		}
	}

	useWindowKeydown(handleKeyboardSave);

	return (
		<>
			<ConfirmDialog
				open={confirmOpen}
				title={confirmTitle}
				message={confirmMessage}
				confirmLabel={confirmLabel}
				onConfirm={() => {
					if (confirmAction) confirmAction();
				}}
				onCancel={() => {
					setConfirmOpen(false);
					setConfirmAction(null);
				}}
			/>
			{loading ? (
				<p className="text-text-muted">Loading...</p>
			) : !collection ? (
				<p className="text-error">Collection not found.</p>
			) : (
				<div className="flex flex-col lg:h-[calc(100vh-4rem)]">
					<div className="flex items-center justify-between pb-4 flex-shrink-0 border-b border-border">
						<div className="flex items-center gap-2 text-sm">
							<Link
								href="/admin/collections"
								className="text-text-muted hover:text-text transition-colors"
							>
								&larr; Collections
							</Link>
							<span className="text-text-muted/40">/</span>
							<span className="text-text">{collection.title}</span>
						</div>
						<div className="flex items-center gap-3">
							<button
								onClick={requestDeleteCollection}
								disabled={deleting}
								className="px-3 py-1.5 border border-error/30 text-error/70 hover:text-error hover:border-error/60 rounded-md text-sm transition-colors disabled:opacity-50"
							>
								{deleting ? 'Deleting...' : 'Delete Collection'}
							</button>
							<button
								onClick={saveCollection}
								disabled={saving || !isDirty}
								className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors disabled:opacity-50 ${isDirty ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-surface-hover text-text-muted cursor-default'}`}
							>
								{saving ? 'Saving...' : 'Save'}
							</button>
						</div>
					</div>

					<div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0 overflow-hidden pt-6">
						<div className="w-full lg:w-[280px] flex-shrink-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
							<div className="bg-surface border border-border rounded-lg p-5 space-y-4">
								<h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
									Metadata
								</h2>
								<div>
									<label
										htmlFor="coll-title"
										className="block text-[11px] uppercase tracking-wide text-text-muted mb-1"
									>
										Title
									</label>
									<input
										id="coll-title"
										value={title}
										onChange={(e) => setTitle(e.target.value)}
										className="w-full px-3 py-2 bg-bg border border-border rounded-md text-sm focus:outline-none focus:border-accent"
									/>
								</div>
								<div>
									<label
										htmlFor="coll-desc"
										className="block text-[11px] uppercase tracking-wide text-text-muted mb-1"
									>
										Description
									</label>
									<textarea
										id="coll-desc"
										value={description}
										onChange={(e) => setDescription(e.target.value)}
										rows={3}
										className="w-full px-3 py-2 bg-bg border border-border rounded-md text-sm focus:outline-none focus:border-accent resize-none"
									/>
								</div>
							</div>
						</div>

						<div className="flex-1 min-w-0 flex flex-col min-h-0">
							<div className="mt-0 mb-3 flex items-center justify-between flex-shrink-0">
								<h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
									{reordering ? (
										<>Reorder Photos</>
									) : showPicker ? (
										<>
											Add Photos
											{selectedIds.length > 0 ? (
												<span className="font-normal ml-1">({selectedIds.length} selected)</span>
											) : null}
										</>
									) : (
										<>Photos ({photos.length})</>
									)}
								</h2>
								<div className="flex items-center gap-2">
									{reordering ? (
										<>
											<button
												onClick={cancelReorder}
												className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-text-muted transition-colors"
											>
												Cancel
											</button>
											<button
												onClick={saveReorder}
												disabled={savingReorder}
												className="px-3 py-1 rounded-md text-xs font-medium bg-amber-600 hover:bg-amber-500 text-white transition-colors disabled:opacity-50"
											>
												{savingReorder ? 'Saving...' : 'Done'}
											</button>
										</>
									) : showPicker ? (
										<>
											<button
												onClick={closePicker}
												className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-text-muted transition-colors"
											>
												Cancel
											</button>
											{pickerChanged ? (
												<button
													onClick={savePickerSelection}
													disabled={savingPhotos}
													className="px-3 py-1 rounded-md text-xs font-medium bg-amber-600 hover:bg-amber-500 text-white transition-colors disabled:opacity-50"
												>
													{savingPhotos ? 'Saving...' : 'Save'}
												</button>
											) : null}
										</>
									) : (
										<>
											{photos.length > 1 ? (
												<button
													onClick={enterReorderMode}
													className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-text-muted hover:text-text transition-colors"
												>
													Reorder
												</button>
											) : null}
											<button
												onClick={openPicker}
												className="px-3 py-1 rounded-md text-xs font-medium bg-amber-600 hover:bg-amber-500 text-white transition-colors"
											>
												+ Add Photos
											</button>
										</>
									)}
								</div>
							</div>

							<div className="flex-1 overflow-y-auto rounded [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
								{showPicker ? (
									<div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
										{allPhotos.map((photo) => {
											const selIndex = selectedIds.indexOf(photo.id);
											const isSelected = selIndex >= 0;
											return (
												<button
													key={photo.id}
													onClick={() => togglePhoto(photo.id)}
													className={`rounded overflow-hidden text-left relative group transition-opacity ${isSelected ? '' : 'opacity-50 hover:opacity-80'}`}
												>
													<div className="aspect-square">
														<PrivateImage
															path={photo.urls.thumb}
															alt={photo.title || ''}
															className="w-full h-full object-cover"
														/>
													</div>
													{isSelected ? (
														<>
															<div className="absolute inset-0 rounded border-2 border-amber-500 pointer-events-none" />
															<span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
																{selIndex + 1}
															</span>
														</>
													) : null}
													{photo.roll_title ? (
														<p className="px-1.5 py-1 text-[10px] text-text-muted truncate">
															{photo.roll_title}
														</p>
													) : null}
												</button>
											);
										})}
									</div>
								) : reordering ? (
									<div className="flex gap-2" ref={measureWidth}>
										{reorderDistributed.map((column, idx) => {
											return (
												<div key={idx} className="flex-1 flex flex-col gap-2">
													{column.map((photo) => {
														const flatIndex = reorderIndexOf.get(photo.id) ?? 0;
														return (
															<div
																key={photo.id}
																draggable="true"
																onDragStart={() => handleDragStart(flatIndex)}
																onDragOver={(e) => handleDragOver(e, flatIndex)}
																onDragEnd={handleDragEnd}
																className={`relative rounded overflow-hidden cursor-grab active:cursor-grabbing ${dragIndex === flatIndex ? 'opacity-40' : ''}`}
															>
																<PrivateImage
																	path={photo.urls.thumb}
																	alt={photo.title || ''}
																	className="w-full h-auto block"
																	style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
																	draggable="false"
																/>
																<span className="absolute top-1 left-1 w-5 h-5 rounded bg-black/60 text-white text-[10px] font-medium flex items-center justify-center">
																	{flatIndex + 1}
																</span>
															</div>
														);
													})}
												</div>
											);
										})}
									</div>
								) : photos.length === 0 ? (
									<p className="text-text-muted text-sm text-center py-12">
										No photos in this collection yet.
									</p>
								) : (
									<div className="flex gap-2" ref={measureWidth}>
										{distributed.map((column, idx) => {
											return (
												<div key={idx} className="flex-1 flex flex-col gap-2">
													{column.map((photo) => {
														return (
															<div
																key={photo.id}
																className="block w-full rounded overflow-hidden relative group"
															>
																<PrivateImage
																	path={photo.urls.thumb}
																	alt={photo.title || ''}
																	className="w-full h-auto block"
																	style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
																/>

																<div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors pointer-events-none">
																	<div className="absolute bottom-0 left-0 right-0 p-1.5 flex items-center justify-end gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto">
																		<button
																			onClick={(e) => setCoverInline(photo, e)}
																			disabled={photo.id === collection.cover_photo}
																			title={
																				photo.id === collection.cover_photo
																					? 'Current cover'
																					: 'Set as cover'
																			}
																			className={`w-7 h-7 rounded bg-black/60 flex items-center justify-center text-sm transition-colors ${photo.id === collection.cover_photo ? 'text-yellow-400 cursor-default' : 'hover:bg-black/80 text-white'}`}
																		>
																			<Icon name="star" />
																		</button>
																		<button
																			onClick={(e) => removePhoto(photo, e)}
																			title="Remove from collection"
																			className="w-7 h-7 rounded bg-black/60 hover:bg-error/80 text-white flex items-center justify-center text-sm transition-colors"
																		>
																			<Icon name="x" />
																		</button>
																	</div>
																</div>

																{photo.id === collection.cover_photo ? (
																	<span className="absolute top-1 right-1 px-1 py-0.5 bg-amber-500/80 text-white text-[9px] font-semibold uppercase rounded">
																		Cover
																	</span>
																) : null}
															</div>
														);
													})}
												</div>
											);
										})}
									</div>
								)}
							</div>
						</div>
					</div>
				</div>
			)}
		</>
	);
}
