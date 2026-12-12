'use client';
import Link from 'next/link';

export default function GalleryError() {
	return (
		<div className="max-w-7xl mx-auto px-4 py-32 text-center">
			<h1 className="text-3xl font-medium mb-4">Could not load the gallery</h1>
			<Link href="/" className="text-sm text-text-muted hover:text-text transition-colors">
				← Back to gallery
			</Link>
		</div>
	);
}
