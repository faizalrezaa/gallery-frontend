import type {
	Photo,
	PhotosResponse,
	Collection,
	SiteSettings,
	ApiError,
	Roll,
	AdminStats,
	UploadMode,
	UploadTicket,
	UploadResult
} from './types';

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
	accessToken = token;
}

export function getAccessToken(): string | null {
	return accessToken;
}

class RequestError extends Error {
	status: number;

	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}

class ApiClient {
	// Keep the completion ID across manual retries, never the signed URL.
	private completions = new WeakMap<File, { rollId: string; id: string; sha256: string }>();

	private refreshing?: Promise<boolean>;

	private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
		const res = await this.fetchResponse(path, options);
		if (res.status === 204) return undefined as T;
		return res.json();
	}

	private async fetchResponse(path: string, options: RequestInit): Promise<Response> {
		const headers: Record<string, string> = {
			...((options.headers as Record<string, string>) || {})
		};

		if (accessToken) {
			headers['Authorization'] = `Bearer ${accessToken}`;
		}

		// Don't set Content-Type for FormData (browser sets boundary)
		if (!(options.body instanceof FormData)) {
			headers['Content-Type'] = 'application/json';
		}

		let res = await fetch(path, {
			...options,
			headers,
			credentials: 'include' // send cookies (refresh token)
		});

		if (
			res.status === 401 &&
			accessToken &&
			(path.startsWith('/api/admin/') || path === '/api/auth/change-password')
		) {
			// A parallel request may already have replaced the expired token.
			const refreshed = headers.Authorization !== `Bearer ${accessToken}` || (await this.refresh());
			if (!refreshed || !accessToken) {
				if (!accessToken && typeof window !== 'undefined')
					window.dispatchEvent(new Event('gallery-session-expired'));
				throw new Error('Session expired');
			}
			headers.Authorization = `Bearer ${accessToken}`;
			res = await fetch(path, { ...options, headers, credentials: 'include' });
		}

		if (!res.ok) {
			const err: ApiError = await res.json();
			throw new RequestError(err.error, res.status);
		}

		return res;
	}

	async preview(path: string, signal: AbortSignal): Promise<Blob> {
		if (!/^\/api\/admin\/media\/[a-f0-9-]{36}\/(thumb|medium|full)$/.test(path)) {
			throw new Error('Invalid admin preview URL');
		}
		const res = await this.fetchResponse(path, { signal, cache: 'no-store', redirect: 'error' });
		return res.blob();
	}

	refresh(): Promise<boolean> {
		// Share a single request within this tab. Where supported, Web Locks
		// also serialize cookie rotation across tabs on the same origin.
		if (!this.refreshing) {
			const refresh = () => this.rotateToken();
			const pending = navigator.locks ? navigator.locks.request('gallery-refresh', refresh) : refresh();
			this.refreshing = Promise.resolve(pending).finally(() => {
				this.refreshing = undefined;
			});
		}
		return this.refreshing;
	}

	private async rotateToken(): Promise<boolean> {
		const previous = accessToken;
		try {
			const res = await fetch('/api/auth/refresh', {
				method: 'POST',
				credentials: 'include'
			});
			if (!res.ok) {
				if (res.status === 401 && previous === accessToken) accessToken = null;
				return false;
			}
			const data = await res.json();
			if (previous !== accessToken) return false;
			accessToken = data.access_token;
			return true;
		} catch {
			return false;
		}
	}

	// Public endpoints
	async getPhotos(cursor?: string, limit = 20, featured?: boolean): Promise<PhotosResponse> {
		const params = new URLSearchParams({ limit: String(limit) });
		if (cursor) params.set('cursor', cursor);
		if (featured) params.set('featured', 'true');
		return this.request(`/api/photos?${params}`);
	}

	async getPhoto(slug: string): Promise<Photo> {
		return this.request(`/api/photos/${slug}`);
	}

	async getCollections(): Promise<Collection[]> {
		return this.request('/api/collections');
	}

	async getCollection(slug: string): Promise<Collection> {
		return this.request(`/api/collections/${slug}`);
	}

	async getSiteSettings(): Promise<SiteSettings> {
		return this.request('/api/site');
	}

	// Auth
	async login(email: string, password: string): Promise<{ access_token: string }> {
		return this.request('/api/auth/login', {
			method: 'POST',
			body: JSON.stringify({ email, password })
		});
	}

	async logout(): Promise<void> {
		await this.request('/api/auth/logout', { method: 'POST' });
		accessToken = null;
	}

	async changePassword(currentPassword: string, newPassword: string): Promise<void> {
		await this.request('/api/auth/change-password', {
			method: 'POST',
			body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
		});
		accessToken = null;
	}

	// Admin - Photos
	async getAdminPhotos(): Promise<PhotosResponse> {
		return this.request('/api/admin/photos');
	}

	async updatePhoto(id: string, data: Partial<Photo>): Promise<Photo> {
		return this.request(`/api/admin/photos/${id}`, {
			method: 'PATCH',
			body: JSON.stringify(data)
		});
	}

	async deletePhoto(id: string): Promise<void> {
		await this.request(`/api/admin/photos/${id}`, { method: 'DELETE' });
	}

	// Admin - Rolls
	async getRolls(): Promise<Roll[]> {
		return this.request<Roll[]>('/api/admin/rolls');
	}

	async getRoll(id: string): Promise<Roll> {
		return this.request<Roll>(`/api/admin/rolls/${id}`);
	}

	async createRoll(data: {
		title: string;
		description?: string;
		camera?: string;
		film_stock?: string;
		lens?: string;
		location?: string;
		shot_at?: string;
	}): Promise<Roll> {
		return this.request<Roll>('/api/admin/rolls', { method: 'POST', body: JSON.stringify(data) });
	}

	async updateRoll(id: string, data: Record<string, unknown>): Promise<Roll> {
		return this.request<Roll>(`/api/admin/rolls/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
	}

	async deleteRoll(id: string): Promise<void> {
		return this.request(`/api/admin/rolls/${id}`, { method: 'DELETE' });
	}

	private async directUpload(rollId: string, file: File): Promise<UploadResult> {
		const path = `/api/admin/rolls/${rollId}/uploads`;
		let pending = this.completions.get(file);
		if (!pending || pending.rollId !== rollId) {
			const ticket = await this.request<UploadTicket>(path, {
				method: 'POST',
				body: JSON.stringify({ filename: file.name, content_type: file.type, size: file.size })
			});
			const url = new URL(ticket.upload_url);
			if (
				!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(ticket.upload_id) ||
				ticket.method !== 'PUT' ||
				ticket.headers['Content-Type'] !== file.type ||
				url.username ||
				url.password ||
				(url.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && url.protocol === 'http:'))
			) {
				throw new Error('Invalid upload destination');
			}
			const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
			const sha256 = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
			// Never pass a storage URL to fetchResponse. It adds application credentials.
			const res = await fetch(ticket.upload_url, {
				method: 'PUT',
				headers: { 'Content-Type': file.type },
				body: file,
				credentials: 'omit',
				redirect: 'error',
				referrerPolicy: 'no-referrer',
				signal: AbortSignal.timeout(5 * 60_000)
			});
			if (!res.ok) throw new Error('File transfer failed');
			pending = { rollId, id: ticket.upload_id, sha256 };
			this.completions.set(file, pending);
		}

		try {
			const result = await this.request<UploadResult>(`${path}/${pending.id}/complete`, {
				method: 'POST',
				body: JSON.stringify({ sha256: pending.sha256 })
			});
			this.completions.delete(file);
			return result;
		} catch (error) {
			// Busy, interrupted and ambiguous responses can safely retry completion.
			if (error instanceof RequestError && [400, 404, 410, 413].includes(error.status)) {
				this.completions.delete(file);
			}
			throw error;
		}
	}

	async uploadRollPhotos(rollId: string, files: File[], mode: UploadMode = 'multipart'): Promise<UploadResult> {
		// The queue submits one file per call. Keep the batch API and its
		// aggregate request limits for existing multipart callers.
		if (mode === 'direct' && files.length === 1) return this.directUpload(rollId, files[0]);
		const formData = new FormData();
		for (const file of files) {
			formData.append('files', file);
		}
		return this.request<UploadResult>(`/api/admin/rolls/${rollId}/photos`, {
			method: 'POST',
			body: formData
		});
	}

	async reorderRollPhotos(rollId: string, orders: { id: string; sort_order: number }[]): Promise<void> {
		return this.request(`/api/admin/rolls/${rollId}/photos/reorder`, {
			method: 'POST',
			body: JSON.stringify({ orders })
		});
	}

	// Admin Stats
	async getAdminStats(): Promise<AdminStats> {
		return this.request<AdminStats>('/api/admin/stats');
	}

	// Public Rolls
	async getPublicRolls(): Promise<Roll[]> {
		return this.request<Roll[]>('/api/rolls');
	}

	async getPublicRoll(slug: string): Promise<Roll> {
		return this.request<Roll>(`/api/rolls/${slug}`);
	}

	// Admin - Collections
	async getAdminCollections(): Promise<Collection[]> {
		return this.request('/api/admin/collections');
	}

	async getAdminCollection(id: string): Promise<Collection> {
		return this.request<Collection>(`/api/admin/collections/${id}`);
	}

	async createCollection(data: { title: string; description?: string }): Promise<Collection> {
		return this.request('/api/admin/collections', {
			method: 'POST',
			body: JSON.stringify(data)
		});
	}

	async updateCollection(id: string, data: Partial<Collection>): Promise<Collection> {
		return this.request(`/api/admin/collections/${id}`, {
			method: 'PATCH',
			body: JSON.stringify(data)
		});
	}

	async deleteCollection(id: string): Promise<void> {
		await this.request(`/api/admin/collections/${id}`, { method: 'DELETE' });
	}

	async setCollectionPhotos(
		id: string,
		photos: { photo_id: string; sort_order: number }[]
	): Promise<void> {
		await this.request(`/api/admin/collections/${id}/photos`, {
			method: 'PUT',
			body: JSON.stringify({ photos })
		});
	}

	// Admin - Settings
	async updateSiteSettings(settings: Partial<SiteSettings>): Promise<void> {
		await this.request('/api/admin/settings', {
			method: 'PATCH',
			body: JSON.stringify(settings)
		});
	}
}

export const api = new ApiClient();
