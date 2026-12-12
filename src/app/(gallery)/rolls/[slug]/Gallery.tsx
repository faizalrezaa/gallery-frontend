'use client';
import type { Photo, Roll } from '@/lib/types';
import MasonryGrid from '@/components/MasonryGrid';
import Lightbox from '@/components/Lightbox';
import { useState } from 'react';
import Link from 'next/link';

export default function Gallery({ roll }: { roll: Roll }) {
	const [lightboxOpen, setLightboxOpen] = useState(false);
	const [lightboxIndex, setLightboxIndex] = useState(0);

	function openLightbox(_photo: Photo, index: number) {
		setLightboxIndex(index);
		setLightboxOpen(true);
	}

	const metaItems = [
		roll.camera,
		roll.film_stock,
		roll.lens,
		roll.location,
		roll.shot_at ? formatDate(roll.shot_at) : null
	].filter(Boolean);

	function formatDate(dateStr: string): string {
		try {
			return new Date(dateStr).toLocaleDateString('en-US', {
				year: 'numeric',
				month: 'long',
				timeZone: 'UTC'
			});
		} catch {
			return dateStr;
		}
	}

	return (
		<>
			<div className="max-w-7xl mx-auto px-4 py-8">
				<div className="mb-8">
					<Link href="/rolls" className="text-text-muted hover:text-text text-sm transition-colors">
						&larr; Rolls
					</Link>
					<h1 className="text-3xl font-medium mt-2">{roll.title}</h1>
					{roll.description ? <p className="text-text-muted mt-2">{roll.description}</p> : null}
					{metaItems.length > 0 ? (
						<p className="text-sm text-text-muted mt-2">{metaItems.join(' · ')}</p>
					) : null}
				</div>

				{roll.photos && roll.photos.length > 0 ? (
					<MasonryGrid photos={roll.photos} onPhotoClick={openLightbox} />
				) : (
					<p className="text-center py-16 text-text-muted">No photos in this roll.</p>
				)}
			</div>
			{lightboxOpen && roll.photos ? (
				<Lightbox
					photos={roll.photos}
					currentIndex={lightboxIndex}
					onClose={() => setLightboxOpen(false)}
				/>
			) : null}
		</>
	);
}
