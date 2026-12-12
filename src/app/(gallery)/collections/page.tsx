import { getSettings, getCollections } from '@/lib/server-api';
import Link from 'next/link';

export async function generateMetadata() {
	return { title: 'Collections | ' + (await getSettings()).site_title };
}

export default async function Page() {
	const collections = await getCollections();

	return (
		<div className="max-w-7xl mx-auto px-4 py-8">
			<h1 className="text-3xl font-medium mb-8">Collections</h1>

			{collections.length > 0 ? (
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
					{collections.map((collection) => {
						return (
							<Link
								key={collection.id}
								href={`/collections/${collection.slug}`}
								className="group block bg-surface rounded-lg overflow-hidden hover:bg-surface-hover transition-colors"
							>
								{collection.cover_url ? (
									<div className="aspect-[3/2] overflow-hidden">
										<img
											src={collection.cover_url}
											alt={collection.title}
											className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
										/>
									</div>
								) : (
									<div className="aspect-[3/2] bg-surface flex items-center justify-center text-text-muted">
										No cover photo
									</div>
								)}
								<div className="p-4">
									<h2 className="font-medium">{collection.title}</h2>
									{collection.photo_count ? (
										<p className="text-sm text-text-muted mt-1">{collection.photo_count} photos</p>
									) : null}
								</div>
							</Link>
						);
					})}
				</div>
			) : (
				<p className="text-center py-16 text-text-muted">No collections yet.</p>
			)}
		</div>
	);
}
