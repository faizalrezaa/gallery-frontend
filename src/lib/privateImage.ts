import { api } from './api.ts';

// Image elements cannot set a bearer header. Keep the authenticated response
// local to this element and discard it when the preview changes or unmounts.
export function privateImage(node: HTMLImageElement, path: string) {
	let pending: AbortController;
	let url: string | undefined;

	function clear() {
		pending?.abort();
		node.removeAttribute('src');
		if (url) URL.revokeObjectURL(url);
		url = undefined;
	}

	function update(path: string) {
		clear();
		pending = new AbortController();
		const { signal } = pending;
		api.preview(path, signal).then((blob) => {
			if (signal.aborted) return;
			url = URL.createObjectURL(blob);
			node.src = url;
		}).catch(() => {
			if (!signal.aborted) node.alt ||= 'Preview unavailable';
		});
	}

	update(path);
	return { update, destroy: clear };
}
