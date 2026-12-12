'use client';
import type { Photo, Roll } from '@/lib/types';
import MasonryGrid from '@/components/MasonryGrid';
import Lightbox from '@/components/Lightbox';
import { useState } from 'react';
import Link from 'next/link';

export default function Gallery({ rolls }: { rolls: Roll[] }) {
	// Flatten all photos for lightbox navigation
	const allPhotos = rolls.flatMap((r) => r.photos || []);

	const [lightboxOpen, setLightboxOpen] = useState(false);
	const [lightboxIndex, setLightboxIndex] = useState(0);

	// Cumulative photo offset per roll for global lightbox indexing
	const photoOffsets = rolls.map((_r, i) =>
		rolls.slice(0, i).reduce((sum, prev) => sum + (prev.photos?.length || 0), 0)
	);

	function openLightbox(_photo: Photo, _index: number, globalIndex: number) {
		setLightboxIndex(globalIndex);
		setLightboxOpen(true);
	}

	return (
		<>
			<div className="max-w-7xl mx-auto px-4 py-8">
				<div className="mb-8">
					<Link href="/rolls" className="text-text-muted hover:text-text text-sm transition-colors">
						&larr; Rolls
					</Link>
					<h1 className="text-3xl font-medium mt-2">Browse All Photos</h1>
				</div>

				{rolls.length > 0 ? (
					rolls.map((roll, rollIndex) => {
						if (!roll.photos?.length) return null;
						const meta = [roll.camera, roll.film_stock, roll.lens, roll.location].filter(Boolean);
						return (
							<section key={roll.id} className="mb-12">
								<Link href={`/rolls/${roll.slug}`} className="group">
									<h2 className="text-xl font-medium group-hover:text-white transition-colors">
										{roll.title}
									</h2>
									{meta.length > 0 ? (
										<p className="text-sm text-text-muted mt-1">{meta.join(' · ')}</p>
									) : null}
								</Link>
								<div className="mt-4">
									<MasonryGrid
										photos={roll.photos}
										onPhotoClick={(photo, index) =>
											openLightbox(photo, index, photoOffsets[rollIndex] + index)
										}
									/>
								</div>
							</section>
						);
					})
				) : (
					<p className="text-center py-16 text-text-muted">No photos yet.</p>
				)}
			</div>
			{lightboxOpen && allPhotos.length > 0 ? (
				<Lightbox
					photos={allPhotos}
					currentIndex={lightboxIndex}
					onClose={() => setLightboxOpen(false)}
				/>
			) : null}
		</>
	);
}
