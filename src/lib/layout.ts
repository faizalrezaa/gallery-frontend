import { useCallback, useEffect, useState } from 'react';
import type { Photo } from './types';

export function useContainerWidth() {
	const [width, setWidth] = useState(0);
	const measure = useCallback((node: HTMLDivElement | null) => {
		if (!node) return;
		const observer = new ResizeObserver(() => setWidth(node.clientWidth));
		observer.observe(node);
		return () => observer.disconnect();
	}, []);
	return [width, measure] as const;
}
export function distribute(photos: Photo[], count: number) {
	const columns: Photo[][] = Array.from({ length: count }, () => []);
	const heights = new Array<number>(count).fill(0);
	for (const photo of photos) {
		const shortest = heights.indexOf(Math.min(...heights));
		columns[shortest].push(photo);
		heights[shortest] += photo.height / photo.width;
	}
	return columns;
}
export function useWindowKeydown(handler: (event: KeyboardEvent) => void) {
	useEffect(() => {
		window.addEventListener('keydown', handler);
		return () => window.removeEventListener('keydown', handler);
	}, [handler]);
}
export function useUnsavedChanges(dirty: boolean) {
	useEffect(() => {
		if (!dirty) return;
		const warn = (e: BeforeUnloadEvent) => {
			e.preventDefault();
			e.returnValue = true;
		};
		const check = (e: MouseEvent) => {
			const link = e.target instanceof Element && e.target.closest('a');
			if (!link || link.target || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
			if (!window.confirm('You have unsaved changes. Leave this page?')) {
				e.preventDefault();
				e.stopPropagation();
			}
		};
		window.addEventListener('beforeunload', warn);
		document.addEventListener('click', check, true);
		return () => {
			window.removeEventListener('beforeunload', warn);
			document.removeEventListener('click', check, true);
		};
	}, [dirty]);
}
