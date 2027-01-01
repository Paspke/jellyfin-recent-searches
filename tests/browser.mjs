// Browser helpers. Importing this file starts a server and a browser for the test file.
import assert from 'node:assert/strict';
import { after, afterEach, before } from 'node:test';
import { chromium } from 'playwright';
import { PASSWORD, addUser, request, startServer } from './server.mjs';

export let server, page;
let browser, context, serverId, count = 0;

before(async () => {
    server = await startServer();
    serverId = (await request(server, null, 'GET', '/System/Info/Public')).body.Id;
    browser = await chromium.launch();
});
after(async () => {
    await browser?.close();
    server?.stop();
});
afterEach(async t => {
    if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/${t.name.replace(/\W+/g, '-')}.png` });
    await context.close();
});

/** Signs in a new user with the given searches and opens the search page. */
export async function open({ searches = [], layout, ...options } = {}) {
    const session = await addUser(server, `user${++count}`);
    for (const Term of [...searches].reverse()) await request(server, session, 'POST', '/RecentSearches', { Term });
    context = await browser.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 800 }, ...options });
    page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => assert.fail(error));
    if (layout) await page.addInitScript(value => localStorage.setItem('layout', value), layout);
    // The test server has no media, so every search finds the same invented movie, except for "nothing".
    await page.route(/\/Items\?.*searchTerm=/i, route => {
        const params = [...new URL(route.request().url()).searchParams];
        const all = name => params.filter(([key]) => key.toLowerCase() === name).map(([, value]) => value).join();
        const found = all('includeitemtypes').includes('Movie') && all('searchterm') !== 'nothing';
        const Items = found ? [{ Id: '0123456789abcdef0123456789abcdef', ServerId: serverId, Name: 'Found Movie', Type: 'Movie', MediaType: 'Video', ImageTags: {}, BackdropImageTags: [], UserData: {} }] : [];
        return route.fulfill({ json: { Items, TotalRecordCount: Items.length, StartIndex: 0 } });
    });
    await page.goto(`${server.url}/web/`);
    await page.locator('#txtManualName').fill(session.name);
    await page.locator('#txtManualPassword').fill(PASSWORD);
    await page.locator('.manualLoginForm button[type=submit]').click();
    await page.waitForURL(/#\/home/);
    await goTo('search');
    await field().waitFor();
    return session;
}

export const goTo = route => page.evaluate(hash => { location.hash = hash; }, `#/${route}`);
export const field = () => page.locator('#searchTextInput');
export const section = () => page.locator('.recentSearches');
export const terms = () => page.locator('.recentSearches-term').allTextContents();
export const stored = async session => (await request(server, session, 'GET', '/RecentSearches')).body.Terms;
export async function eventually(read, expected) {
    let actual;
    for (let i = 0; i < 50; i++) {
        actual = await read();
        try { return assert.deepEqual(actual, expected); } catch { await page.waitForTimeout(100); }
    }
    assert.deepEqual(actual, expected);
}
