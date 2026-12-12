'use client';
import type { Photo, PhotosResponse } from '@/lib/types';
import { api } from '@/lib/api';
import MasonryGrid from '@/components/MasonryGrid';
import Lightbox from '@/components/Lightbox';
import InfiniteScroll from '@/components/InfiniteScroll';
import { useState } from 'react';

export default function Gallery({ photosResponse }: { photosResponse: PhotosResponse }) {
	const [photos, setPhotos] = useState<Photo[]>(photosResponse.data);
	const [cursor, setCursor] = useState<string | null>(photosResponse.next_cursor);
	const [loading, setLoading] = useState(false);
	const [failed, setFailed] = useState(false);

	const [lightboxOpen, setLightboxOpen] = useState(false);
	const [lightboxIndex, setLightboxIndex] = useState(0);

	async function loadMore() {
		if (!cursor || loading) return;
		setLoading(true);
		setFailed(false);
		try {
			const res = await api.getPhotos(cursor, 20, true);
			setPhotos([...photos, ...res.data]);
			setCursor(res.next_cursor);
		} catch {
			setFailed(true);
		} finally {
			setLoading(false);
		}
	}

	function openLightbox(_photo: Photo, index: number) {
		setLightboxIndex(index);
		setLightboxOpen(true);
	}

	return (
		<>
			<div className="max-w-7xl mx-auto px-4 py-8">
				{photos.length > 0 ? (
					<>
						<MasonryGrid photos={photos} onPhotoClick={openLightbox} />

						{failed ? (
							<button className="mx-auto block py-8 text-sm text-text-muted" onClick={loadMore}>
								Retry loading photos
							</button>
						) : (
							<InfiniteScroll hasMore={cursor !== null} loading={loading} onLoadMore={loadMore} />
						)}
					</>
				) : (
					<div className="text-center py-32 text-text-muted">
						<p>No photos yet.</p>
					</div>
				)}
			</div>
			{lightboxOpen ? (
				<Lightbox photos={photos} currentIndex={lightboxIndex} onClose={() => setLightboxOpen(false)} />
			) : null}
		</>
	);
}
