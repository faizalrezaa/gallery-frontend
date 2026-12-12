import { getSettings, getRolls } from '@/lib/server-api';
import Link from 'next/link';

export async function generateMetadata() {
	const image = (await getRolls())[0]?.cover_url;
	return {
		title: 'Rolls | ' + (await getSettings()).site_title,
		openGraph: image ? { images: [image] } : undefined
	};
}

export default async function Page() {
	const rolls = await getRolls();

	return (
		<div className="max-w-7xl mx-auto px-4 py-8">
			<div className="flex items-center justify-between mb-8">
				<h1 className="text-3xl font-medium">Rolls</h1>
				<Link href="/rolls/browse" className="text-sm text-text-muted hover:text-text transition-colors">
					Browse all photos &rarr;
				</Link>
			</div>

			{rolls.length > 0 ? (
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
					{rolls.map((roll) => {
						return (
							<Link
								key={roll.id}
								href={`/rolls/${roll.slug}`}
								className="group block bg-surface rounded-lg overflow-hidden hover:bg-surface-hover transition-colors"
							>
								{roll.cover_url ? (
									<div className="aspect-[3/2] overflow-hidden">
										<img
											src={roll.cover_url}
											alt={roll.title}
											className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
										/>
									</div>
								) : (
									<div className="aspect-[3/2] bg-surface flex items-center justify-center text-text-muted">
										No cover photo
									</div>
								)}
								<div className="p-4">
									<h2 className="font-medium">{roll.title}</h2>
									{roll.camera || roll.film_stock ? (
										<p className="text-sm text-text-muted mt-1">
											{[roll.camera, roll.film_stock].filter(Boolean).join(' · ')}
										</p>
									) : null}
									{roll.photo_count ? (
										<p className="text-xs text-text-muted mt-1">{roll.photo_count} photos</p>
									) : null}
								</div>
							</Link>
						);
					})}
				</div>
			) : (
				<p className="text-center py-16 text-text-muted">No rolls yet.</p>
			)}
		</div>
	);
}
