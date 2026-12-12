import Gallery from './Gallery';
import { getRolls, getRoll, getSettings } from '@/lib/server-api';

export async function generateMetadata() {
	return { title: 'Browse All Photos | ' + (await getSettings()).site_title };
}
export default async function Browse() {
	const rolls = await Promise.all(
		(await getRolls()).map((roll) => getRoll(roll.slug).catch(() => ({ ...roll, photos: [] })))
	);
	return <Gallery rolls={rolls} />;
}
