import Toast from '@/components/admin/Toast';

export const metadata = { title: 'Admin' };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
	return (
		<>
			<Toast />
			{children}
		</>
	);
}
