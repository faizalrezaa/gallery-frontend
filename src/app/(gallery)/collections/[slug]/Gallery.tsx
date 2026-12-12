'use client';
import type { Photo, Collection } from '@/lib/types';
import MasonryGrid from '@/components/MasonryGrid';
import Lightbox from '@/components/Lightbox';
import { useState } from 'react';
import Link from 'next/link';

export default function Gallery({ collection }: { collection: Collection }) {
	const [lightboxOpen, setLightboxOpen] = useState(false);
	const [lightboxIndex, setLightboxIndex] = useState(0);

	function openLightbox(_photo: Photo, index: number) {
		setLightboxIndex(index);
		setLightboxOpen(true);
	}

	return (
		<>
			<div className="max-w-7xl mx-auto px-4 py-8">
				<div className="mb-8">
					<Link
						href="/collections"
						className="text-text-muted hover:text-text text-sm transition-colors"
					>
						&larr; Collections
					</Link>
					<h1 className="text-3xl font-medium mt-2">{collection.title}</h1>
					{collection.description ? (
						<p className="text-text-muted mt-2">{collection.description}</p>
					) : null}
				</div>

				{collection.photos && collection.photos.length > 0 ? (
					<MasonryGrid photos={collection.photos} onPhotoClick={openLightbox} />
				) : (
					<p className="text-center py-16 text-text-muted">No photos in this collection.</p>
				)}
			</div>
			{lightboxOpen && collection.photos ? (
				<Lightbox
					photos={collection.photos}
					currentIndex={lightboxIndex}
					onClose={() => setLightboxOpen(false)}
				/>
			) : null}
		</>
	);
}
