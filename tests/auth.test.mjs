import assert from 'node:assert/strict';
import test from 'node:test';
import { api, getAccessToken, setAccessToken } from '../src/lib/api.ts';

test('concurrent admin 401s share one refresh and retry with the rotated token', async (t) => {
	setAccessToken('expired');
	t.after(() => setAccessToken(null));
	let refreshes = 0;
	let retries = 0;
	t.mock.method(globalThis, 'fetch', async (url, init) => {
		if (url === '/api/auth/refresh') {
			refreshes++;
			assert.equal(init.credentials, 'include');
			return Response.json({ access_token: 'fresh' });
		}
		if (init.headers.Authorization === 'Bearer expired') {
			return Response.json({ error: 'expired' }, { status: 401 });
		}
		assert.equal(init.headers.Authorization, 'Bearer fresh');
		retries++;
		return Response.json({});
	});
	await Promise.all([api.getAdminStats(), api.getAdminStats(), api.getAdminStats()]);
	assert.equal(refreshes, 1);
	assert.equal(retries, 3);
});

test('a rejected login is not retried via an old session', async (t) => {
	setAccessToken('old');
	t.after(() => setAccessToken(null));
	const fetch = t.mock.method(globalThis, 'fetch', async () =>
		Response.json({ error: 'invalid credentials' }, { status: 401 })
	);
	await assert.rejects(api.login('test@example.com', 'wrong'), /invalid credentials/);
	assert.equal(fetch.mock.callCount(), 1);
});

test('failed refresh clears stale access and releases the shared request', async (t) => {
	setAccessToken('expired');
	t.after(() => setAccessToken(null));
	const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }));
	assert.equal(await api.refresh(), false);
	assert.equal(getAccessToken(), null);
	assert.equal(await api.refresh(), false);
	assert.equal(fetch.mock.callCount(), 2);
});

test('session restoration shares one request across repeated layout mounts', async (t) => {
	setAccessToken(null);
	t.after(() => setAccessToken(null));
	const fetch = t.mock.method(globalThis, 'fetch', async (url, init) => {
		assert.equal(url, '/api/auth/refresh');
		assert.equal(init.credentials, 'include');
		return Response.json({ access_token: 'restored' });
	});
	assert.deepEqual(await Promise.all([api.refresh(), api.refresh()]), [true, true]);
	assert.equal(fetch.mock.callCount(), 1);
	assert.equal(getAccessToken(), 'restored');
});
