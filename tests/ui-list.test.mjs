import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventually, field, open, page, section, stored, terms } from './browser.mjs';

test('without searches nothing is shown', async () => {
    await open();
    await page.locator('.searchSuggestions').waitFor();
    assert.equal(await section().isVisible(), false);
});

test('a click repeats the search', async () => {
    const session = await open({ searches: ['dune', 'matrix', 'alien'] });
    await section().waitFor();
    assert.deepEqual(await terms(), ['dune', 'matrix', 'alien']);
    // Between the search field and Jellyfin's suggestions.
    await page.locator('.searchFields + .recentSearches + .searchSuggestions').waitFor();
    await page.getByRole('button', { name: 'matrix', exact: true }).click();
    await page.getByText('Found Movie').first().waitFor();
    assert.equal(await field().inputValue(), 'matrix');
    assert.match(page.url(), /query=matrix/);
    assert.equal(await section().isVisible(), false);
    await eventually(() => stored(session), ['matrix', 'dune', 'alien']);
    await field().fill('');
    await section().waitFor();
    assert.deepEqual(await terms(), ['matrix', 'dune', 'alien']);
});

test('single searches can be removed', async () => {
    const session = await open({ searches: ['dune', '<b>$& "x"</b>', 'alien'] });
    await page.getByRole('button', { name: '<b>$& "x"</b> entfernen', exact: true }).click();
    assert.deepEqual(await terms(), ['dune', 'alien']);
    assert.equal(await page.evaluate(() => document.activeElement.title), 'alien entfernen');
    await eventually(() => stored(session), ['dune', 'alien']);
});

test('all searches can be cleared after a confirmation', async () => {
    const session = await open({ searches: ['dune', 'alien'] });
    await page.getByRole('button', { name: 'Löschen', exact: true }).click();
    await field().focus();
    await page.getByRole('button', { name: 'Löschen', exact: true }).click();
    assert.deepEqual(await stored(session), ['dune', 'alien']);
    await page.getByRole('button', { name: 'Alle löschen?' }).click();
    await section().waitFor({ state: 'hidden' });
    await eventually(() => stored(session), []);
});

test('the history can be switched off and on again', async () => {
    const session = await open({ searches: ['dune', 'alien'] });
    await page.getByRole('button', { name: 'Ausschalten', exact: true }).click();
    assert.deepEqual(await stored(session), ['dune', 'alien']);
    await page.getByRole('button', { name: 'Alle löschen und ausschalten?' }).click();
    await page.getByText('Der Suchverlauf ist aus.').waitFor();
    await eventually(() => stored(session), []);

    await field().fill('matrix');
    await page.getByText('Found Movie').first().waitFor();
    assert.equal(await section().isVisible(), false);
    await field().press('Enter');
    await page.reload();
    await field().fill('');
    await page.getByText('Der Suchverlauf ist aus.').waitFor();
    assert.deepEqual(await stored(session), []);

    await page.getByRole('button', { name: 'Einschalten' }).click();
    await section().waitFor({ state: 'hidden' });
    await field().fill('matrix');
    await field().press('Enter');
    await eventually(() => stored(session), ['matrix']);
});

test('a failed switch is not shown as done', async () => {
    await open({ searches: ['dune'] });
    await page.route('**/RecentSearches/Enabled', route => route.fulfill({ status: 500 }));
    await page.getByRole('button', { name: 'Ausschalten', exact: true }).click();
    await page.getByRole('button', { name: 'Alle löschen und ausschalten?' }).click();
    await page.locator('.recentSearches-term').waitFor();
    assert.deepEqual(await terms(), ['dune']);
});

test('fits on a phone', async () => {
    await open({ searches: ['dune', 'x'.repeat(200), 'alien', 'star wars'], viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
    await section().waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    for (const button of await page.locator('.recentSearches button').all()) {
        const box = await button.boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= 360);
    }
    await page.getByRole('button', { name: 'dune', exact: true }).tap();
    await page.getByText('Found Movie').first().waitFor();
});

for (const layout of ['tv', 'desktop']) {
    test(`works in the ${layout} layout`, async () => {
        await open({ searches: ['dune', 'alien'], layout });
        await section().waitFor();
        if (layout === 'tv') {
            await field().focus();
            // Past the two rows of letters and digits.
            const isInList = () => page.evaluate(() => !!document.activeElement.closest('.recentSearches'));
            for (let i = 0; i < 5 && !await isInList(); i++) {
                await page.keyboard.press('ArrowDown');
                await page.waitForTimeout(200);
            }
            assert.ok(await isInList());
            await page.locator('.recentSearches-term').first().focus();
            await page.keyboard.press('Enter');
        } else {
            await page.locator('.recentSearches-term').first().click();
        }
        await page.getByText('Found Movie').first().waitFor();
    });
}
