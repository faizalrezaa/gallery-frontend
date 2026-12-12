'use client';
import { useEffect, useRef } from 'react';

export default function ConfirmDialog({
	open = false,
	title = 'Confirm',
	message = 'Are you sure?',
	confirmLabel = 'Delete',
	cancelLabel = 'Cancel',
	variant = 'danger' as 'danger' | 'warning',
	onConfirm,
	onCancel
}: {
	open: boolean;
	title?: string;
	message?: string;
	confirmLabel?: string;
	cancelLabel?: string;
	variant?: 'danger' | 'warning';
	onConfirm: () => void;
	onCancel: () => void;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		const dialogEl = dialogRef.current;
		if (!dialogEl) return;
		if (open && !dialogEl.open) {
			dialogEl.showModal();
		} else if (!open && dialogEl.open) {
			dialogEl.close();
		}
	}, [open]);

	function handleKeydown(e: React.KeyboardEvent) {
		if (e.key === 'Escape') {
			e.preventDefault();
			onCancel();
		}
	}

	function handleBackdropClick(e: React.MouseEvent) {
		if (e.target === dialogRef.current) {
			onCancel();
		}
	}

	return open ? (
		<dialog
			ref={dialogRef}
			onKeyDown={handleKeydown}
			onClick={handleBackdropClick}
			className="fixed inset-0 z-[200] bg-transparent backdrop:bg-black/60 p-0 m-auto border-0 outline-none max-w-md w-full"
		>
			<div className="bg-surface border border-border rounded-xl p-6 shadow-2xl">
				<h2 className="text-lg font-semibold text-text mb-2">{title}</h2>
				<p className="text-sm text-text-muted leading-relaxed mb-6">{message}</p>

				<div className="flex items-center justify-end gap-3">
					<button
						onClick={onCancel}
						className="px-4 py-2 rounded-md text-sm text-text-muted border border-border hover:border-text-muted/40 hover:text-text transition-colors"
					>
						{cancelLabel}
					</button>
					<button
						onClick={onConfirm}
						className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${variant === 'danger' ? 'bg-error hover:bg-error/80 text-white' : 'bg-amber-600 hover:bg-amber-500 text-white'}`}
					>
						{confirmLabel}
					</button>
				</div>
			</div>
		</dialog>
	) : null;
}
