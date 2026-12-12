'use client';
import { useEffect, useRef } from 'react';
import { privateImage } from '@/lib/privateImage';

type Props = Omit<React.ComponentProps<'img'>, 'src' | 'srcSet'> & { path: string };
export default function PrivateImage({ path, ...props }: Props) {
	const ref = useRef<HTMLImageElement>(null);
	useEffect(() => {
		if (ref.current) return privateImage(ref.current, path).destroy;
	}, [path]);
	return <img {...props} ref={ref} />;
}
