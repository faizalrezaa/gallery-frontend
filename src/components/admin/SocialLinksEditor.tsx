'use client';
import type { SocialLink } from '@/lib/types';

export default function SocialLinksEditor({
	links,
	onChange
}: {
	links: SocialLink[];
	onChange: (links: SocialLink[]) => void;
}) {
	function addLink() {
		onChange([...links, { platform: '', url: '' }]);
	}
	function removeLink(index: number) {
		onChange(links.filter((_, i) => i !== index));
	}
	function updateLink(index: number, field: keyof SocialLink, value: string) {
		onChange(links.map((link, i) => (i === index ? { ...link, [field]: value } : link)));
	}

	return (
		<div className="space-y-2">
			{links.map((link, i) => {
				return (
					<div key={i} className="flex gap-2">
						<input
							value={link.platform}
							onChange={(e) => updateLink(i, 'platform', e.target.value)}
							placeholder="Platform (e.g. instagram)"
							className="flex-1 px-3 py-2 bg-bg border border-border rounded-md text-sm focus:outline-none focus:border-accent"
						/>
						<input
							value={link.url}
							onChange={(e) => updateLink(i, 'url', e.target.value)}
							placeholder="https://..."
							className="flex-[2] px-3 py-2 bg-bg border border-border rounded-md text-sm focus:outline-none focus:border-accent"
						/>
						<button
							onClick={() => removeLink(i)}
							className="text-error/60 hover:text-error text-sm px-2"
						>
							Remove
						</button>
					</div>
				);
			})}

			<button onClick={addLink} className="text-sm text-text-muted hover:text-text">
				+ Add social link
			</button>
		</div>
	);
}
