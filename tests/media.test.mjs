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

const uploads = '/api/admin/rolls/roll-id/uploads';
const ticket = {
	upload_id: '12345678-1234-1234-1234-123456789abc',
	upload_url: 'https://objects.example.org/uploads/private/original?signature=example',
	method: 'PUT',
	headers: { 'Content-Type': 'image/png' }
};
const complete = uploads + '/' + ticket.upload_id + '/complete';
const fixture = () => new File(['abc'], 'scan.png', { type: 'image/png' });

test('direct uploads isolate storage credentials and retry completion without a second PUT', async (t) => {
	setAccessToken('initial');
	t.after(() => setAccessToken(null));
	const file = fixture();
	const result = { uploaded: [{ id: 'ok' }], failed: [] };
	const calls = [];
	let attempts = 0;
	t.mock.method(globalThis, 'fetch', async (url, options) => {
		calls.push(url);
		if (url === ticket.upload_url) {
			assert.equal(options.body, file);
			assert.equal(options.method, 'PUT');
			assert.equal(options.redirect, 'error');
			assert.equal(options.credentials, 'omit');
			assert.equal(options.referrerPolicy, 'no-referrer');
			assert.deepEqual(options.headers, ticket.headers);
			return new Response(null, { status: 200 });
		}
		if (url === '/api/auth/refresh') return Response.json({ access_token: 'fresh' });
		assert.equal(options.credentials, 'include');
		assert.equal(options.method, 'POST');
		if (url === uploads) {
			assert.equal(options.headers.Authorization, 'Bearer initial');
			assert.deepEqual(JSON.parse(options.body), { filename: 'scan.png', size: 3, content_type: 'image/png' });
			return Response.json(ticket);
		}
		assert.equal(url, complete);
		assert.deepEqual(JSON.parse(options.body), {
			sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
		});
		if (++attempts === 1) return new Response(null, { status: 401 });
		assert.equal(options.headers.Authorization, 'Bearer fresh');
		if (attempts === 2) throw new TypeError('lost response');
		return Response.json(result);
	});
	await assert.rejects(api.uploadRollPhotos('roll-id', [file], 'direct'), /lost response/);
	assert.deepEqual(await api.uploadRollPhotos('roll-id', [file], 'direct'), result);
	assert.deepEqual(calls, [uploads, ticket.upload_url, complete, '/api/auth/refresh', complete, complete]);
});

test('direct uploads reject unsafe destinations and never finalize a failed transfer', async (t) => {
	let destination = 'data:text/plain,invalid';
	let transfers = 0;
	t.mock.method(globalThis, 'fetch', async (url) => {
		if (url === uploads) return Response.json({ ...ticket, upload_url: destination });
		assert.equal(url, ticket.upload_url);
		transfers++;
		return new Response('sensitive storage error', { status: 403 });
	});
	const send = () => api.uploadRollPhotos('roll-id', [fixture()], 'direct');
	await assert.rejects(send(), /Invalid upload destination/);
	destination = ticket.upload_url;
	await assert.rejects(send(), /File transfer failed/);
	assert.equal(transfers, 1);
});

test('expired completions release the ID and preserve per-file failures on retry', async (t) => {
	const file = fixture();
	const result = { uploaded: [], failed: [{ filename: file.name, error: 'invalid image' }] };
	let transfers = 0;
	t.mock.method(globalThis, 'fetch', async (url) => {
		if (url === uploads) return Response.json(ticket);
		if (url === ticket.upload_url) {
			transfers++;
			return new Response(null);
		}
		assert.equal(url, complete);
		if (transfers === 1) return Response.json({ error: 'expired' }, { status: 410 });
		return Response.json(result);
	});
	await assert.rejects(api.uploadRollPhotos('roll-id', [file], 'direct'), /expired/);
	assert.deepEqual(await api.uploadRollPhotos('roll-id', [file], 'direct'), result);
	assert.equal(transfers, 2);
});
