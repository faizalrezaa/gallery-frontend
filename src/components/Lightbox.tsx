'use client';
import type { Photo } from '@/lib/types';
import Icon from '@/components/Icon';
import { useState, useEffect } from 'react';
import { useWindowKeydown } from '@/lib/layout';

export default function Lightbox({
	photos,
	currentIndex = 0,
	onClose
}: {
	photos: Photo[];
	currentIndex: number;
	onClose: () => void;
}) {
	const [index, setIndex] = useState(currentIndex);
	const [showMeta, setShowMeta] = useState(false);
	const [touchStartX, setTouchStartX] = useState(0);

	const photo = photos[index];

	// Lock body scroll while lightbox is open
	useEffect(() => {
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = '';
		};
	}, []);

	function next() {
		if (index < photos.length - 1) setIndex(index + 1);
	}

	function prev() {
		if (index > 0) setIndex(index - 1);
	}

	function handleKeydown(e: KeyboardEvent) {
		switch (e.key) {
			case 'ArrowRight':
				next();
				break;
			case 'ArrowLeft':
				prev();
				break;
			case 'Escape':
				onClose();
				break;
			case 'i':
				setShowMeta(!showMeta);
				break;
		}
	}

	function handleTouchStart(e: React.TouchEvent) {
		setTouchStartX(e.touches[0].clientX);
	}

	const [copied, setCopied] = useState(false);

	function copyLink() {
		const url = `${window.location.origin}/photos/${photo.slug}`;
		navigator.clipboard.writeText(url);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	}

	function handleTouchEnd(e: React.TouchEvent) {
		const diff = e.changedTouches[0].clientX - touchStartX;
		if (Math.abs(diff) > 50) {
			if (diff > 0) prev();
			else next();
		}
	}

	useWindowKeydown(handleKeydown);

	return (
		<div
			className="fixed inset-0 z-[100] bg-black flex items-center justify-center lightbox-in"
			role="dialog"
			aria-modal="true"
			onTouchStart={handleTouchStart}
			onTouchEnd={handleTouchEnd}
		>
			<button
				className="absolute top-4 right-4 z-10 text-white/60 hover:text-white text-2xl p-2"
				onClick={onClose}
				aria-label="Close"
			>
				&times;
			</button>

			{index > 0 ? (
				<button
					className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-white/40 hover:text-white text-4xl p-2"
					onClick={prev}
					aria-label="Previous"
				>
					&lsaquo;
				</button>
			) : null}
			{index < photos.length - 1 ? (
				<button
					className="absolute right-4 top-1/2 -translate-y-1/2 z-10 text-white/40 hover:text-white text-4xl p-2"
					onClick={next}
					aria-label="Next"
				>
					&rsaquo;
				</button>
			) : null}

			{photo ? (
				<img
					src={photo.urls.full || photo.urls.medium}
					alt={photo.title || ''}
					className="max-w-full max-h-full object-contain select-none"
				/>
			) : null}

			<div className="absolute bottom-0 left-0 right-0 z-10">
				{showMeta && photo ? (
					<div className="bg-gradient-to-t from-black/80 to-transparent p-6 pt-16">
						{photo.title ? <h2 className="text-white text-lg font-medium">{photo.title}</h2> : null}
						{photo.description ? (
							<p className="text-white/70 text-sm mt-1">{photo.description}</p>
						) : null}
						<div className="flex items-center gap-4 mt-2 text-white/50 text-xs">
							<span className="text-white/30">
								{index + 1} / {photos.length}
							</span>
							{photo.film_stock ? <span>{photo.film_stock}</span> : null}
							{photo.camera ? <span>{photo.camera}</span> : null}
							{photo.lens ? <span>{photo.lens}</span> : null}
							{photo.location ? <span>{photo.location}</span> : null}
							<button
								className="ml-auto text-white/40 hover:text-white transition-colors"
								onClick={copyLink}
							>
								{copied ? <>Copied!</> : <Icon name="link" className="w-4 h-4 inline -mt-0.5" />}
							</button>
							<button
								className="text-white/40 hover:text-white transition-colors"
								onClick={() => setShowMeta(false)}
							>
								Hide info
							</button>
						</div>
					</div>
				) : (
					<div className="flex items-center justify-between p-4">
						<span className="text-white/30 text-sm">
							{index + 1} / {photos.length}
						</span>
						<div className="flex items-center gap-4">
							<button
								className="text-white/40 hover:text-white text-sm transition-colors"
								onClick={copyLink}
							>
								{copied ? <>Copied!</> : <Icon name="link" className="w-4 h-4 inline -mt-0.5" />}
							</button>
							<button
								className="text-white/40 hover:text-white text-sm transition-colors"
								onClick={() => setShowMeta(true)}
							>
								Info
							</button>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
