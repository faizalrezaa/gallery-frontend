'use client';
import type { Photo } from '@/lib/types';
import { blurhashToDataURL } from '@/lib/blurhash';
import { useState, useEffect, useRef } from 'react';

export default function PhotoCard({
	photo,
	showOverlay = false
}: {
	photo: Photo;
	showOverlay?: boolean;
}) {
	const [loaded, setLoaded] = useState(false);
	const imgEl = useRef<HTMLImageElement>(null);

	const aspectRatio = `${photo.width} / ${photo.height}`;
	const [placeholder, setPlaceholder] = useState<string | null>(null);
	useEffect(() => {
		if (photo.blur_hash) setPlaceholder(blurhashToDataURL(photo.blur_hash, 32, 32));
	}, [photo.blur_hash]);

	const srcset = (() => {
		const parts: string[] = [];
		if (photo.urls.thumb) parts.push(`${photo.urls.thumb} 400w`);
		if (photo.urls.medium) parts.push(`${photo.urls.medium} 1200w`);
		if (photo.urls.full) parts.push(`${photo.urls.full} 2400w`);
		return parts.join(', ');
	})();

	const metaLine = (() => {
		const parts: string[] = [];
		if (photo.camera) parts.push(photo.camera);
		if (photo.film_stock) parts.push(photo.film_stock);
		if (photo.lens) parts.push(photo.lens);
		return parts.join(' · ');
	})();

	useEffect(() => {
		if (imgEl.current?.complete) setLoaded(true);
	}, [photo.id]);

	return (
		<div
			className="relative overflow-hidden rounded-sm bg-surface group"
			style={{ aspectRatio: aspectRatio }}
		>
			{placeholder && !loaded ? (
				<img src={placeholder} alt="" className="absolute inset-0 w-full h-full object-cover" />
			) : null}

			<img
				ref={imgEl}
				src={photo.urls.medium || photo.urls.thumb}
				srcSet={srcset}
				sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
				alt={photo.title || ''}
				loading="lazy"
				className={`w-full h-full object-cover transition-opacity duration-300 ${loaded ? '' : 'opacity-0'}`}
				onLoad={() => setLoaded(true)}
			/>

			{showOverlay && (photo.title || metaLine || photo.location) ? (
				<div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none flex items-end">
					<div className="p-3 w-full">
						{photo.title ? (
							<p className="text-white text-sm font-medium truncate">{photo.title}</p>
						) : null}
						{metaLine ? <p className="text-white/70 text-xs truncate mt-0.5">{metaLine}</p> : null}
						{photo.location ? (
							<p className="text-white/50 text-xs truncate mt-0.5">{photo.location}</p>
						) : null}
					</div>
				</div>
			) : null}
		</div>
	);
}
