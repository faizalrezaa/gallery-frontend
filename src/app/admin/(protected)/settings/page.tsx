'use client';
import { api } from '@/lib/api';
import type { SocialLink } from '@/lib/types';
import { toasts } from '@/lib/stores/toast';
import SocialLinksEditor from '@/components/admin/SocialLinksEditor';
import { useState, useEffect } from 'react';

export default function Page() {
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [saved, setSaved] = useState(false);

	const [siteTitle, setSiteTitle] = useState('');
	const [siteDescription, setSiteDescription] = useState('');
	const [photographerName, setPhotographerName] = useState('');
	const [aboutText, setAboutText] = useState('');
	const [accentColor, setAccentColor] = useState('#f5f5f5');
	const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);

	useEffect(() => {
		loadSettings();
	}, []);

	async function loadSettings() {
		try {
			const settings = await api.getSiteSettings();
			setSiteTitle(settings.site_title || '');
			setSiteDescription(settings.site_description || '');
			setPhotographerName(settings.photographer_name || '');
			setAboutText(settings.about_text || '');
			setAccentColor(settings.accent_color || '#f5f5f5');
			setSocialLinks(settings.social_links || []);
		} catch (e) {
			console.error('Failed to load settings:', e);
			toasts.error('Failed to load settings');
		} finally {
			setLoading(false);
		}
	}

	async function handleSave() {
		setSaving(true);
		setSaved(false);
		try {
			await api.updateSiteSettings({
				site_title: siteTitle,
				site_description: siteDescription,
				photographer_name: photographerName,
				about_text: aboutText,
				accent_color: accentColor,
				social_links: socialLinks.filter((l) => l.platform && l.url)
			});
			setSaved(true);
			setTimeout(() => setSaved(false), 3000);
		} catch (e) {
			console.error('Failed to save settings:', e);
			toasts.error('Failed to save settings');
		} finally {
			setSaving(false);
		}
	}

	return (
		<div className="max-w-2xl">
			<h1 className="text-2xl font-medium mb-6">Site Settings</h1>

			{loading ? (
				<p className="text-text-muted">Loading...</p>
			) : (
				<div className="space-y-6">
					<div className="bg-surface border border-border rounded-lg p-6 space-y-4">
						<h2 className="font-medium">General</h2>
						<div>
							<label htmlFor="site-title" className="block text-sm text-text-muted mb-1">
								Gallery Name
							</label>
							<input
								id="site-title"
								value={siteTitle}
								onChange={(e) => setSiteTitle(e.target.value)}
								className="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent"
							/>
						</div>
						<div>
							<label htmlFor="site-desc" className="block text-sm text-text-muted mb-1">
								Description
							</label>
							<input
								id="site-desc"
								value={siteDescription}
								onChange={(e) => setSiteDescription(e.target.value)}
								className="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent"
							/>
						</div>
						<div>
							<label htmlFor="photographer" className="block text-sm text-text-muted mb-1">
								Photographer Name
							</label>
							<input
								id="photographer"
								value={photographerName}
								onChange={(e) => setPhotographerName(e.target.value)}
								className="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent"
							/>
						</div>
					</div>

					<div className="bg-surface border border-border rounded-lg p-6 space-y-4">
						<h2 className="font-medium">About</h2>
						<textarea
							value={aboutText}
							onChange={(e) => setAboutText(e.target.value)}
							rows={6}
							placeholder="Tell visitors about yourself..."
							className="w-full px-3 py-2 bg-bg border border-border rounded-md focus:outline-none focus:border-accent resize-none"
						/>
					</div>

					<div className="bg-surface border border-border rounded-lg p-6 space-y-4">
						<h2 className="font-medium">Social Links</h2>
						<SocialLinksEditor links={socialLinks} onChange={setSocialLinks} />
					</div>

					<div className="bg-surface border border-border rounded-lg p-6 space-y-4">
						<h2 className="font-medium">Theme</h2>
						<div className="flex items-center gap-3">
							<label htmlFor="accent" className="text-sm text-text-muted">
								Accent Color
							</label>
							<input
								id="accent"
								type="color"
								value={accentColor}
								onChange={(e) => setAccentColor(e.target.value)}
								className="w-10 h-10 rounded cursor-pointer bg-transparent border-none"
							/>
							<span className="text-sm text-text-muted font-mono">{accentColor}</span>
						</div>
					</div>

					<button
						onClick={handleSave}
						disabled={saving}
						className="px-6 py-2 bg-text text-bg rounded-md font-medium hover:bg-text/90 transition-colors disabled:opacity-50"
					>
						{saving ? 'Saving...' : saved ? 'Saved!' : 'Save Settings'}
					</button>
				</div>
			)}
		</div>
	);
}
