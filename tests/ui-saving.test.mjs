import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventually, field, goTo, open, page, section, stored, terms } from './browser.mjs';

test('typing alone saves nothing, Enter does', async () => {
    const session = await open();
    await field().pressSequentially('matrix', { delay: 60 });
    await page.getByText('Found Movie').first().waitFor();
    assert.deepEqual(await stored(session), []);
    await field().press('Enter');
    await eventually(() => stored(session), ['matrix']);
});

test('opening a result saves the search', async () => {
    const session = await open();
    await field().fill('matr');
    await page.locator('.searchResults a', { hasText: 'Found Movie' }).first().click();
    await eventually(() => stored(session), ['matr']);
});

test('leaving the page saves the search', async () => {
    const session = await open();
    await field().fill('nothing');
    await page.locator('.noItemsMessage').waitFor();
    await goTo('home');
    await eventually(() => stored(session), ['nothing']);
    await goTo('search');
    await section().waitFor();
    assert.deepEqual(await terms(), ['nothing']);
});

test('deleting the text saves the whole term, not a part of it', async () => {
    const session = await open();
    await field().fill('matrix');
    await page.waitForTimeout(1700);
    for (let i = 0; i < 3; i++) await field().press('Backspace');
    await page.waitForTimeout(1700);
    for (let i = 0; i < 3; i++) await field().press('Backspace');
    await eventually(() => stored(session), ['matrix']);
    await section().waitFor();
});

test('typing over the text saves the previous search', async () => {
    const session = await open();
    await field().fill('matrix');
    await page.waitForTimeout(1700);
    await field().selectText();
    await field().pressSequentially('dune', { delay: 60 });
    await eventually(() => stored(session), ['matrix']);
});
