import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { addUser, pluginImage, request, restart, startServer } from './server.mjs';

let server, anna, ben;
const as = (session, method, path = '', body) => request(server, session, method, `/RecentSearches${path}`, body);
const add = (session, Term) => as(session, 'POST', '', { Term });
const list = async session => (await as(session, 'GET')).body.Terms;

before(async () => {
    server = await startServer();
    anna = await addUser(server, 'anna');
    ben = await addUser(server, 'ben');
});
after(() => server?.stop());

test('the dashboard shows the cover', async () => {
    assert.equal(await pluginImage(server), 'image/png');
});

test('index page gets the script, other files do not', async () => {
    for (const path of ['/web/', '/web/index.html']) {
        const response = await fetch(server.url + path, { headers: { 'If-Modified-Since': new Date().toUTCString() } });
        assert.equal(response.status, 200);
        const src = /<script defer src="\.\.(\/RecentSearches\/client\.js\?v=\w+)"><\/script><\/body>/.exec(await response.text())[1];
        const script = await fetch(server.url + src);
        assert.match(script.headers.get('content-type'), /javascript/);
        assert.match(script.headers.get('cache-control'), /immutable/);
    }
    assert.doesNotMatch(await (await fetch(`${server.url}/web/config.json`)).text(), /RecentSearches/);
});

test('everything but the script needs a login', async () => {
    for (const [method, path, body] of [['GET'], ['POST', '', { Term: 'x' }], ['POST', '/Enabled', { IsEnabled: false }], ['DELETE'], ['DELETE', '/Term?term=x']]) {
        assert.equal((await as(null, method, path, body)).status, 401, `${method} ${path}`);
    }
});

test('newest first, no duplicates, at most 10', async () => {
    assert.deepEqual(await list(anna), []);
    for (const term of ['matrix', '  Dune ', 'MATRIX']) assert.equal((await add(anna, term)).status, 204);
    assert.deepEqual(await list(anna), ['MATRIX', 'Dune']);
    for (let i = 1; i <= 10; i++) await add(anna, `film ${i}`);
    assert.deepEqual(await list(anna), Array.from({ length: 10 }, (_, i) => `film ${10 - i}`));
});

test('invalid terms are refused', async () => {
    for (const term of ['', '   ', null, 'x'.repeat(201)]) assert.equal((await add(anna, term)).status, 400);
});

test('users only see and change their own searches', async () => {
    await add(ben, 'secret');
    assert.ok(!(await list(anna)).includes('secret'));
    assert.deepEqual(await list(server.admin), []);
    await as(anna, 'DELETE', '/Term?term=secret');
    await as(anna, 'DELETE');
    assert.deepEqual(await list(anna), []);
    assert.deepEqual(await list(ben), ['secret']);
});

test('removing one search, with special characters', async () => {
    const term = 'Tom & Jerry / 50% + #1 "é"?';
    await add(anna, 'other');
    await add(anna, term);
    assert.equal((await as(anna, 'DELETE', `/Term?term=${encodeURIComponent(term)}`)).status, 204);
    assert.deepEqual(await list(anna), ['other']);
    // A missing term must not clear the list.
    assert.equal((await as(anna, 'DELETE', '/Term')).status, 400);
    assert.deepEqual(await list(anna), ['other']);
});

test('switching the history off deletes it and saves nothing more', async () => {
    const carl = await addUser(server, 'carl');
    const isEnabled = async () => (await as(carl, 'GET')).body.IsEnabled;
    assert.equal(await isEnabled(), true);
    await add(carl, 'hidden');
    assert.equal((await as(carl, 'POST', '/Enabled', {})).status, 400);
    assert.equal((await as(carl, 'POST', '/Enabled', { IsEnabled: false })).status, 204);
    assert.doesNotMatch(server.readStore(), /hidden/);
    await add(carl, 'hidden');
    await as(carl, 'DELETE', '/Term?term=hidden');
    await as(carl, 'DELETE');
    await restart(server);
    assert.equal(await isEnabled(), false);
    assert.deepEqual(await list(carl), []);
    assert.equal((await as(ben, 'GET')).body.IsEnabled, true);
    assert.deepEqual(await list(ben), ['secret']);

    await as(carl, 'POST', '/Enabled', { IsEnabled: true });
    await add(carl, 'visible');
    await as(carl, 'POST', '/Enabled', { IsEnabled: true });
    assert.deepEqual(await list(carl), ['visible']);

    await as(carl, 'POST', '/Enabled', { IsEnabled: false });
    await request(server, server.admin, 'DELETE', `/Users/${carl.id}`);
    assert.ok(!server.readStore().replaceAll('-', '').includes(carl.id));
});

test('searches survive a restart and go away with the user', async () => {
    await restart(server);
    assert.deepEqual(await list(ben), ['secret']);
    assert.equal((await request(server, server.admin, 'DELETE', `/Users/${ben.id}`)).status, 204);
    assert.doesNotMatch(server.readStore(), /secret/);
});
