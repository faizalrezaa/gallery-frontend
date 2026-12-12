import { getRoll, getSettings } from '@/lib/server-api';
import Gallery from './Gallery';

type Props = PageProps<'/rolls/[slug]'>;
export async function generateMetadata({ params }: Props) {
	const [item, settings] = await Promise.all([getRoll((await params).slug), getSettings()]);
	return { title: (item.title || 'Roll') + ' | ' + settings.site_title };
}
export default async function Page({ params }: Props) {
	const item = await getRoll((await params).slug);
	return <Gallery key={item.id} roll={item} />;
}
