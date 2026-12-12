import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { api, setAccessToken } from '../src/lib/api.ts';
import { privateImage } from '../src/lib/privateImage.ts';

const base = '/api/admin/media/12345678-1234-1234-1234-123456789abc/';

test('private previews refresh expired bearer tokens without putting them in URLs', async (t) => {
	setAccessToken('expired');
	t.after(() => setAccessToken(null));
	t.mock.method(globalThis, 'fetch', async (url, init) => {
		if (url === '/api/auth/refresh') return Response.json({ access_token: 'fresh' });
		assert.equal(url, base + 'thumb');
		assert.equal(init.cache, 'no-store');
		assert.equal(init.redirect, 'error');
		if (init.headers.Authorization === 'Bearer expired') return new Response(null, { status: 401 });
		assert.equal(init.headers.Authorization, 'Bearer fresh');
		return new Response('thumbnail');
	});
	const blob = await api.preview(base + 'thumb', new AbortController().signal);
	assert.equal(await blob.text(), 'thumbnail');
});

test('previews cannot forward credentials to arbitrary URLs', async (t) => {
	const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('unexpected request'));
	for (const url of ['https://example.org' + base + 'thumb', base + 'original', base + '../thumb']) {
		await assert.rejects(api.preview(url, new AbortController().signal), /Invalid admin preview/);
	}
	assert.equal(fetch.mock.callCount(), 0);
});

test('preview changes and unmount release object URLs and abort pending requests', async (t) => {
	const signals = [];
	t.mock.method(api, 'preview', async (path, signal) => {
		signals.push(signal);
		return new Blob([path]);
	});
	const revoke = t.mock.method(URL, 'revokeObjectURL');
	const node = {
		removeAttribute(name) {
			delete this[name];
		}
	};
	const action = privateImage(node, base + 'thumb');
	await setImmediate();
	const first = node.src;
	assert.match(first, /^blob:/);
	action.update(base + 'medium');
	assert.equal(signals[0].aborted, true);
	assert.equal(revoke.mock.calls[0].arguments[0], first);
	action.destroy();
	await setImmediate();
	assert.equal(signals[1].aborted, true);
	assert.equal(node.src, undefined);
});

test('uploads preserve the multipart field, browser boundary and partial failure result', async (t) => {
	setAccessToken('synthetic-token');
	t.after(() => setAccessToken(null));
	const result = { uploaded: [{ id: 'ok' }], failed: [{ filename: 'bad.png', error: 'invalid image' }] };
	t.mock.method(globalThis, 'fetch', async (path, options) => {
		assert.equal(path, '/api/admin/rolls/roll-id/photos');
		assert.equal(options.method, 'POST');
		assert.equal(options.headers.Authorization, 'Bearer synthetic-token');
		assert.equal(new Headers(options.headers).has('content-type'), false);
		assert.deepEqual(
			options.body.getAll('files').map((file) => file.name),
			['ok.png', 'bad.png']
		);
		return Response.json(result, { status: 201 });
	});
	const files = ['ok.png', 'bad.png'].map((name) => new File(['fixture'], name, { type: 'image/png' }));
	assert.deepEqual(await api.uploadRollPhotos('roll-id', files), result);
});
