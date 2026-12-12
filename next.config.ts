import type { NextConfig } from 'next';

const config: NextConfig = {
	// Keep the native npm start workflow when building outside Docker.
	output: process.env.GALLERY_STANDALONE === '1' ? 'standalone' : undefined,
	devIndicators: false,
	agentRules: false,
	// Media URLs must go directly through the backend visibility checks.
	images: { unoptimized: true },
	experimental: { proxyClientMaxBodySize: 50 * 1024 * 1024, proxyTimeout: 180000 },
	poweredByHeader: false,
	// Production routes /api directly to Go on the same origin.
	async rewrites() {
		if (process.env.NODE_ENV !== 'development') return [];
		const api = (process.env.API_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
		return [{ source: '/api/:path*', destination: api + '/api/:path*' }];
	}
};
export default config;
