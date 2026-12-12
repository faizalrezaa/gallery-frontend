import assert from 'node:assert/strict';
import test from 'node:test';
import { setAccessToken } from '../src/lib/api.ts';
import { getFeatured, getPhoto, getRolls, getSettings } from '../src/lib/server-api.ts';

test('server rendering uses the runtime backend without browser credentials or cached photos', async (t) => {
	const original = process.env.API_URL;
	process.env.API_URL = 'http://127.0.0.1:18242';
	setAccessToken('synthetic-browser-session');
	t.after(() => {
		setAccessToken(null);
		if (original === undefined) delete process.env.API_URL;
		else process.env.API_URL = original;
	});

	let published = true;
	const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
		assert.equal(url.href, 'http://127.0.0.1:18242/api/photos/one%2Ftwo');
		assert.equal(options.cache, 'no-store');
		assert.equal(options.credentials, 'omit');
		assert.equal(options.redirect, 'error');
		const headers = new Headers(options.headers);
		assert.equal(headers.has('cookie'), false);
		assert.equal(headers.has('authorization'), false);
		return published ? Response.json({ title: 'First' }) : new Response(null, { status: 404 });
	});
	assert.equal((await getPhoto('one/two')).title, 'First');
	published = false;
	await assert.rejects(getPhoto('one/two'), { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
	assert.equal(fetch.mock.callCount(), 2);
});

test('public lists and settings keep their fallback behavior during a backend outage', async (t) => {
	t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
	assert.deepEqual(await getRolls(), []);
	assert.deepEqual(await getFeatured(), { data: [], next_cursor: null });
	assert.equal((await getSettings()).site_title, 'Gallery');
	await assert.rejects(getPhoto('example'), /503/);
});
