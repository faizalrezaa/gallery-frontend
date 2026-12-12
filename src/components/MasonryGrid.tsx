'use client';
import type { Photo } from '@/lib/types';
import PhotoCard from './PhotoCard';

import { useContainerWidth, distribute } from '@/lib/layout';

export default function MasonryGrid({
	photos,
	onPhotoClick
}: {
	photos: Photo[];
	onPhotoClick: (photo: Photo, index: number) => void;
}) {
	const [containerWidth, measureWidth] = useContainerWidth();
	const columns = containerWidth < 640 ? 1 : containerWidth < 1024 ? 2 : 3;
	const distributed = distribute(photos, columns);

	return (
		<div className="flex gap-2 sm:gap-3" ref={measureWidth}>
			{distributed.map((column, colIdx) => {
				return (
					<div key={colIdx} className="flex-1 flex flex-col gap-2 sm:gap-3">
						{column.map((photo) => {
							const globalIndex = photos.indexOf(photo);
							return (
								<button
									key={photo.id}
									className="block w-full cursor-pointer"
									onClick={() => onPhotoClick(photo, globalIndex)}
								>
									<PhotoCard photo={photo} showOverlay />
								</button>
							);
						})}
					</div>
				);
			})}
		</div>
	);
}
