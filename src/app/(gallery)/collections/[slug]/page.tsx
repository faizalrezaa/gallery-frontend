import { getCollection, getSettings } from '@/lib/server-api';
import Gallery from './Gallery';

type Props = PageProps<'/collections/[slug]'>;
export async function generateMetadata({ params }: Props) {
	const [item, settings] = await Promise.all([getCollection((await params).slug), getSettings()]);
	return { title: (item.title || 'Collection') + ' | ' + settings.site_title };
}
export default async function Page({ params }: Props) {
	const item = await getCollection((await params).slug);
	return <Gallery key={item.id} collection={item} />;
}
