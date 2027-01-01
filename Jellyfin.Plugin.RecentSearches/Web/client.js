/*
 * Recent Searches, web client part.
 * Written without optional chaining and similar syntax because TV browsers are old.
 */
(function () {
    'use strict';

    if (window.RecentSearches) return;
    window.RecentSearches = true;

    const MAX_SEARCHES = 10;
    // Jellyfin searches while typing. A term counts as a search only after it was left alone for this long.
    const SETTLE_MS = 1500;

    const TEXTS = {
        en: { title: 'Recent searches', clear: 'Clear', clearConfirm: 'Clear all?', off: 'Turn off', offConfirm: 'Clear all and turn off?', isOff: 'Recent searches are off.', on: 'Turn on', remove: 'Remove {0}' },
        de: { title: 'Zuletzt gesucht', clear: 'Löschen', clearConfirm: 'Alle löschen?', off: 'Ausschalten', offConfirm: 'Alle löschen und ausschalten?', isOff: 'Der Suchverlauf ist aus.', on: 'Einschalten', remove: '{0} entfernen' }
    };

    // Colors come from the text color, so the list fits every theme.
    const STYLES = `
        .recentSearches { max-width: 60em; margin: 0 auto; text-align: center; }
        .recentSearches[hidden] { display: none; }
        .recentSearches-header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: center; gap: 0 .5em; }
        .recentSearches-off { opacity: .7; }
        .recentSearches-list { display: flex; flex-wrap: wrap; justify-content: center; gap: .6em; margin: 0; padding-top: .25em; padding-bottom: .5em; list-style: none; }
        .recentSearches-item { position: relative; display: flex; max-width: 100%; border-radius: 2em; overflow: hidden; }
        .recentSearches-item::before { content: ""; position: absolute; inset: 0; background: currentColor; opacity: .12; pointer-events: none; }
        .recentSearches button { font: inherit; color: inherit; background: none; border: 0; margin: 0; cursor: pointer; }
        .recentSearches-item button { position: relative; min-height: 2.6em; }
        .recentSearches-term { padding: 0 .3em 0 1.1em; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .recentSearches-remove { flex: none; width: 2.6em; padding: 0; }
        .recentSearches-remove .material-icons { font-size: 1.2em; vertical-align: middle; opacity: .7; }
        .recentSearches-action { padding: .4em .6em; border-radius: .3em; opacity: .7; }
        .recentSearches-action:hover, .recentSearches-action:focus, .recentSearches-remove:hover .material-icons { opacity: 1; }
        .recentSearches-term:hover { text-decoration: underline; }
        .recentSearches button:focus { outline: none; }
        .recentSearches button:focus-visible, .layout-tv .recentSearches button:focus { outline: 2px solid currentColor; outline-offset: -2px; border-radius: 2em; }
    `;

    let searches = [];
    let enabled = true;
    let owner = '';
    let queue = Promise.resolve();

    // The search page that is currently open.
    let input = null;
    let section = null;
    let value = '';
    let settled = '';
    let timer = 0;

    function t(key) {
        const lang = (document.documentElement.lang || navigator.language || 'en').slice(0, 2).toLowerCase();
        return (TEXTS[lang] || TEXTS.en)[key];
    }

    function el(tag, className, text) {
        const element = document.createElement(tag);
        element.className = className;
        if (text) element.textContent = text;
        return element;
    }

    // --------------------------------------------------------------- server

    function currentUser() {
        const client = window.ApiClient;
        if (!client || !client.getCurrentUserId() || !client.accessToken()) return '';
        return client.serverAddress() + '|' + client.getCurrentUserId();
    }

    /** One request after the other, so that the list never misses a search that is still being saved. */
    function send(method, path, params, body) {
        const user = owner;
        const result = queue.then(function () {
            if (!user || user !== currentUser()) return null;
            const client = window.ApiClient;
            const request = { type: method, url: client.getUrl(path, params) };
            if (method === 'GET') request.dataType = 'json';
            if (body) {
                request.data = JSON.stringify(body);
                request.contentType = 'application/json';
            }
            return client.ajax(request);
        });
        queue = result.catch(function () { /* The search itself must keep working. */ });
        return queue;
    }

    function load() {
        const user = currentUser();
        if (user !== owner) {
            searches = [];
            enabled = true;
        }
        owner = user;
        send('GET', 'RecentSearches').then(function (result) {
            if (user !== owner || !result || !Array.isArray(result.Terms)) return;
            searches = result.Terms;
            enabled = result.IsEnabled;
            render();
        });
    }

    function without(term) {
        return searches.filter(function (other) { return other.toLowerCase() !== term.toLowerCase(); });
    }

    function remember(text) {
        const term = text.trim();
        if (!enabled || !term || term.length > 200 || term === searches[0]) return;
        searches = [ term ].concat(without(term)).slice(0, MAX_SEARCHES);
        render();
        send('POST', 'RecentSearches', null, { Term: term });
    }

    // ----------------------------------------------------------------- list

    function focusInput() {
        // On phones this would open the keyboard on top of the page.
        if (!document.documentElement.classList.contains('layout-mobile')) input.focus();
    }

    function search(term) {
        // React only notices the new value through the native setter and an input event.
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, term);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        remember(term);
        focusInput();
    }

    function remove(term, index) {
        searches = without(term);
        render();
        send('DELETE', 'RecentSearches/Term', { term: term });
        const buttons = section.querySelectorAll('.recentSearches-remove');
        if (buttons.length) buttons[Math.min(index, buttons.length - 1)].focus();
        else focusInput();
    }

    function createItem(term, index) {
        const item = el('li', 'recentSearches-item');
        const button = el('button', 'recentSearches-term', term);
        button.type = 'button';
        button.title = term;
        button.addEventListener('click', function () { search(term); });

        const removeButton = el('button', 'recentSearches-remove');
        removeButton.type = 'button';
        removeButton.title = t('remove').replace('{0}', function () { return term; });
        removeButton.setAttribute('aria-label', removeButton.title);
        const icon = el('span', 'material-icons close');
        icon.setAttribute('aria-hidden', 'true');
        removeButton.append(icon);
        removeButton.addEventListener('click', function () { remove(term, index); });

        item.append(button, removeButton);
        return item;
    }

    function createButton(text, action) {
        const button = el('button', 'recentSearches-action', text);
        button.type = 'button';
        button.addEventListener('click', action);
        return button;
    }

    /** A button that acts on the second click. */
    function createConfirmButton(text, question, action) {
        let armed = false;
        const button = createButton(text, function () {
            if (armed) {
                action();
                return;
            }
            armed = true;
            button.textContent = question;
        });
        button.addEventListener('blur', function () {
            armed = false;
            button.textContent = text;
        });
        return button;
    }

    function clear() {
        searches = [];
        render();
        send('DELETE', 'RecentSearches');
        focusInput();
    }

    function setEnabled(value) {
        enabled = value;
        searches = [];
        render();
        // Shows the real state again if the server could not be reached.
        send('POST', 'RecentSearches/Enabled', null, { IsEnabled: value }).then(load);
        if (value) focusInput();
        else section.querySelector('button').focus();
    }

    function render() {
        if (!section) return;
        const header = el('div', 'recentSearches-header padded-left padded-right');
        section.textContent = '';
        section.append(header);
        if (!enabled) {
            header.append(el('span', 'recentSearches-off', t('isOff')), createButton(t('on'), function () { setEnabled(true); }));
            updateVisibility();
            return;
        }

        header.append(
            el('h2', 'sectionTitle', t('title')),
            createConfirmButton(t('clear'), t('clearConfirm'), clear),
            createConfirmButton(t('off'), t('offConfirm'), function () { setEnabled(false); })
        );
        const list = el('ul', 'recentSearches-list padded-left padded-right');
        searches.forEach(function (term, index) { list.append(createItem(term, index)); });
        section.append(list);
        updateVisibility();
    }

    function updateVisibility() {
        // Changes together with Jellyfin's own suggestions, which follow the input with a short delay.
        const page = section.parentNode;
        const hasResults = page.querySelector('.searchResults, .noItemsMessage');
        const isIdle = !input.value || page.querySelector('.searchSuggestions');
        const hidden = (enabled && !searches.length) || !!hasResults || !isIdle;
        if (section.hidden !== hidden) section.hidden = hidden;
    }

    // ---------------------------------------------------------- search page

    function onValue() {
        const previous = value;
        value = input.value;
        if (value === previous) return;

        clearTimeout(timer);
        // The field was emptied or its text replaced: the previous search is over.
        if (!value || (previous && value[0] !== previous[0]) || (value.length === 1 && previous.length > 2)) {
            remember(settled);
            settled = '';
        }
        if (value.trim().length < 2) return;
        timer = setTimeout(function () {
            // Pausing while deleting a term does not make the rest of it a search.
            if (settled.indexOf(value) !== 0) settled = value;
        }, SETTLE_MS);
    }

    function open(field) {
        input = field;
        value = '';
        settled = '';
        section = el('div', 'recentSearches verticalSection');
        const fields = input.closest('.searchFields');
        fields.parentNode.insertBefore(section, fields.nextSibling);
        onValue();
        load();
        render();
    }

    function close() {
        clearTimeout(timer);
        const term = value.trim().length > 1 ? value : settled;
        input = null;
        section = null;
        remember(term);
    }

    function onPageChange() {
        if (input && !input.isConnected) close();
        if (!input) {
            const field = document.querySelector('#searchPage .searchFields input');
            if (!field || !currentUser()) return;
            open(field);
        }
        onValue();
        updateVisibility();
    }

    const style = el('style', '');
    style.textContent = STYLES;
    document.head.append(style);

    document.addEventListener('input', function (e) {
        if (input && e.target === input) onPageChange();
    });
    document.addEventListener('keydown', function (e) {
        if (input && e.target === input && e.key === 'Enter' && !e.isComposing) remember(input.value);
    }, true);
    document.addEventListener('click', function (e) {
        if (input && e.target.closest && e.target.closest('#searchPage .searchResults')) remember(input.value);
    }, true);

    new MutationObserver(onPageChange).observe(document.querySelector('#reactRoot') || document.body, { childList: true, subtree: true });
    onPageChange();
})();
