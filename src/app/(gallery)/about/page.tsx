import { getSettings } from '@/lib/server-api';

export async function generateMetadata() {
	return { title: 'About | ' + (await getSettings()).site_title };
}

export default async function Page() {
	const settings = await getSettings();

	return (
		<div className="max-w-2xl mx-auto px-4 py-16">
			<h1 className="text-3xl font-medium mb-6">{settings.photographer_name || 'About'}</h1>

			{settings.about_text ? (
				<div className="prose prose-invert max-w-none text-text-muted leading-relaxed whitespace-pre-line">
					{settings.about_text}
				</div>
			) : null}

			{settings.social_links?.length > 0 ? (
				<div className="mt-10 flex flex-wrap gap-4">
					{settings.social_links.map((link, idx) => {
						return (
							<a
								key={idx}
								href={link.url}
								target="_blank"
								rel="noopener noreferrer"
								className="px-4 py-2 bg-surface rounded-lg text-sm text-text-muted hover:text-text hover:bg-surface-hover transition-colors capitalize"
							>
								{link.platform}
							</a>
						);
					})}
				</div>
			) : null}

			{!settings.about_text && (!settings.social_links || settings.social_links.length === 0) ? (
				<p className="text-text-muted">Nothing here yet.</p>
			) : null}
		</div>
	);
}
