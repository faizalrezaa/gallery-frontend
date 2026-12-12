import Link from 'next/link';

export default function NotFound() {
	return (
		<div className="max-w-7xl mx-auto px-4 py-32 text-center">
			<h1 className="text-6xl font-medium mb-4">404</h1>
			<p className="text-text-muted mb-8">Page not found</p>
			<Link href="/" className="text-sm text-text-muted hover:text-text transition-colors">
				← Back to gallery
			</Link>
		</div>
	);
}
