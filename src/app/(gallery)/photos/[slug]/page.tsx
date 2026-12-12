import { getPhoto, getSettings } from '@/lib/server-api';
import Link from 'next/link';

type Props = PageProps<'/photos/[slug]'>;
export async function generateMetadata({ params }: Props) {
	const [item, settings] = await Promise.all([getPhoto((await params).slug), getSettings()]);
	return {
		title: (item.title || 'Photo') + ' | ' + settings.site_title,
		openGraph: {
			type: 'article',
			images: item.urls.medium ? [item.urls.medium] : [],
			description: item.description || undefined
		}
	};
}

export default async function Page({ params }: Props) {
	const photo = await getPhoto((await params).slug);
	const metaItems = [photo.camera, photo.film_stock, photo.lens, photo.location].filter(Boolean);

	return (
		<div className="max-w-5xl mx-auto px-4 py-8">
			<div className="mb-6">
				{photo.roll_slug ? (
					<Link
						href={`/rolls/${photo.roll_slug}`}
						className="text-text-muted hover:text-text text-sm transition-colors"
					>
						&larr; {photo.roll_title || 'Back to roll'}
					</Link>
				) : (
					<Link href="/" className="text-text-muted hover:text-text text-sm transition-colors">
						&larr; Back to gallery
					</Link>
				)}
			</div>

			<div className="relative group">
				<img
					src={photo.urls.full || photo.urls.medium}
					alt={photo.title || ''}
					className="w-full h-auto"
					style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
				/>

				{photo.prev_slug ? (
					<Link
						href={`/photos/${photo.prev_slug}`}
						className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-4xl p-2 opacity-0 group-hover:opacity-100 transition-opacity"
						aria-label="Previous photo"
					>
						&lsaquo;
					</Link>
				) : null}
				{photo.next_slug ? (
					<Link
						href={`/photos/${photo.next_slug}`}
						className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-4xl p-2 opacity-0 group-hover:opacity-100 transition-opacity"
						aria-label="Next photo"
					>
						&rsaquo;
					</Link>
				) : null}
			</div>

			<div className="mt-6 space-y-2">
				{photo.title ? <h1 className="text-2xl font-medium">{photo.title}</h1> : null}
				{photo.description ? <p className="text-text-muted">{photo.description}</p> : null}
				{metaItems.length > 0 ? (
					<p className="text-sm text-text-muted">{metaItems.join(' · ')}</p>
				) : null}
			</div>

			<div className="flex items-center justify-between mt-8 text-sm">
				{photo.prev_slug ? (
					<Link
						href={`/photos/${photo.prev_slug}`}
						className="text-text-muted hover:text-text transition-colors"
					>
						&larr; Previous
					</Link>
				) : (
					<span />
				)}
				{photo.next_slug ? (
					<Link
						href={`/photos/${photo.next_slug}`}
						className="text-text-muted hover:text-text transition-colors"
					>
						Next &rarr;
					</Link>
				) : null}
			</div>
		</div>
	);
}
