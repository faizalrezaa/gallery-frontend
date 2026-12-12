import Gallery from './Gallery';
import { getFeatured } from '@/lib/server-api';

export async function generateMetadata() {
	const image = (await getFeatured()).data[0]?.urls.medium;
	return image ? { openGraph: { images: [image] } } : {};
}
export default async function Home() {
	return <Gallery photosResponse={await getFeatured()} />;
}
