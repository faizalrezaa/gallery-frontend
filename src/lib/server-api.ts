import { cache } from 'react';
import { notFound } from 'next/navigation.js';
import type { Photo, Roll, Collection, SiteSettings, PhotosResponse } from './types';

// Only public GETs. Never forward incoming cookies or browser session state.
async function read<T>(path: string): Promise<T> {
	const origin = process.env.API_URL || 'http://127.0.0.1:8080';
	const res = await fetch(new URL('/api/' + path, origin), {
		cache: 'no-store',
		credentials: 'omit',
		redirect: 'error'
	});
	if (res.status === 404) notFound();
	if (!res.ok) throw new Error('Gallery request failed (' + res.status + ')');
	return res.json();
}
export const getSettings = cache(async (): Promise<SiteSettings> =>
	read<SiteSettings>('site').catch(() => ({
		site_title: 'Gallery',
		site_description: '',
		photographer_name: '',
		about_text: '',
		social_links: [],
		accent_color: '#f5f5f5'
	}))
);
export const getFeatured = cache(async (): Promise<PhotosResponse> =>
	read<PhotosResponse>('photos?limit=20&featured=true').catch(() => ({ data: [], next_cursor: null }))
);
export const getRolls = cache(async () => read<Roll[]>('rolls').catch(() => []));
export const getCollections = cache(async () => read<Collection[]>('collections').catch(() => []));
export const getRoll = cache((slug: string) => read<Roll>('rolls/' + encodeURIComponent(slug)));
export const getCollection = cache((slug: string) =>
	read<Collection>('collections/' + encodeURIComponent(slug))
);
export const getPhoto = cache((slug: string) => read<Photo>('photos/' + encodeURIComponent(slug)));
