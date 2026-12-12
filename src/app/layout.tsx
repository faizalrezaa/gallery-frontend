import './globals.css';
import { getSettings } from '@/lib/server-api';
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
	const settings = await getSettings();
	const metadataBase = process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined;
	return {
		metadataBase,
		title: settings.site_title,
		description: settings.site_description,
		icons: { icon: '/favicon.png' }
	};
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" className="bg-bg text-text">
			<body className="min-h-screen bg-bg text-text antialiased">{children}</body>
		</html>
	);
}
