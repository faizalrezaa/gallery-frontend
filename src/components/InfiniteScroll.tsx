'use client';
import { useEffect, useRef } from 'react';

export default function InfiniteScroll({
	hasMore = false,
	loading = false,
	onLoadMore
}: {
	hasMore: boolean;
	loading: boolean;
	onLoadMore: () => void;
}) {
	const sentinel = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!sentinel.current || !hasMore || loading) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) onLoadMore();
			},
			{ rootMargin: '200px' }
		);
		observer.observe(sentinel.current);
		return () => observer.disconnect();
	}, [hasMore, loading, onLoadMore]);

	return (
		<div ref={sentinel} className="w-full py-8 flex justify-center">
			{loading ? (
				<div className="w-6 h-6 border-2 border-text-muted border-t-transparent rounded-full animate-spin" />
			) : null}
		</div>
	);
}
