import { getSettings } from '@/lib/server-api';
import Link from 'next/link';

export default async function Page({ children }: { children: React.ReactNode }) {
	const settings = await getSettings();

	return (
		<div className="min-h-screen flex flex-col">
			<nav className="fixed top-0 left-0 right-0 z-50 bg-bg/80 backdrop-blur-md border-b border-border">
				<div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
					<Link
						href="/"
						className="text-sm font-semibold tracking-widest uppercase text-text hover:text-white transition-colors"
					>
						{settings.photographer_name || settings.site_title}
					</Link>
					<div className="flex items-center gap-6 text-sm text-text-muted">
						<Link href="/rolls" className="hover:text-text transition-colors">
							Rolls
						</Link>
						<Link href="/rolls/browse" className="hover:text-text transition-colors">
							Browse
						</Link>
						<Link href="/collections" className="hover:text-text transition-colors">
							Collections
						</Link>
						<Link href="/about" className="hover:text-text transition-colors">
							About
						</Link>
					</div>
				</div>
			</nav>

			<main className="flex-1 pt-14">{children}</main>

			<footer className="border-t border-border py-8 text-center text-sm text-text-muted">
				<p>
					&copy; {new Date().getFullYear()} {settings.photographer_name || settings.site_title}
				</p>
			</footer>
		</div>
	);
}
