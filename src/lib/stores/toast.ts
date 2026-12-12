type Toast = { id: number; message: string; type: 'success' | 'error' };
let items: Toast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();
function update(value: Toast[]) {
	items = value;
	listeners.forEach((listener) => listener());
}
function dismiss(id: number) {
	update(items.filter((item) => item.id !== id));
}
function add(message: string, type: Toast['type']) {
	const id = nextId++;
	update([...items, { id, message, type }]);
	setTimeout(() => dismiss(id), type === 'success' ? 3000 : 5000);
}
export const toasts = {
	subscribe(listener: () => void) {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	},
	snapshot: () => items,
	success: (message: string) => add(message, 'success'),
	error: (message: string) => add(message, 'error'),
	dismiss
};
