'use client';
import { api } from '@/lib/api';
import type { Roll, Photo } from '@/lib/types';
import { toasts } from '@/lib/stores/toast';
import UploadQueue from '@/components/admin/UploadQueue';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import MetadataSelect from '@/components/admin/MetadataSelect';
import Icon from '@/components/Icon';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useWindowKeydown, useContainerWidth, useUnsavedChanges, distribute } from '@/lib/layout';
import Link from 'next/link';
import PrivateImage from '@/components/admin/PrivateImage';

export default function Page() {
	const router = useRouter();

	const rollId = useParams<{ id: string }>().id;
	const [roll, setRoll] = useState<Roll | null>(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [deleting, setDeleting] = useState(false);

	// Form state
	const [title, setTitle] = useState('');
	const [slug, setSlug] = useState('');
	const [description, setDescription] = useState('');
	const [camera, setCamera] = useState('');
	const [filmStock, setFilmStock] = useState('');
	const [lens, setLens] = useState('');
	const [location, setLocation] = useState('');
	const [shotAt, setShotAt] = useState('');
	const [published, setPublished] = useState(false);

	const isDirty =
		!!roll &&
		(title !== roll.title ||
			slug !== roll.slug ||
			description !== (roll.description ?? '') ||
			camera !== (roll.camera ?? '') ||
			filmStock !== (roll.film_stock ?? '') ||
			lens !== (roll.lens ?? '') ||
			location !== (roll.location ?? '') ||
			shotAt !== (roll.shot_at?.split('T')[0] ?? '') ||
			published !== roll.published);

	// Photo editor state
	const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
	const [photoTitle, setPhotoTitle] = useState('');
	const [photoDescription, setPhotoDescription] = useState('');
	const [photoCamera, setPhotoCamera] = useState('');
	const [photoFilmStock, setPhotoFilmStock] = useState('');
	const [photoLens, setPhotoLens] = useState('');
	const [photoLocation, setPhotoLocation] = useState('');
	const [photoTakenAt, setPhotoTakenAt] = useState('');
	const [photoHidden, setPhotoHidden] = useState(false);
	const [savingPhoto, setSavingPhoto] = useState(false);
	const [deletingPhoto, setDeletingPhoto] = useState(false);
	const [showUploadZoneManual, setShowUploadZoneManual] = useState<boolean | null>(null);

	const photos = roll?.photos || [];
	const showUploadZone = showUploadZoneManual ?? photos.length === 0;

	// Bulk select state
	const [selecting, setSelecting] = useState(false);
	const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
	const [bulkActing, setBulkActing] = useState(false);
	const selectedCount = selectedIds.size;
	const allSelectedFeatured =
		selectedCount > 0 && photos.filter((p) => selectedIds.has(p.id)).every((p) => p.featured);
	const allSelectedHidden =
		selectedCount > 0 && photos.filter((p) => selectedIds.has(p.id)).every((p) => p.hidden);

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
	const selectedPhoto = photos.find((p) => p.id === selectedPhotoId) || null;

	// Masonry columns
	const [gridWidth, measureWidth] = useContainerWidth();
	const columnCount = gridWidth < 500 ? 2 : gridWidth < 800 ? 3 : 4;

	const distributed = distribute(photos, columnCount);

	const reorderDistributed = distribute(reorderPhotos, columnCount);

	// Flat index lookup for reorder drag operations
	const reorderIndexOf = new Map(reorderPhotos.map((photo, index) => [photo.id, index]));

	useEffect(() => {
		loadRoll();
	}, [rollId]);

	useUnsavedChanges(isDirty);

	// Sync photo editor fields when selection changes
	useEffect(() => {
		if (selectedPhoto) {
			setPhotoTitle(selectedPhoto.title || '');
			setPhotoDescription(selectedPhoto.description || '');
			setPhotoCamera(selectedPhoto.camera || '');
			setPhotoFilmStock(selectedPhoto.film_stock || '');
			setPhotoLens(selectedPhoto.lens || '');
			setPhotoLocation(selectedPhoto.location || '');
			setPhotoTakenAt(selectedPhoto.taken_at ? selectedPhoto.taken_at.split('T')[0] : '');
			setPhotoHidden(selectedPhoto.hidden);
		}
	}, [selectedPhoto]);

	function syncFormFromRoll(data: Roll) {
		setTitle(data.title);
		setSlug(data.slug);
		setDescription(data.description || '');
		setCamera(data.camera || '');
		setFilmStock(data.film_stock || '');
		setLens(data.lens || '');
		setLocation(data.location || '');
		setShotAt(data.shot_at ? data.shot_at.split('T')[0] : '');
		setPublished(data.published);
	}

	async function loadRoll() {
		setLoading(true);
		try {
			const data = await api.getRoll(rollId);
			setRoll(data);
			syncFormFromRoll(data);
			loadSuggestions();
		} catch (e) {
			console.error('Failed to load roll:', e);
			toasts.error('Failed to load roll');
		} finally {
			setLoading(false);
		}
	}

	const [suggestions, setSuggestions] = useState<Record<string, string[]>>({
		camera: [],
		film_stock: [],
		lens: [],
		location: []
	});

	async function loadSuggestions() {
		try {
			const allRolls = await api.getRolls();
			const fields = ['camera', 'film_stock', 'lens', 'location'] as const;
			const result: Record<string, string[]> = {};
			for (const field of fields) {
				const values = allRolls
					.map((r) => r[field])
					.filter((v): v is string => v != null && v.trim() !== '');
				result[field] = [...new Set(values)].sort();
			}
			setSuggestions(result);
		} catch {
			/* ignore */
		}
	}

	async function saveRoll() {
		if (!roll) return;
		setSaving(true);
		try {
			const updated = await api.updateRoll(roll.id, {
				title: title.trim(),
				slug: slug.trim(),
				description: description.trim() || null,
				camera: camera.trim() || null,
				film_stock: filmStock.trim() || null,
				lens: lens.trim() || null,
				location: location.trim() || null,
				shot_at: shotAt || null,
				published
			});
			setRoll((prev) => (prev ? { ...prev, ...updated } : prev));
			syncFormFromRoll({ ...roll, ...updated });
			loadSuggestions();
			toasts.success('Roll saved');
		} catch (e) {
			console.error('Failed to save roll:', e);
			toasts.error('Failed to save roll');
		} finally {
			setSaving(false);
		}
	}

	function requestDeleteRoll() {
		setConfirmTitle('Delete Roll');
		setConfirmMessage(
			'This will permanently delete this roll and all its photos. This action cannot be undone.'
		);
		setConfirmLabel('Delete Roll');
		setConfirmAction(() => () => doDeleteRoll());
		setConfirmOpen(true);
	}

	async function doDeleteRoll() {
		if (!roll) return;
		setConfirmOpen(false);
		setDeleting(true);
		try {
			await api.deleteRoll(roll.id);
			toasts.success('Roll deleted');
			router.push('/admin/rolls');
		} catch (e) {
			console.error('Failed to delete roll:', e);
			toasts.error('Failed to delete roll');
			setDeleting(false);
		}
	}

	function handleUploaded(photo: Photo) {
		if (roll) {
			setRoll((prev) =>
				prev
					? {
							...prev,
							photos: [...(prev.photos || []), photo],
							photo_count: (prev.photo_count ?? 0) + 1
						}
					: prev
			);
		}
	}

	function selectPhoto(id: string) {
		setSelectedPhotoId(selectedPhotoId === id ? null : id);
	}

	function replacePhoto(updated: Photo) {
		setRoll((prev) =>
			prev ? { ...prev, photos: prev.photos?.map((p) => (p.id === updated.id ? updated : p)) } : prev
		);
	}
	async function savePhoto() {
		if (!selectedPhoto) return;
		setSavingPhoto(true);
		try {
			const updated = await api.updatePhoto(selectedPhoto.id, {
				title: photoTitle.trim() || null,
				description: photoDescription.trim() || null,
				camera: photoCamera.trim() || null,
				film_stock: photoFilmStock.trim() || null,
				lens: photoLens.trim() || null,
				location: photoLocation.trim() || null,
				taken_at: photoTakenAt || null,
				hidden: photoHidden
			});
			replacePhoto(updated);
			toasts.success('Photo saved');
		} catch (e) {
			console.error('Failed to save photo:', e);
			toasts.error('Failed to save photo');
		} finally {
			setSavingPhoto(false);
		}
	}

	async function togglePhotoHiddenInline(photo: Photo, e: React.MouseEvent) {
		e.stopPropagation();
		try {
			const updated = await api.updatePhoto(photo.id, { hidden: !photo.hidden });
			replacePhoto(updated);
			// If editing this photo, sync
			if (selectedPhotoId === photo.id) {
				setPhotoHidden(updated.hidden);
			}
			toasts.success(updated.hidden ? 'Photo hidden' : 'Photo visible');
		} catch (e) {
			console.error('Failed to toggle hidden:', e);
			toasts.error('Failed to update photo');
		}
	}

	async function togglePhotoHidden() {
		if (!selectedPhoto) return;
		setPhotoHidden(!photoHidden);
		try {
			const updated = await api.updatePhoto(selectedPhoto.id, { hidden: !photoHidden });
			replacePhoto(updated);
			toasts.success(updated.hidden ? 'Photo hidden' : 'Photo visible');
		} catch (e) {
			console.error('Failed to toggle hidden:', e);
			toasts.error('Failed to update photo');
			setPhotoHidden(selectedPhoto.hidden);
		}
	}

	async function toggleFeaturedInline(photo: Photo, e: React.MouseEvent) {
		e.stopPropagation();
		try {
			const updated = await api.updatePhoto(photo.id, { featured: !photo.featured });
			replacePhoto(updated);
			toasts.success(updated.featured ? 'Photo featured' : 'Photo unfeatured');
		} catch (e) {
			console.error('Failed to toggle featured:', e);
			toasts.error('Failed to update photo');
		}
	}

	async function setAsCoverInline(photo: Photo, e: React.MouseEvent) {
		e.stopPropagation();
		if (!roll) return;
		try {
			const updated = await api.updateRoll(roll.id, { cover_photo_id: photo.id });
			setRoll((prev) => (prev ? { ...prev, ...updated } : prev));
			toasts.success('Cover photo updated');
		} catch (e) {
			console.error('Failed to set cover:', e);
			toasts.error('Failed to set cover photo');
		}
	}

	async function setAsCover() {
		if (!roll || !selectedPhotoId) return;
		try {
			const updated = await api.updateRoll(roll.id, { cover_photo_id: selectedPhotoId });
			setRoll((prev) => (prev ? { ...prev, ...updated } : prev));
			toasts.success('Cover photo updated');
		} catch (e) {
			console.error('Failed to set cover:', e);
			toasts.error('Failed to set cover photo');
		}
	}

	function requestDeletePhotoInline(photo: Photo, e: React.MouseEvent) {
		e.stopPropagation();
		setConfirmTitle('Delete Photo');
		setConfirmMessage('This will permanently delete this photo. This action cannot be undone.');
		setConfirmLabel('Delete Photo');
		setConfirmAction(() => () => doDeletePhoto(photo.id));
		setConfirmOpen(true);
	}

	function requestDeletePhoto() {
		if (!selectedPhoto) return;
		setConfirmTitle('Delete Photo');
		setConfirmMessage('This will permanently delete this photo. This action cannot be undone.');
		setConfirmLabel('Delete Photo');
		setConfirmAction(() => () => doDeletePhoto(selectedPhoto!.id));
		setConfirmOpen(true);
	}

	async function doDeletePhoto(photoId: string) {
		setConfirmOpen(false);
		setDeletingPhoto(true);
		try {
			await api.deletePhoto(photoId);
			if (roll) {
				setRoll((prev) =>
					prev
						? {
								...prev,
								photos: prev.photos?.filter((p) => p.id !== photoId),
								photo_count: Math.max(0, (prev.photo_count ?? 1) - 1)
							}
						: prev
				);
			}
			if (selectedPhotoId === photoId) {
				setSelectedPhotoId(null);
			}
			toasts.success('Photo deleted');
		} catch (e) {
			console.error('Failed to delete photo:', e);
			toasts.error('Failed to delete photo');
		} finally {
			setDeletingPhoto(false);
		}
	}

	function enterReorderMode() {
		setReorderPhotos([...photos]);
		setSelectedPhotoId(null);
		setReordering(true);
	}

	function cancelReorder() {
		setReordering(false);
		setReorderPhotos([]);
		setDragIndex(null);
	}

	async function saveReorder() {
		if (!roll) return;
		setSavingReorder(true);
		try {
			const orders = reorderPhotos.map((p, i) => ({ id: p.id, sort_order: i }));
			await api.reorderRollPhotos(roll.id, orders);
			setRoll((prev) =>
				prev ? { ...prev, photos: reorderPhotos.map((p, i) => ({ ...p, sort_order: i })) } : prev
			);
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
		// Move the dragged item to the new position
		const updated = [...reorderPhotos];
		const [moved] = updated.splice(dragIndex, 1);
		updated.splice(index, 0, moved);
		setReorderPhotos(updated);
		setDragIndex(index);
	}

	function handleDragEnd() {
		setDragIndex(null);
	}

	// Bulk select functions
	function enterSelectMode() {
		setSelectedPhotoId(null);
		setSelectedIds(new Set());
		setSelecting(true);
	}

	function exitSelectMode() {
		setSelecting(false);
		setSelectedIds(new Set());
	}

	function toggleSelect(photoId: string) {
		const next = new Set(selectedIds);
		if (next.has(photoId)) {
			next.delete(photoId);
		} else {
			next.add(photoId);
		}
		setSelectedIds(next);
	}

	function selectAll() {
		setSelectedIds(new Set(photos.map((p) => p.id)));
	}

	async function bulkSetFeatured(featured: boolean) {
		setBulkActing(true);
		try {
			await Promise.all([...selectedIds].map((id) => api.updatePhoto(id, { featured })));
			await loadRoll();
			toasts.success(
				`${selectedIds.size} photo${selectedIds.size !== 1 ? 's' : ''} ${featured ? 'featured' : 'unfeatured'}`
			);
			exitSelectMode();
		} catch (e) {
			console.error('Bulk feature failed:', e);
			toasts.error('Failed to update some photos');
		} finally {
			setBulkActing(false);
		}
	}

	async function bulkSetHidden(hidden: boolean) {
		setBulkActing(true);
		try {
			await Promise.all([...selectedIds].map((id) => api.updatePhoto(id, { hidden })));
			await loadRoll();
			toasts.success(
				`${selectedIds.size} photo${selectedIds.size !== 1 ? 's' : ''} ${hidden ? 'hidden' : 'shown'}`
			);
			exitSelectMode();
		} catch (e) {
			console.error('Bulk update failed:', e);
			toasts.error('Failed to update some photos');
		} finally {
			setBulkActing(false);
		}
	}

	function requestBulkDelete() {
		const count = selectedIds.size;
		setConfirmTitle(`Delete ${count} Photo${count !== 1 ? 's' : ''}`);
		setConfirmMessage(
			`This will permanently delete ${count} photo${count !== 1 ? 's' : ''}. This action cannot be undone.`
		);
		setConfirmLabel('Delete');
		setConfirmAction(() => () => doBulkDelete());
		setConfirmOpen(true);
	}

	async function doBulkDelete() {
		setConfirmOpen(false);
		setBulkActing(true);
		try {
			await Promise.all([...selectedIds].map((id) => api.deletePhoto(id)));
			await loadRoll();
			toasts.success(`${selectedIds.size} photo${selectedIds.size !== 1 ? 's' : ''} deleted`);
			exitSelectMode();
		} catch (e) {
			console.error('Bulk delete failed:', e);
			toasts.error('Failed to delete some photos');
		} finally {
			setBulkActing(false);
		}
	}

	function handleConfirmCancel() {
		setConfirmOpen(false);
		setConfirmAction(null);
	}

	function handleConfirm() {
		if (confirmAction) confirmAction();
	}

	function handleKeyboardSave(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key === 's') {
			e.preventDefault();
			if (reordering) {
				saveReorder();
			} else if (selectedPhoto) {
				savePhoto();
			} else if (isDirty) {
				saveRoll();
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
				onConfirm={handleConfirm}
				onCancel={handleConfirmCancel}
			/>
			{loading ? (
				<p className="text-text-muted">Loading...</p>
			) : !roll ? (
				<p className="text-error">Roll not found.</p>
			) : (
				<div className="flex flex-col lg:h-[calc(100vh-4rem)]">
					<div className="flex items-center justify-between pb-4 flex-shrink-0 border-b border-border">
						<div className="flex items-center gap-2 text-sm">
							<Link href="/admin/rolls" className="text-text-muted hover:text-text transition-colors">
								&larr; Rolls
							</Link>
							<span className="text-text-muted/40">/</span>
							<span className="text-text">{roll.title}</span>
						</div>
						<div className="flex items-center gap-3">
							<button
								onClick={requestDeleteRoll}
								disabled={deleting}
								className="px-3 py-1.5 border border-error/30 text-error/70 hover:text-error hover:border-error/60 rounded-md text-sm transition-colors disabled:opacity-50"
							>
								{deleting ? 'Deleting...' : 'Delete Roll'}
							</button>
							<button
								onClick={saveRoll}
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
										htmlFor="roll-title"
										className="block text-[11px] uppercase tracking-wide text-text-muted mb-1"
									>
										Title
									</label>
									<input
										id="roll-title"
										value={title}
										onChange={(e) => setTitle(e.target.value)}
										className="w-full px-3 py-2 bg-bg border border-border rounded-md text-sm focus:outline-none focus:border-accent"
									/>
								</div>

								<div>
									<label
										htmlFor="roll-slug"
										className="block text-[11px] uppercase tracking-wide text-text-muted mb-1"
									>
										Slug
									</label>
									<input
										id="roll-slug"
										value={slug}
										onChange={(e) => setSlug(e.target.value)}
										className="w-full px-3 py-2 bg-bg border border-border rounded-md text-sm focus:outline-none focus:border-accent"
									/>
								</div>

								<div>
									<label
										htmlFor="roll-desc"
										className="block text-[11px] uppercase tracking-wide text-text-muted mb-1"
									>
										Description
									</label>
									<textarea
										id="roll-desc"
										value={description}
										onChange={(e) => setDescription(e.target.value)}
										rows={3}
										className="w-full px-3 py-2 bg-bg border border-border rounded-md text-sm focus:outline-none focus:border-accent resize-none"
									/>
								</div>

								<div>
									<label className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">
										Camera
									</label>
									<MetadataSelect
										value={camera}
										onChange={setCamera}
										options={suggestions.camera || []}
										placeholder="Camera"
									/>
								</div>

								<div>
									<label className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">
										Film Stock
									</label>
									<MetadataSelect
										value={filmStock}
										onChange={setFilmStock}
										options={suggestions.film_stock || []}
										placeholder="Film Stock"
									/>
								</div>

								<div>
									<label className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">
										Lens
									</label>
									<MetadataSelect
										value={lens}
										onChange={setLens}
										options={suggestions.lens || []}
										placeholder="Lens"
									/>
								</div>

								<div>
									<label className="block text-[11px] uppercase tracking-wide text-text-muted mb-1">
										Location
									</label>
									<MetadataSelect
										value={location}
										onChange={setLocation}
										options={suggestions.location || []}
										placeholder="Location"
									/>
								</div>

								<div>
									<label
										htmlFor="roll-date"
										className="block text-[11px] uppercase tracking-wide text-text-muted mb-1"
									>
										Shot Date
									</label>
									<input
										id="roll-date"
										type="date"
										value={shotAt}
										onChange={(e) => setShotAt(e.target.value)}
										className="w-full px-3 py-2 bg-bg border border-border rounded-md text-sm focus:outline-none focus:border-accent"
									/>
								</div>

								<div className="flex items-center justify-between pt-2">
									<label
										htmlFor="roll-published"
										className="text-[11px] uppercase tracking-wide text-text-muted"
									>
										Published
									</label>
									<button
										id="roll-published"
										type="button"
										aria-label="Toggle published"
										onClick={() => setPublished(!published)}
										className={`relative w-10 h-5 rounded-full transition-colors ${published ? 'bg-success' : 'bg-surface-hover'}`}
									>
										<span
											className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${published ? 'translate-x-5' : ''}`}
										/>
									</button>
								</div>
							</div>
						</div>

						<div className="flex-1 min-w-0 flex flex-col min-h-0">
							{!reordering && !selecting ? (
								<div className="flex-shrink-0">
									<UploadQueue
										rollId={roll.id}
										uploadMode={roll.upload_mode}
										onUploaded={handleUploaded}
										showDropZone={showUploadZone}
										onAllComplete={() => setShowUploadZoneManual(false)}
									/>
								</div>
							) : null}

							<div className="mt-4 mb-3 flex items-center justify-between flex-shrink-0">
								<h2 className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
									{selecting ? (
										<>{selectedCount} selected</>
									) : reordering ? (
										<>Reorder Photos</>
									) : (
										<>Photos ({photos.length})</>
									)}
								</h2>
								<div className="flex items-center gap-2">
									{selecting ? (
										<>
											<button
												onClick={selectAll}
												disabled={bulkActing}
												className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-text-muted hover:text-text transition-colors disabled:opacity-50 inline-flex items-center gap-1"
											>
												<Icon name="list" className="w-3.5 h-3.5" /> All
											</button>
											{allSelectedHidden ? (
												<button
													onClick={() => bulkSetHidden(false)}
													disabled={bulkActing || selectedCount === 0}
													className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-success/70 hover:text-success transition-colors disabled:opacity-50 inline-flex items-center gap-1"
												>
													<Icon name="eye" className="w-3.5 h-3.5" /> Show
												</button>
											) : (
												<button
													onClick={() => bulkSetHidden(true)}
													disabled={bulkActing || selectedCount === 0}
													className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-text-muted hover:text-text transition-colors disabled:opacity-50 inline-flex items-center gap-1"
												>
													<Icon name="eye-slash" className="w-3.5 h-3.5" /> Hide
												</button>
											)}
											{allSelectedFeatured ? (
												<button
													onClick={() => bulkSetFeatured(false)}
													disabled={bulkActing || selectedCount === 0}
													className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-amber-400 hover:text-amber-300 transition-colors disabled:opacity-50 inline-flex items-center gap-1"
												>
													<Icon name="sparkle" className="w-3.5 h-3.5" /> Unfeature
												</button>
											) : (
												<button
													onClick={() => bulkSetFeatured(true)}
													disabled={bulkActing || selectedCount === 0}
													className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-text-muted hover:text-amber-400 transition-colors disabled:opacity-50 inline-flex items-center gap-1"
												>
													<Icon name="sparkle" className="w-3.5 h-3.5" /> Feature
												</button>
											)}
											<button
												onClick={requestBulkDelete}
												disabled={bulkActing || selectedCount === 0}
												className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-error/70 hover:text-error transition-colors disabled:opacity-50 inline-flex items-center gap-1"
											>
												<Icon name="trash" className="w-3.5 h-3.5" /> Delete
											</button>
											<button
												onClick={exitSelectMode}
												className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-text-muted transition-colors inline-flex items-center gap-1"
											>
												<Icon name="check" className="w-3.5 h-3.5" /> Done
											</button>
										</>
									) : reordering ? (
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
									) : (
										<>
											{photos.length > 0 ? (
												<button
													onClick={enterSelectMode}
													className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-text-muted hover:text-text transition-colors inline-flex items-center gap-1"
												>
													<Icon name="check" className="w-3.5 h-3.5" /> Select
												</button>
											) : null}
											{photos.length > 1 ? (
												<button
													onClick={enterReorderMode}
													className="px-3 py-1 rounded-md text-xs font-medium bg-surface-hover text-text-muted hover:text-text transition-colors inline-flex items-center gap-1"
												>
													<Icon name="grid" className="w-3.5 h-3.5" /> Reorder
												</button>
											) : null}
											<button
												onClick={() => setShowUploadZoneManual(!showUploadZone)}
												className={`px-3 py-1 rounded-md text-xs font-medium transition-colors inline-flex items-center gap-1 ${showUploadZone ? 'bg-surface-hover text-text-muted' : 'bg-amber-600 hover:bg-amber-500 text-white'}`}
											>
												{showUploadZone ? (
													<>Cancel</>
												) : (
													<>
														<Icon name="plus" className="w-3.5 h-3.5" /> Add Photos
													</>
												)}
											</button>
										</>
									)}
								</div>
							</div>

							<div
								className={`flex-1 overflow-y-auto rounded [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${selectedPhoto && !reordering && !selecting ? 'pb-[200px]' : ''}`}
							>
								{photos.length === 0 ? null : reordering ? (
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
																{photo.hidden ? (
																	<span className="absolute top-1 right-1 px-1 py-0.5 bg-error/80 text-white text-[9px] font-semibold uppercase rounded">
																		Hidden
																	</span>
																) : null}
																{photo.featured ? (
																	<span className="absolute bottom-1 left-1 px-1 py-0.5 bg-amber-500/80 text-white text-[9px] font-semibold uppercase rounded">
																		Featured
																	</span>
																) : null}
																{photo.id === roll.cover_photo_id ? (
																	<span className="absolute bottom-1 right-1 px-1 py-0.5 bg-amber-500/80 text-white text-[9px] font-semibold uppercase rounded">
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
								) : (
									<div className="flex gap-2" ref={measureWidth}>
										{distributed.map((column, idx) => {
											return (
												<div key={idx} className="flex-1 flex flex-col gap-2">
													{column.map((photo) => {
														return (
															<div
																key={photo.id}
																onClick={() =>
																	selecting ? toggleSelect(photo.id) : selectPhoto(photo.id)
																}
																onKeyDown={(e) => {
																	if (e.key === 'Enter' || e.key === ' ') {
																		e.preventDefault();
																		selecting ? toggleSelect(photo.id) : selectPhoto(photo.id);
																	}
																}}
																role="button"
																tabIndex={0}
																className="block w-full rounded overflow-hidden relative group cursor-pointer"
															>
																<PrivateImage
																	path={photo.urls.thumb}
																	alt={photo.title || ''}
																	className="w-full h-auto block"
																	style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
																/>

																{!selecting ? (
																	<div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors pointer-events-none">
																		<div className="absolute bottom-0 left-0 right-0 p-1.5 flex items-center justify-end gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto">
																			<button
																				onClick={(e) => togglePhotoHiddenInline(photo, e)}
																				title={photo.hidden ? 'Show photo' : 'Hide photo'}
																				className="w-9 h-9 lg:w-7 lg:h-7 rounded bg-black/60 hover:bg-black/80 text-white flex items-center justify-center text-base lg:text-sm transition-colors"
																			>
																				<Icon name={photo.hidden ? 'eye-slash' : 'eye'} />
																			</button>
																			<button
																				onClick={(e) => setAsCoverInline(photo, e)}
																				disabled={photo.id === roll.cover_photo_id}
																				title={
																					photo.id === roll.cover_photo_id
																						? 'Current cover'
																						: 'Set as cover'
																				}
																				className={`w-9 h-9 lg:w-7 lg:h-7 rounded bg-black/60 flex items-center justify-center text-base lg:text-sm transition-colors ${photo.id === roll.cover_photo_id ? 'text-yellow-400 cursor-default' : 'hover:bg-black/80 text-white'}`}
																			>
																				<Icon name="star" />
																			</button>
																			<button
																				onClick={(e) => toggleFeaturedInline(photo, e)}
																				title={photo.featured ? 'Unfeature' : 'Feature'}
																				className={`w-9 h-9 lg:w-7 lg:h-7 rounded bg-black/60 hover:bg-black/80 flex items-center justify-center text-base lg:text-sm transition-colors ${photo.featured ? 'text-amber-400' : 'text-white'}`}
																			>
																				<Icon name="sparkle" />
																			</button>
																			<button
																				onClick={(e) => requestDeletePhotoInline(photo, e)}
																				title="Delete photo"
																				className="w-9 h-9 lg:w-7 lg:h-7 rounded bg-black/60 hover:bg-error/80 text-white flex items-center justify-center text-base lg:text-sm transition-colors"
																			>
																				<Icon name="trash" />
																			</button>
																		</div>
																	</div>
																) : null}

																{selecting ? (
																	<div
																		className={`absolute top-1.5 left-1.5 w-5 h-5 rounded border-2 flex items-center justify-center pointer-events-none ${selectedIds.has(photo.id) ? 'bg-amber-500 border-amber-500' : 'border-white/60 bg-black/30'}`}
																	>
																		{selectedIds.has(photo.id) ? (
																			<Icon name="check" className="w-3.5 h-3.5 text-white" />
																		) : null}
																	</div>
																) : selectedPhotoId === photo.id ? (
																	<div className="absolute inset-0 rounded border-2 border-amber-500 pointer-events-none" />
																) : null}

																{photo.hidden ? (
																	<span
																		className={`absolute top-1 ${selecting ? 'left-8' : 'left-1'} px-1 py-0.5 bg-error/80 text-white text-[9px] font-semibold uppercase rounded`}
																	>
																		Hidden
																	</span>
																) : null}
																{photo.featured ? (
																	<span className="absolute bottom-1 left-1 px-1 py-0.5 bg-amber-500/80 text-white text-[9px] font-semibold uppercase rounded">
																		Featured
																	</span>
																) : null}
																{photo.id === roll.cover_photo_id ? (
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
			{selectedPhoto && roll && !reordering && !selecting ? (
				<div className="hidden lg:block fixed bottom-4 left-[calc(140px+50vw)] -translate-x-1/2 z-50 bg-surface border border-border rounded-lg shadow-[0_-4px_24px_rgba(0,0,0,0.4)] w-[min(56rem,calc(100vw-280px-3rem))]">
					<div className="flex gap-5 p-4 max-w-full">
						<div className="w-[160px] flex-shrink-0">
							<PrivateImage
								path={selectedPhoto.urls.medium || selectedPhoto.urls.thumb}
								alt={selectedPhoto.title || ''}
								className="w-full rounded object-contain max-h-[140px]"
							/>
							<div className="flex items-center gap-2 mt-2">
								<button
									onClick={togglePhotoHidden}
									className={`px-2 py-0.5 rounded text-[11px] border transition-colors ${photoHidden ? 'border-error/30 text-error/70' : 'border-success/30 text-success'}`}
								>
									{photoHidden ? 'Hidden' : 'Visible'}
								</button>
								<button
									onClick={setAsCover}
									disabled={selectedPhoto.id === roll.cover_photo_id}
									className="px-2 py-0.5 rounded text-[11px] border border-yellow-500/30 text-yellow-400 hover:border-yellow-500/60 transition-colors disabled:opacity-30 disabled:cursor-default"
								>
									{selectedPhoto.id === roll.cover_photo_id ? 'Cover' : 'Set Cover'}
								</button>
							</div>
						</div>

						<div className="flex-1 min-w-0 space-y-2">
							<div className="grid grid-cols-4 gap-2">
								<div>
									<label
										htmlFor="photo-title"
										className="block text-[10px] uppercase tracking-wide text-text-muted mb-0.5"
									>
										Title
									</label>
									<input
										id="photo-title"
										value={photoTitle}
										onChange={(e) => setPhotoTitle(e.target.value)}
										placeholder="Optional title"
										className="w-full px-2 py-1.5 bg-bg border border-border rounded text-sm focus:outline-none focus:border-accent placeholder:text-text-muted/40"
									/>
								</div>
								<div>
									<label
										htmlFor="photo-camera"
										className="block text-[10px] uppercase tracking-wide text-text-muted mb-0.5"
									>
										Camera
									</label>
									<input
										id="photo-camera"
										value={photoCamera}
										onChange={(e) => setPhotoCamera(e.target.value)}
										placeholder={camera || 'Camera'}
										className="w-full px-2 py-1.5 bg-bg border border-border rounded text-sm focus:outline-none focus:border-accent placeholder:text-text-muted/40"
									/>
								</div>
								<div>
									<label
										htmlFor="photo-film"
										className="block text-[10px] uppercase tracking-wide text-text-muted mb-0.5"
									>
										Film Stock
									</label>
									<input
										id="photo-film"
										value={photoFilmStock}
										onChange={(e) => setPhotoFilmStock(e.target.value)}
										placeholder={filmStock || 'Film Stock'}
										className="w-full px-2 py-1.5 bg-bg border border-border rounded text-sm focus:outline-none focus:border-accent placeholder:text-text-muted/40"
									/>
								</div>
								<div>
									<label
										htmlFor="photo-lens"
										className="block text-[10px] uppercase tracking-wide text-text-muted mb-0.5"
									>
										Lens
									</label>
									<input
										id="photo-lens"
										value={photoLens}
										onChange={(e) => setPhotoLens(e.target.value)}
										placeholder={lens || 'Lens'}
										className="w-full px-2 py-1.5 bg-bg border border-border rounded text-sm focus:outline-none focus:border-accent placeholder:text-text-muted/40"
									/>
								</div>
							</div>
							<div className="grid grid-cols-4 gap-2">
								<div>
									<label
										htmlFor="photo-desc"
										className="block text-[10px] uppercase tracking-wide text-text-muted mb-0.5"
									>
										Description
									</label>
									<input
										id="photo-desc"
										value={photoDescription}
										onChange={(e) => setPhotoDescription(e.target.value)}
										placeholder="Description"
										className="w-full px-2 py-1.5 bg-bg border border-border rounded text-sm focus:outline-none focus:border-accent placeholder:text-text-muted/40"
									/>
								</div>
								<div>
									<label
										htmlFor="photo-location"
										className="block text-[10px] uppercase tracking-wide text-text-muted mb-0.5"
									>
										Location
									</label>
									<input
										id="photo-location"
										value={photoLocation}
										onChange={(e) => setPhotoLocation(e.target.value)}
										placeholder={location || 'Location'}
										className="w-full px-2 py-1.5 bg-bg border border-border rounded text-sm focus:outline-none focus:border-accent placeholder:text-text-muted/40"
									/>
								</div>
								<div>
									<label
										htmlFor="photo-date"
										className="block text-[10px] uppercase tracking-wide text-text-muted mb-0.5"
									>
										Date Taken
									</label>
									<input
										id="photo-date"
										type="date"
										value={photoTakenAt}
										onChange={(e) => setPhotoTakenAt(e.target.value)}
										className="w-full px-2 py-1.5 bg-bg border border-border rounded text-sm focus:outline-none focus:border-accent"
									/>
								</div>
								<div className="flex items-end gap-2">
									<button
										onClick={savePhoto}
										disabled={savingPhoto}
										className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded text-sm font-medium transition-colors disabled:opacity-50"
									>
										{savingPhoto ? 'Saving...' : 'Save'}
									</button>
									<button
										onClick={requestDeletePhoto}
										disabled={deletingPhoto}
										className="px-2 py-1.5 text-error/60 hover:text-error text-sm transition-colors disabled:opacity-50"
									>
										Delete
									</button>
									<button
										onClick={() => setSelectedPhotoId(null)}
										className="px-2 py-1.5 text-text-muted hover:text-text text-sm transition-colors ml-auto"
									>
										&times;
									</button>
								</div>
							</div>
						</div>
					</div>
				</div>
			) : null}
		</>
	);
}
