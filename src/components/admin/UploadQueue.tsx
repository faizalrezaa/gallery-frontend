'use client';
import { api } from '@/lib/api';
import type { Photo, UploadMode } from '@/lib/types';
import { toasts } from '@/lib/stores/toast';
import { useState, useEffect, useRef } from 'react';
import PrivateImage from '@/components/admin/PrivateImage';

export default function UploadQueue({
	rollId,
	uploadMode,
	onUploaded,
	onAllComplete,
	showDropZone = true
}: {
	rollId: string;
	uploadMode?: UploadMode;
	onUploaded: (photo: Photo) => void;
	onAllComplete?: () => void;
	showDropZone?: boolean;
}) {
	type UploadItem = {
		id: number;
		file: File;
		status: 'pending' | 'uploading' | 'done' | 'failed';
		photo?: Photo;
		error?: string;
	};
	const [items, setItems] = useState<UploadItem[]>([]);
	const [dragging, setDragging] = useState(false);
	const [collapsed, setCollapsed] = useState(false);
	const nextId = useRef(0);
	const fileInput = useRef<HTMLInputElement>(null);
	const busy = useRef(false);
	const hasItems = items.length > 0;
	const activeCount = items.filter((i) => i.status === 'uploading' || i.status === 'pending').length;
	const doneCount = items.filter((i) => i.status === 'done').length;
	const failedCount = items.filter((i) => i.status === 'failed').length;
	const isComplete = hasItems && activeCount === 0;
	const headerText =
		activeCount > 0
			? `Uploading ${activeCount} file${activeCount !== 1 ? 's' : ''}...`
			: failedCount > 0
				? `${doneCount} uploaded, ${failedCount} failed`
				: `Upload complete (${doneCount})`;

	useEffect(() => {
		if (isComplete && doneCount > 0 && !failedCount) {
			onAllComplete?.();
			const timer = setTimeout(clearDone, 60000);
			return () => clearTimeout(timer);
		}
	}, [isComplete, doneCount, failedCount]);

	useEffect(() => {
		const next = items.find((i) => i.status === 'pending');
		if (next && !busy.current) void uploadFile(next);
	}, [items]);

	function handleDrop(e: React.DragEvent) {
		e.preventDefault();
		setDragging(false);
		addFiles(Array.from(e.dataTransfer.files));
	}
	function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
		addFiles(Array.from(e.target.files || []));
		e.target.value = '';
	}
	function addFiles(files: File[]) {
		const images = files.filter((f) => ['image/jpeg', 'image/png'].includes(f.type));
		const added = images.map((file) => ({ file, id: nextId.current++, status: 'pending' as const }));
		setItems((previous) => [...previous, ...added]);
		setCollapsed(false);
	}
	function update(item: UploadItem, change: Partial<UploadItem>) {
		setItems((previous) => previous.map((i) => (i.id === item.id ? { ...i, ...change } : i)));
	}
	async function uploadFile(item: UploadItem) {
		busy.current = true;
		update(item, { status: 'uploading' });
		try {
			const result = await api.uploadRollPhotos(rollId, [item.file], uploadMode);
			const photo = result.uploaded[0];
			if (!photo) throw new Error(result.failed[0]?.error || 'Upload failed');
			update(item, { status: 'done', photo });
			onUploaded(photo);
		} catch (e) {
			update(item, { status: 'failed', error: e instanceof Error ? e.message : 'Upload failed' });
			toasts.error(`Failed to upload ${item.file.name}`);
		} finally {
			busy.current = false;
		}
	}
	function retryItem(item: UploadItem) {
		update(item, { status: 'pending', error: undefined });
	}
	function clearDone() {
		setItems((previous) => previous.filter((i) => i.status !== 'done'));
	}
	function clearAll() {
		setItems((previous) => previous.filter((i) => i.status === 'uploading'));
	}

	return (
		<>
			{showDropZone ? (
				<div>
					<div
						className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${dragging ? 'border-accent bg-accent/5' : 'border-border hover:border-text-muted'}`}
						onDragOver={(e) => {
							e.preventDefault();
							setDragging(true);
						}}
						onDragLeave={() => setDragging(false)}
						onDrop={handleDrop}
						onClick={() => fileInput.current?.click()}
						role="button"
						tabIndex={0}
						onKeyDown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') {
								e.preventDefault();
								fileInput.current?.click();
							}
						}}
					>
						<p className="text-text-muted">
							{dragging ? 'Drop files here' : 'Drag photos here or click to browse'}
						</p>
						<p className="text-xs text-text-muted mt-1">
							JPEG or PNG (default limits of 20 MiB and 24 MP per file)
						</p>
					</div>

					<input
						ref={fileInput}
						type="file"
						accept="image/jpeg,image/png"
						multiple
						className="hidden"
						onChange={handleFileSelect}
					/>
				</div>
			) : null}
			{hasItems ? (
				<div className="fixed bottom-4 right-4 z-[90] w-[360px] max-w-[calc(100vw-2rem)] bg-surface border border-border rounded-lg shadow-2xl overflow-hidden">
					<div className="w-full flex items-center justify-between px-4 py-3 bg-surface-hover">
						<button
							onClick={() => setCollapsed(!collapsed)}
							className="flex items-center gap-2 hover:opacity-80 transition-opacity"
						>
							{activeCount > 0 ? (
								<div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin flex-shrink-0" />
							) : failedCount > 0 ? (
								<span className="text-error text-sm flex-shrink-0">&times;</span>
							) : (
								<span className="text-success text-sm flex-shrink-0">&#10003;</span>
							)}
							<span className="text-sm font-medium text-text">{headerText}</span>
							<span
								className={`text-text-muted text-xs transition-transform ${collapsed ? '' : 'rotate-180'}`}
							>
								&#9660;
							</span>
						</button>
						{isComplete ? (
							<button
								onClick={clearAll}
								className="text-xs text-text-muted hover:text-text transition-colors"
							>
								Clear
							</button>
						) : null}
					</div>

					{!collapsed ? (
						<>
							<div className="max-h-[260px] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden divide-y divide-border">
								{items.map((item) => {
									return (
										<div key={item.id} className="flex items-center gap-3 px-4 py-2.5">
											{item.photo?.urls.thumb ? (
												<PrivateImage
													path={item.photo.urls.thumb}
													alt=""
													className="w-8 h-8 rounded object-cover flex-shrink-0"
												/>
											) : (
												<div className="w-8 h-8 rounded bg-bg flex items-center justify-center text-[10px] text-text-muted flex-shrink-0">
													IMG
												</div>
											)}

											<div className="flex-1 min-w-0">
												<p className="text-xs truncate text-text">{item.file.name}</p>
												<p className="text-[10px] text-text-muted">
													{(item.file.size / 1024 / 1024).toFixed(1)} MB
												</p>
											</div>

											<div className="flex-shrink-0">
												{item.status === 'uploading' ? (
													<div className="w-4 h-4 border-2 border-text-muted border-t-transparent rounded-full animate-spin" />
												) : item.status === 'done' ? (
													<span className="text-success text-sm">&#10003;</span>
												) : item.status === 'failed' ? (
													<div className="flex items-center gap-1.5">
														<span className="text-error text-sm">&times;</span>
														<button
															onClick={() => retryItem(item)}
															className="text-[10px] text-text-muted hover:text-text underline"
														>
															Retry
														</button>
													</div>
												) : (
													<span className="text-text-muted text-[10px]">Pending</span>
												)}
											</div>
										</div>
									);
								})}
							</div>

							{items.some((i) => i.status === 'done') ? (
								<div className="px-4 py-2 border-t border-border">
									<button
										onClick={clearDone}
										className="text-[10px] text-text-muted hover:text-text transition-colors"
									>
										Clear completed
									</button>
								</div>
							) : null}
						</>
					) : null}
				</div>
			) : null}
		</>
	);
}
