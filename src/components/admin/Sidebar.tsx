'use client';
import { api } from '@/lib/api';
import { toasts } from '@/lib/stores/toast';

import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

export default function Sidebar({ open = false, onClose }: { open?: boolean; onClose?: () => void }) {
	const router = useRouter();
	const pathname = usePathname();

	const links = [
		{ href: '/admin', label: 'Dashboard', icon: '~' },
		{ href: '/admin/rolls', label: 'Rolls', icon: '#' },
		{ href: '/admin/collections', label: 'Collections', icon: '@' },
		{ href: '/admin/settings', label: 'Settings', icon: '*' },
		{ href: '/admin/account', label: 'Account', icon: '>' }
	];

	async function handleLogout() {
		try {
			await api.logout();
		} catch {
			toasts.error('Logout failed. Please try again.');
			return;
		}
		router.push('/admin/login');
	}

	function handleNavClick() {
		onClose?.();
	}

	return (
		<>
			{open ? <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} /> : null}
			<aside
				className={` bg-surface border-r border-border h-full flex flex-col z-50 fixed top-0 left-0 w-56 transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:transition-none `}
			>
				<div className="p-4 border-b border-border flex items-center justify-between">
					<Link
						href="/admin"
						className="text-sm font-semibold tracking-wider uppercase"
						onClick={handleNavClick}
					>
						Admin
					</Link>
					<button onClick={onClose} className="lg:hidden text-text-muted hover:text-text text-lg">
						&times;
					</button>
				</div>

				<nav className="flex-1 p-2 space-y-1 overflow-y-auto">
					{links.map((link, idx) => {
						return (
							<Link
								key={idx}
								href={link.href}
								onClick={handleNavClick}
								className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${(link.href === '/admin' ? pathname === '/admin' : pathname.startsWith(link.href)) ? 'bg-surface-hover text-text' : 'text-text-muted hover:text-text hover:bg-surface-hover'}`}
							>
								<span className="font-mono text-xs w-4 text-center">{link.icon}</span>
								{link.label}
							</Link>
						);
					})}
				</nav>

				<div className="p-4 border-t border-border">
					<button
						onClick={handleLogout}
						className="w-full text-left text-sm text-text-muted hover:text-text transition-colors"
					>
						Log out
					</button>
				</div>

				<div className="p-4 border-t border-border">
					<a
						href="/"
						target="_blank"
						className="text-xs text-text-muted hover:text-text transition-colors"
					>
						View gallery &rarr;
					</a>
				</div>
			</aside>{' '}
		</>
	);
}
