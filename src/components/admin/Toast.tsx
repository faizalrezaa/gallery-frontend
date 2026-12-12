'use client';
import { toasts } from '@/lib/stores/toast';
import { useSyncExternalStore } from 'react';

export default function Toast() {
	const items = useSyncExternalStore(toasts.subscribe, toasts.snapshot, toasts.snapshot);

	return items.length > 0 ? (
		<div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
			{items.map((toast) => {
				return (
					<div
						key={toast.id}
						className={`pointer-events-auto px-4 py-3 rounded-lg shadow-lg text-sm font-medium flex items-center gap-3 min-w-[280px] max-w-[400px] ${toast.type === 'success' ? 'bg-emerald-950 text-success border border-success/40' : 'bg-red-950 text-error border border-error/40'} toast-in`}
					>
						<span className="flex-shrink-0 text-base">
							{toast.type === 'success' ? '\u2713' : '\u2717'}
						</span>
						<span className="flex-1">{toast.message}</span>
						<button
							onClick={() => toasts.dismiss(toast.id)}
							className="flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity text-base leading-none"
						>
							&times;
						</button>
					</div>
				);
			})}
		</div>
	) : null;
}
