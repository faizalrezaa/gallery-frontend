'use client';
import Sidebar from '@/components/admin/Sidebar';
import { api, getAccessToken } from '@/lib/api';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
	const [sidebarOpen, setSidebarOpen] = useState(false);

	const router = useRouter();
	const pathname = usePathname();
	const [ready, setReady] = useState(false);
	useEffect(() => {
		let active = true;
		function redirect() {
			setReady(false);
			router.replace('/admin/login');
		}
		async function restore() {
			const valid = getAccessToken() || (await api.refresh());
			if (active) {
				if (valid) setReady(true);
				else redirect();
			}
		}
		void restore();
		window.addEventListener('gallery-session-expired', redirect);
		return () => {
			active = false;
			window.removeEventListener('gallery-session-expired', redirect);
		};
	}, [router, pathname]);
	if (!ready) return null;
	return (
		<div className="flex h-screen overflow-hidden">
			<Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

			<div className="flex-1 flex flex-col min-w-0">
				<div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-border bg-surface flex-shrink-0">
					<button
						onClick={() => setSidebarOpen(true)}
						className="text-text-muted hover:text-text transition-colors"
						aria-label="Open menu"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 20 20"
							fill="currentColor"
							className="w-5 h-5"
						>
							<path
								fillRule="evenodd"
								d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zM2 10a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 10zm0 5.25a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75a.75.75 0 01-.75-.75z"
								clipRule="evenodd"
							/>
						</svg>
					</button>
					<span className="text-sm font-semibold tracking-wider uppercase">Admin</span>
				</div>

				<main className="flex-1 p-4 lg:p-8 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
					{children}
				</main>
			</div>
		</div>
	);
}
