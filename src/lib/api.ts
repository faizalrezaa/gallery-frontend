import type { Photo, PhotosResponse, Collection, SiteSettings, ApiError, Roll, AdminStats, UploadResult } from './types';

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
	accessToken = token;
}

export function getAccessToken(): string | null {
	return accessToken;
}

class ApiClient {
	private baseUrl: string;
	private refreshing?: Promise<boolean>;

	constructor(baseUrl: string = '') {
		this.baseUrl = baseUrl;
	}

	private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
		const res = await this.fetchResponse(path, options);
		if (res.status === 204) return undefined as T;
		return res.json();
	}

	private async fetchResponse(path: string, options: RequestInit): Promise<Response> {
		const headers: Record<string, string> = {
			...(options.headers as Record<string, string> || {})
		};

		if (accessToken) {
			headers['Authorization'] = `Bearer ${accessToken}`;
		}

		// Don't set Content-Type for FormData (browser sets boundary)
		if (!(options.body instanceof FormData)) {
			headers['Content-Type'] = 'application/json';
		}

		let res = await fetch(`${this.baseUrl}${path}`, {
			...options,
			headers,
			credentials: 'include' // send cookies (refresh token)
		});

		if (res.status === 401 && accessToken && (path.startsWith('/api/admin/') || path === '/api/auth/change-password')) {
			// A parallel request may already have replaced the expired token.
			const refreshed = headers.Authorization !== `Bearer ${accessToken}` || await this.refresh();
			if (!refreshed) throw new Error('Session expired');
			headers.Authorization = `Bearer ${accessToken}`;
			res = await fetch(`${this.baseUrl}${path}`, { ...options, headers, credentials: 'include' });
		}

		if (!res.ok) {
			const err: ApiError = await res.json();
			throw new Error(err.error);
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
			const pending = navigator.locks
				? navigator.locks.request('gallery-refresh', refresh)
				: refresh();
			this.refreshing = Promise.resolve(pending).finally(() => { this.refreshing = undefined; });
		}
		return this.refreshing;
	}

	private async rotateToken(): Promise<boolean> {
		const previous = accessToken;
		try {
			const res = await fetch(`${this.baseUrl}/api/auth/refresh`, {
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

	async createRoll(data: { title: string; description?: string; camera?: string; film_stock?: string; lens?: string; location?: string; shot_at?: string }): Promise<Roll> {
		return this.request<Roll>('/api/admin/rolls', { method: 'POST', body: JSON.stringify(data) });
	}

	async updateRoll(id: string, data: Record<string, unknown>): Promise<Roll> {
		return this.request<Roll>(`/api/admin/rolls/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
	}

	async deleteRoll(id: string): Promise<void> {
		return this.request(`/api/admin/rolls/${id}`, { method: 'DELETE' });
	}

	async uploadRollPhotos(rollId: string, files: File[]): Promise<UploadResult> {
		const formData = new FormData();
		for (const file of files) {
			formData.append('files', file);
		}
		return this.request<UploadResult>(`/api/admin/rolls/${rollId}/photos`, { method: 'POST', body: formData });
	}

	async reorderRollPhotos(rollId: string, orders: { id: string; sort_order: number }[]): Promise<void> {
		return this.request(`/api/admin/rolls/${rollId}/photos/reorder`, { method: 'POST', body: JSON.stringify({ orders }) });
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

	async setCollectionPhotos(id: string, photos: { photo_id: string; sort_order: number }[]): Promise<void> {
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

// Server-side client with explicit base URL
export function createServerApi(baseUrl: string): ApiClient {
	return new ApiClient(baseUrl);
}
