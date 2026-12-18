// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE


// Import appImports.js as a way of testing it
import '../lib/appImports.js';


import {} from 'bare-script/lib/options.js';
import {MockMediaMetadata, MockMediaSession, flushTasks, mockPicovox, mockVoiceWindow} from './voiceMock.js';
import {JSDOM} from 'jsdom/lib/api.js';
import {MarkdownUp} from '../lib/app.js';
import {MockIndexedDB} from './fileStoreMock.js';
import {strict as assert} from 'node:assert';
import test from 'node:test';
import {voiceElementsParagraphs} from '../lib/voice.js';


// The JSDOM URL
const jsdomURL = 'https://github.com/craigahobbs/markdown-up';


// Helper function to create an icon's elements
function iconElements(path, size = 18, fill = false) {
    return {
        'svg': 'svg',
        'attr': {'width': size, 'height': size, 'viewBox': '0 0 24 24', 'aria-hidden': 'true'},
        'elem': {
            'svg': 'path',
            'attr': {
                'fill': fill ? 'currentColor' : 'none',
                'stroke': fill ? 'none' : 'currentColor',
                'stroke-width': 2,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                'd': path
            }
        }
    };
}


// Helper function to create the menu burger elements
function menuBurgerElements({menu = false, update = false} = {}) {
    return {
        'html': 'div',
        'attr': {'class': 'menu-burger'},
        'elem': {
            'html': 'button',
            'attr': {
                'type': 'button',
                'class': `menu-button${update ? ' menu-update' : ''}`,
                'aria-label': 'Menu',
                'aria-expanded': `${menu}`
            },
            'elem': iconElements('M3,5 L21,5 M3,12 L21,12 M3,19 L21,19', 22)
        }
    };
}


// Helper function to create the menu elements
function menuElements({
    closeFile = false, contents = null, darkMode = false, debug = false, files = null, fontSize = 12, fontSizeDown = true,
    fontSizeUp = true, helpURL = 'https://github.com/craigahobbs/markdown-up#readme', lineHeight = 1.3, paste = false, readAloud = true,
    update = false, viewMarkdown = false
} = {}) {
    const itemElements = (label, path, checked = null) => ({
        'html': 'button',
        'attr': {
            'type': 'button',
            'class': 'menu-item',
            'role': checked !== null ? 'menuitemcheckbox' : 'menuitem',
            'aria-checked': checked !== null ? `${checked}` : null
        },
        'elem': [
            iconElements(path),
            {'html': 'span', 'attr': {'class': 'menu-label'}, 'elem': {'text': label}},
            checked !== null ? {'html': 'span', 'attr': {'class': 'menu-switch'}} : null
        ]
    });
    const stepperElements = (label, path, text, down, up) => ({
        'html': 'div',
        'attr': {'class': 'menu-item menu-stepper'},
        'elem': [
            iconElements(path),
            {'html': 'span', 'attr': {'class': 'menu-label'}, 'elem': {'text': label}},
            {
                'html': 'button',
                'attr': {'type': 'button', 'class': 'menu-step', 'aria-label': `${label} down`, 'disabled': down ? null : 'disabled'},
                'elem': {'text': '−'}
            },
            {'html': 'span', 'attr': {'class': 'menu-value'}, 'elem': {'text': text}},
            {
                'html': 'button',
                'attr': {'type': 'button', 'class': 'menu-step', 'aria-label': `${label} up`, 'disabled': up ? null : 'disabled'},
                'elem': {'text': '+'}
            }
        ]
    });
    const separatorElements = {'html': 'div', 'attr': {'class': 'menu-separator', 'role': 'separator'}};
    return [
        {'html': 'div', 'attr': {'class': 'menu-backdrop'}},
        {
            'html': 'div',
            'attr': {'class': 'menu', 'role': 'menu'},
            'elem': [
                !update ? null : [
                    itemElements('Update MarkdownUp', 'M12,3 L12,15 M7,10 L12,15 L17,10 M4,20 L20,20'),
                    separatorElements
                ],
                !readAloud ? null : [
                    itemElements('Read aloud', 'M3,9 L7,9 L12,5 L12,19 L7,15 L3,15 Z M16,9 A4,4,0,0,1,16,15 M18.5,6 A8,8,0,0,1,18.5,18'),
                    contents === null ? null : itemElements(
                        'Contents', 'M3,5 L5,5 M8,5 L21,5 M7,12 L9,12 M12,12 L21,12 M7,19 L9,19 M12,19 L21,19', contents
                    ),
                    separatorElements
                ],
                files === null ? null : [
                    itemElements('Open file…', 'M3,5 L9,5 L11,8 L21,8 L21,19 L3,19 Z'),
                    paste ? itemElements('Paste', 'M9,4 L5,4 L5,21 L19,21 L19,4 L15,4 M9,2 L15,2 L15,6 L9,6 Z') : null,
                    itemElements('Files', 'M8,6 L8,3 L20,3 L20,17 L16,17 M4,7 L16,7 L16,21 L4,21 Z', files),
                    closeFile ? itemElements('Close file', 'M7,7 L17,17 M17,7 L7,17') : null,
                    separatorElements
                ],
                itemElements('Dark mode', 'M16,3 A10,10,0,1,1,3,18 A14,14,0,0,0,17,3 Z', darkMode),
                stepperElements('Font size', 'M4,21 L12,3 L20,21 M7.5,14 L16.5,14', `${fontSize}pt`, fontSizeDown, fontSizeUp),
                stepperElements(
                    'Line height',
                    'M11,5 L21,5 M11,12 L21,12 M11,19 L21,19 M5,4 L5,20 M2.5,6.5 L5,4 L7.5,6.5 M2.5,17.5 L5,20 L7.5,17.5',
                    `${lineHeight}`,
                    true,
                    true
                ),
                separatorElements,
                itemElements('Markdown source', 'M5,2 L19,2 L19,22 L5,22 Z M8,7.5 L16,7.5 M8,12 L16,12 M8,16.5 L16,16.5', viewMarkdown),
                itemElements(
                    'Debug',
                    'M12,5 A4,7,0,1,0,12,19 A4,7,0,1,0,12,5 M9,9 L15,9 M9,9 L4,6 M9,12 L3,12 M9,15 L4,18 ' +
                        'M15,9 L20,6 M15,12 L21,12 M15,15 L20,18',
                    debug
                ),
                {
                    'html': 'a',
                    'attr': {'class': 'menu-item', 'role': 'menuitem', 'href': helpURL},
                    'elem': [
                        iconElements('M12,2 A10,10,0,1,0,12,22 A10,10,0,1,0,12,2 M9,9.5 A3,3,0,1,1,12,12.5 L12,14.5 M12,17.5 L12,18'),
                        {'html': 'span', 'attr': {'class': 'menu-label'}, 'elem': {'text': 'Help'}},
                        iconElements('M9,5 L19,5 L19,15 M19,5 L6,18', 14)
                    ]
                }
            ]
        }
    ];
}


// Helper function to get a menu item's element
function menuItem(window, label) {
    return Array.from(window.document.querySelectorAll('.menu-item')).find(
        (element) => element.querySelector('.menu-label').textContent === label
    );
}


// Helper function to remove an element model's callbacks
function deleteElementCallbacks(elements) {
    if (Array.isArray(elements)) {
        for (const element of elements) {
            deleteElementCallbacks(element);
        }
    } else if (elements !== null && typeof elements === 'object') {
        if ('elements' in elements) {
            deleteElementCallbacks(elements.elements);
        } else {
            if ('callback' in elements) {
                delete elements.callback;
            }
            if ('elem' in elements) {
                deleteElementCallbacks(elements.elem);
            }
        }
    }
    return elements;
}


// Drains the event loop (macrotasks + microtasks) so async click handlers have time to complete
async function flushPromises() {
    for (let ix = 0; ix < 10; ix++) {
        // simple-lint-disable-next-line no-promise-executor-return
        await new Promise(resolve => setTimeout(resolve, 0));
        await Promise.resolve();
    }
}


test('MarkdownUp, constructor', () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window);
    assert.equal(app.window, window);
    assert.equal(app.params, null);
    assert.equal(app.fontSize, 12);
    assert.equal(app.hashURL, 'sameOrigin');
    assert.equal(app.lineHeight, 1.3);
    assert.equal(app.menu, true);
    assert.equal(app.url, 'README.md');
});


test('MarkdownUp, constructor options', () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'fontSize': 14,
        'hashURL': 'any',
        'lineHeight': 1.6,
        'menu': false,
        'url': 'CHANGELOG.md'
    });
    assert.equal(app.window, window);
    assert.equal(app.params, null);
    assert.equal(app.fontSize, 14);
    assert.equal(app.hashURL, 'any');
    assert.equal(app.lineHeight, 1.6);
    assert.equal(app.menu, false);
    assert.equal(app.url, 'CHANGELOG.md');
});


// Helper to create a link navigation test window - its documents are fetched, and its scrolls are recorded
function linkNavigationWindow() {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.fetch = (url) => Promise.resolve({'ok': true, 'text': () => Promise.resolve(`# ${url}\n\n## Section\n\nText`)});
    const scrolls = [];
    window.scrollTo = (...args) => {
        scrolls.push(args);
    };
    return [window, scrolls];
}


test('MarkdownUp, link navigation scrolls to the top', async () => {
    const [window, scrolls] = linkNavigationWindow();

    // The browser's Navigation API - a navigation's type, then its hash change
    window.navigation = new window.EventTarget();
    const navigate = async (hash, navigationType = 'push') => {
        const event = new window.Event('navigate');
        event.navigationType = navigationType;
        window.navigation.dispatchEvent(event);
        window.location.hash = hash;
        await flushPromises();
    };

    window.location.hash = '#url=a.md';
    const app = new MarkdownUp(window, {'files': true, 'menu': false});
    await app.run();
    assert.equal(window.document.title, 'a.md');
    assert.deepEqual(scrolls, []);

    // A link to another document scrolls to its top
    await navigate('#url=b.md');
    assert.equal(window.document.title, 'b.md');
    assert.deepEqual(scrolls, [[0, 0]]);

    // A link to the document's section doesn't - nor does a link that changes only the page's variables, nor the
    // document's Markdown text (the menu's "Markdown source", on and off)
    await navigate('#url=b.md&section');
    await navigate('#url=b.md&var.vValue=1');
    await navigate('#url=b.md&var.vValue=1&view=markdown');
    assert(window.document.body.innerHTML.includes('# b.md'));
    await navigate('#url=b.md&var.vValue=1');
    assert.deepEqual(scrolls, [[0, 0]]);

    // The files view is another page, as is the document after it
    await navigate('#url=b.md&var.vValue=1&view=files');
    assert.equal(window.document.title, 'Files');
    assert.deepEqual(scrolls, [[0, 0], [0, 0]]);
    await navigate('#url=b.md&var.vValue=1');
    assert.equal(window.document.title, 'b.md');
    assert.deepEqual(scrolls, [[0, 0], [0, 0], [0, 0]]);
    scrolls.length = 1;

    // A link to the page with no header ID scrolls to its top
    await navigate('#var.vValue=1&url=b.md');
    assert.deepEqual(scrolls, [[0, 0], [0, 0]]);

    // The back and forward buttons are left to the browser
    await navigate('#url=a.md', 'traverse');
    assert.equal(window.document.title, 'a.md');
    assert.deepEqual(scrolls, [[0, 0], [0, 0]]);

    // A forced render isn't a navigation
    await navigate('#url=a.md&var.vValue=2');
    await app.render(true);
    assert.deepEqual(scrolls, [[0, 0], [0, 0]]);

    // A link to a page that's an error scrolls to its top
    await navigate('#url=b.md&unknown=1');
    assert.equal(window.document.title, 'MarkdownUp');
    assert.deepEqual(scrolls, [[0, 0], [0, 0], [0, 0]]);
});


test('MarkdownUp, link navigation without the Navigation API', async () => {
    const [window, scrolls] = linkNavigationWindow();

    // Without the Navigation API, a link isn't known from the back button - the page is left where it's scrolled
    window.location.hash = '#url=a.md';
    const app = new MarkdownUp(window, {'menu': false});
    await app.run();
    window.location.hash = '#url=b.md';
    await flushPromises();
    assert.equal(window.document.title, 'b.md');
    assert.deepEqual(scrolls, []);
});


test('MarkdownUp, run and render', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    const documentElementStyleSetPropertyCalls = [];
    window.document.documentElement.style.setProperty = (prop, val) => documentElementStyleSetPropertyCalls.push([prop, val]);

    window.location.hash = '#';
    const app = new MarkdownUp(window, {'markdownText': '# Title\n\nHello!', 'menu': false});
    await app.run();
    assert.equal(window.document.title, 'Title');
    assert.equal(
        window.document.body.innerHTML,
        '<div id="_top" style="display=none; position: absolute; top: 0;"></div><h1 id="title">Title</h1><p>Hello!</p>'
    );
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.equal(window.document.documentElement.style.colorScheme, 'light');

    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUp', '{"darkMode": true, "fontSize": 14, "lineHeight": 1.4}');
    window.sessionStorage.setItem('MarkdownUp', '{}');
    documentElementStyleSetPropertyCalls.length = 0;
    await app.render(true);
    assert.equal(window.document.title, 'Title');
    assert.equal(
        window.document.body.innerHTML,
        '<div id="_top" style="display=none; position: absolute; top: 0;"></div><h1 id="title">Title</h1><p>Hello!</p>'
    );
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '14pt'],
        ['--barescript-line-height', `1.4em`]
    ]);
    assert.equal(window.document.documentElement.style.colorScheme, 'dark');

    // Ensure params-not-changed short-circuit is covered
    await app.render();
    assert.equal(window.document.title, 'Title');
    assert.equal(
        window.document.body.innerHTML,
        '<div id="_top" style="display=none; position: absolute; top: 0;"></div><h1 id="title">Title</h1><p>Hello!</p>'
    );
});


test('MarkdownUp, render bad params', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    const documentElementStyleSetPropertyCalls = [];
    window.document.documentElement.style.setProperty = (prop, val) => documentElementStyleSetPropertyCalls.push([prop, val]);

    window.location.hash = '#unknown=bad';
    const app = new MarkdownUp(window);
    await app.render();
    assert.equal(window.document.title, 'MarkdownUp');
    assert.equal(window.document.body.innerHTML, '<p>Error: Unknown member "unknown"</p>');
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
});


test('MarkdownUp, render menu toggle', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    const documentElementStyleSetPropertyCalls = [];
    window.document.documentElement.style.setProperty = (prop, val) => documentElementStyleSetPropertyCalls.push([prop, val]);

    window.location.hash = '#';
    const app = new MarkdownUp(window, {'markdownText': 'Hello!'});
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), null);

    // Click the menu button and wait for the render
    let menuButton = window.document.querySelector('.menu-button');
    window.document.body.innerHTML = '';
    menuButton.click();
    await flushPromises();
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu":1}');

    // Click the menu button again
    menuButton = window.document.querySelector('.menu-button');
    window.document.body.innerHTML = '';
    menuButton.click();
    await flushPromises();
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{}');
});


test('MarkdownUp, render menu view toggle', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    const documentElementStyleSetPropertyCalls = [];
    window.document.documentElement.style.setProperty = (prop, val) => documentElementStyleSetPropertyCalls.push([prop, val]);

    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': '# Hello\n\nHello!'});
    await app.render();
    assert.equal(window.document.title, 'Hello');
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');

    // Click the Markdown menu button and wait for the render
    let markdownButton = menuItem(window, 'Markdown source');
    window.document.title = '';
    window.document.body.innerHTML = '';
    markdownButton.click();
    await flushPromises();
    assert.equal(window.location.hash, '#view=markdown');
    assert.equal(window.document.title, '');
    assert.equal(window.document.body.innerHTML, '');
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');
    await app.render();
    assert.equal(window.document.title, 'Hello');
    assert(window.document.body.innerHTML.endsWith('<div class="markdown"># Hello\n\nHello!</div>'));
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');

    // Click the Markdown menu button again
    markdownButton = menuItem(window, 'Markdown source');
    window.document.title = '';
    window.document.body.innerHTML = '';
    markdownButton.click();
    await flushPromises();
    assert.equal(window.location.hash, '');
    assert.equal(window.document.title, '');
    assert.equal(window.document.body.innerHTML, '');
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');
    await app.render();
    assert.equal(window.document.title, 'Hello');
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');
});


test('MarkdownUp, render menu dark mode toggle, system light mode', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    const documentElementStyleSetPropertyCalls = [];
    window.document.documentElement.style.setProperty = (prop, val) => documentElementStyleSetPropertyCalls.push([prop, val]);

    const windowMatchMediaCalls= [];
    window.matchMedia = (query) => {
        windowMatchMediaCalls.push(query);
        return {'matches': false};
    };

    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': 'Hello!'});
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.deepEqual(windowMatchMediaCalls, [
        '(prefers-color-scheme: dark)'
    ]);
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');

    // Click the dark mode menu button and wait for the render
    let darkModeButton = menuItem(window, 'Dark mode');
    window.document.body.innerHTML = '';
    documentElementStyleSetPropertyCalls.length = 0;
    windowMatchMediaCalls.length = 0;
    darkModeButton.click();
    await flushPromises();
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.deepEqual(windowMatchMediaCalls, []);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"darkMode":true}');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');

    // Click the dark mode menu button again
    darkModeButton = menuItem(window, 'Dark mode');
    window.document.body.innerHTML = '';
    documentElementStyleSetPropertyCalls.length = 0;
    windowMatchMediaCalls.length = 0;
    darkModeButton.click();
    await flushPromises();
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.deepEqual(windowMatchMediaCalls, []);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{}');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');
});


test('MarkdownUp, render menu dark mode toggle, system dark mode', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    const documentElementStyleSetPropertyCalls = [];
    window.document.documentElement.style.setProperty = (prop, val) => documentElementStyleSetPropertyCalls.push([prop, val]);

    const windowMatchMediaCalls= [];
    window.matchMedia = (query) => {
        windowMatchMediaCalls.push(query);
        return {'matches': true};
    };

    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': 'Hello!'});
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.deepEqual(windowMatchMediaCalls, [
        '(prefers-color-scheme: dark)'
    ]);
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');

    // Click the dark mode menu button and wait for the render
    let darkModeButton = menuItem(window, 'Dark mode');
    window.document.body.innerHTML = '';
    documentElementStyleSetPropertyCalls.length = 0;
    windowMatchMediaCalls.length = 0;
    darkModeButton.click();
    await flushPromises();
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.deepEqual(windowMatchMediaCalls, []);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"darkMode":false}');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');

    // Click the dark mode menu button again
    darkModeButton = menuItem(window, 'Dark mode');
    window.document.body.innerHTML = '';
    documentElementStyleSetPropertyCalls.length = 0;
    windowMatchMediaCalls.length = 0;
    darkModeButton.click();
    await flushPromises();
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.deepEqual(windowMatchMediaCalls, []);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{}');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');
});


test('MarkdownUp, render menu close', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    const app = new MarkdownUp(window, {'markdownText': 'Hello!'});

    // The escape key does nothing before the first render
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'Escape'}));
    await flushPromises();
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), null);

    // The escape key does nothing when the menu is closed
    await app.render();
    assert.equal(window.document.querySelector('.menu-button').getAttribute('aria-expanded'), 'false');
    assert.equal(window.document.querySelector('.menu'), null);
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'Escape'}));
    await flushPromises();
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), null);

    // Open the menu
    window.document.querySelector('.menu-button').click();
    await flushPromises();
    assert.equal(window.document.querySelector('.menu-button').getAttribute('aria-expanded'), 'true');
    assert.notEqual(window.document.querySelector('.menu'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu":1}');

    // Other keys don't close the menu
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'a'}));
    await flushPromises();
    assert.notEqual(window.document.querySelector('.menu'), null);

    // The escape key closes the menu
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'Escape'}));
    await flushPromises();
    assert.equal(window.document.querySelector('.menu'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{}');

    // A click outside of the menu closes the menu
    window.document.querySelector('.menu-button').click();
    await flushPromises();
    assert.notEqual(window.document.querySelector('.menu'), null);
    window.document.querySelector('.menu-backdrop').click();
    await flushPromises();
    assert.equal(window.document.querySelector('.menu'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{}');
});


test('MarkdownUp, render menu close, no menu', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': 'Hello!', 'menu': false});
    await app.render();
    assert.equal(window.document.querySelector('.menu-button'), null);
    assert.equal(window.document.querySelector('.menu'), null);

    // The escape key does nothing
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'Escape'}));
    await flushPromises();
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');
});


test('MarkdownUp, render menu debug toggle', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.console.log = () => null;
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': 'Hello!'});
    await app.render();
    assert.equal(menuItem(window, 'Debug').getAttribute('aria-checked'), 'false');

    // Click the debug menu item and wait for the render
    menuItem(window, 'Debug').click();
    await flushPromises();
    assert.equal(menuItem(window, 'Debug').getAttribute('aria-checked'), 'true');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu":1,"debug":1}');

    // Click the debug menu item again
    menuItem(window, 'Debug').click();
    await flushPromises();
    assert.equal(menuItem(window, 'Debug').getAttribute('aria-checked'), 'false');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu":1}');
});


test('MarkdownUp, render menu stepper', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    const documentElementStyleSetPropertyCalls = [];
    window.document.documentElement.style.setProperty = (prop, val) => documentElementStyleSetPropertyCalls.push([prop, val]);

    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': 'Hello!'});
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.deepEqual(Array.from(window.document.querySelectorAll('.menu-value')).map((element) => element.textContent), ['12pt', '1.3']);
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');

    // Click the font size up button and wait for the render
    documentElementStyleSetPropertyCalls.splice(0);
    window.document.querySelector('[aria-label="Font size up"]').click();
    await flushPromises();
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '14pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.deepEqual(Array.from(window.document.querySelectorAll('.menu-value')).map((element) => element.textContent), ['14pt', '1.3']);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"fontSize":14}');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');

    // Click the font size up button again
    documentElementStyleSetPropertyCalls.splice(0);
    window.document.querySelector('[aria-label="Font size up"]').click();
    await flushPromises();
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '18pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"fontSize":18}');

    // Click the font size down button twice - the default font size isn't stored
    window.document.querySelector('[aria-label="Font size down"]').click();
    await flushPromises();
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"fontSize":14}');
    documentElementStyleSetPropertyCalls.splice(0);
    window.document.querySelector('[aria-label="Font size down"]').click();
    await flushPromises();
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{}');

    // Click the line height down button
    documentElementStyleSetPropertyCalls.splice(0);
    window.document.querySelector('[aria-label="Line height down"]').click();
    await flushPromises();
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '12pt'],
        ['--barescript-line-height', `1.2em`]
    ]);
    assert.deepEqual(Array.from(window.document.querySelectorAll('.menu-value')).map((element) => element.textContent), ['12pt', '1.2']);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"lineHeight":1.2}');
    assert.equal(window.document.querySelector('[aria-label="Line height down"]').disabled, true);
    assert.equal(window.document.querySelector('[aria-label="Line height up"]').disabled, false);
});


test('MarkdownUp, render menu stepper limit', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    const documentElementStyleSetPropertyCalls = [];
    window.document.documentElement.style.setProperty = (prop, val) => documentElementStyleSetPropertyCalls.push([prop, val]);

    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUp', '{"fontSize": 24}');
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': 'Hello!'});
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '24pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"fontSize": 24}');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');

    // The font size up button is disabled - clicking it does nothing
    const fontSizeUp = window.document.querySelector('[aria-label="Font size up"]');
    assert.equal(fontSizeUp.disabled, true);
    fontSizeUp.click();
    await flushPromises();
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"fontSize": 24}');

    // Click the font size down button and wait for the render
    documentElementStyleSetPropertyCalls.splice(0);
    window.document.querySelector('[aria-label="Font size down"]').click();
    await flushPromises();
    assert.deepEqual(documentElementStyleSetPropertyCalls, [
        ['--barescript-font-size', '18pt'],
        ['--barescript-line-height', `1.3em`]
    ]);
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"fontSize":18}');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{"menu": 1}');
});


test('MarkdownUp, render menu stepper, value between steps', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': 'Hello!', 'fontSize': 13});
    await app.render();
    assert.deepEqual(Array.from(window.document.querySelectorAll('.menu-value')).map((element) => element.textContent), ['13pt', '1.3']);

    // Click the font size up button and wait for the render
    window.document.querySelector('[aria-label="Font size up"]').click();
    await flushPromises();
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"fontSize":14}');

    // Click the font size down button twice
    window.document.querySelector('[aria-label="Font size down"]').click();
    await flushPromises();
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"fontSize":12}');
});


test('MarkdownUp, render menu help', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': 'Hello!', 'helpURL': '#help'});
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello!</p>'));

    // The help menu item is a link
    const helpLink = menuItem(window, 'Help');
    assert.equal(helpLink.tagName, 'A');
    assert.equal(helpLink.href, 'https://github.com/craigahobbs/markdown-up#help');
});


test('MarkdownUp, render timeout', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // Patch window.setTimeout and window.clearTimeout
    const windowTimeout = {'id': 0};
    window.setTimeout = (callback, delay) => {
        windowTimeout.callback = callback;
        windowTimeout.delay = delay;
        windowTimeout.id += 1;
        return windowTimeout.id;
    };
    window.clearTimeout = (timeoutId) => {
        assert.equal(timeoutId, windowTimeout.id);
        windowTimeout.callback = null;
        windowTimeout.delay = null;
    };

    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
function main():
    systemGlobalSet('count', count + 1)
    markdownPrint('Hello ' + count)
    if(count != 1, windowSetTimeout(main, 2000))
endfunction

count = 0
windowSetTimeout(main, 1000)
main()
~~~
`
    });
    window.location.hash = '#';
    await app.render();
    assert.equal(windowTimeout.delay, 1000);
    assert.equal(app.runtimeTimeoutId, 1);
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 1</p>'));

    // Render again to test clearing the runtime timeout ID
    window.location.hash = '#';
    await app.render(true);
    assert.equal(windowTimeout.delay, 1000);
    assert.equal(app.runtimeTimeoutId, 2);
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 1</p>'));

    // Call the timeout callback
    await windowTimeout.callback();
    assert.equal(windowTimeout.delay, 2000);
    assert.equal(app.runtimeTimeoutId, 3);
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 2</p>'));

    // Call the timeout callback again - this time skip due to a render in the middle of the callback
    app.runtimeCount += 1;
    await windowTimeout.callback();
    assert.equal(windowTimeout.delay, 2000);
    assert.equal(app.runtimeTimeoutId, 3);
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 2</p>'));
    app.runtimeCount -= 1;

    // Call the timeout callback again
    await windowTimeout.callback();
    assert.equal(windowTimeout.delay, 2000);
    assert.equal(app.runtimeTimeoutId, 4);
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 4</p>'));
});


test('MarkdownUp, render resize', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // Patch window.addEventListener and window.removeEventListener
    const eventListener = {'resize': null};
    window.addEventListener = (type, callback) => {
        eventListener[type] = callback;
    };
    window.removeEventListener = (type, callback) => {
        assert.equal(type, 'resize');
        assert.equal(callback, eventListener[type]);
        eventListener[type] = null;
    };

    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
function main():
    systemGlobalSet('count', count + 1)
    markdownPrint('Hello ' + count)
endfunction

count = 0
windowSetResize(main)
main()
~~~
`
    });
    window.location.hash = '#';
    await app.render();
    assert.equal(typeof eventListener.resize, 'function');
    assert.equal(typeof app.runtimeWindowResize, 'function');
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 1</p>'));

    // Render again to test clearing the runtime resize event handler
    window.location.hash = '#';
    await app.render(true);
    assert.equal(typeof eventListener.resize, 'function');
    assert.equal(typeof app.runtimeWindowResize, 'function');
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 1</p>'));

    // Call the resize callback
    await eventListener.resize();
    assert.equal(typeof eventListener.resize, 'function');
    assert.equal(typeof app.runtimeWindowResize, 'function');
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 2</p>'));
});


test('MarkdownUp, render keydown', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // Patch window.document.addEventListener and window.document.removeEventListener
    const eventListener = {'keydown': null};
    window.document.addEventListener = (type, callback) => {
        eventListener[type] = callback;
    };
    window.document.removeEventListener = (type, callback) => {
        assert.equal(type, 'keydown');
        assert.equal(callback, eventListener[type]);
        eventListener[type] = null;
    };

    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
function main(event):
    systemGlobalSet('count', count + 1)
    elementModelRender({'html': 'input', 'attr': {'id': 'input1', 'type': 'text'}})
    markdownPrint('Hello ' + count + ' (key: ' + objectGet(event, 'key') + ')')
endfunction

count = 0
documentSetKeyDown(main)
main({'key': 'A'})
~~~
`
    });
    window.location.hash = '#';
    await app.render();
    assert.equal(typeof eventListener.keydown, 'function');
    assert.equal(typeof app.runtimeDocumentKeyDown, 'function');
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 1 (key: A)</p>'));

    // Render again to test clearing the runtime keydown event handler
    window.location.hash = '#';
    await app.render(true);
    assert.equal(typeof eventListener.keydown, 'function');
    assert.equal(typeof app.runtimeDocumentKeyDown, 'function');
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 1 (key: A)</p>'));

    // Call the keydown callback
    let keyEvent = {'key': 'B'};
    await eventListener.keydown(keyEvent);
    assert.equal(typeof eventListener.keydown, 'function');
    assert.equal(typeof app.runtimeDocumentKeyDown, 'function');
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 2 (key: B)</p>'));

    // Set focus to an input element
    const inputElement = window.document.getElementById('input1');
    inputElement.focus();

    // Call the keydown callback again - verify its not called this time
    keyEvent = {'key': 'C'};
    await eventListener.keydown(keyEvent);
    assert.equal(typeof eventListener.keydown, 'function');
    assert.equal(typeof app.runtimeDocumentKeyDown, 'function');
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello 2 (key: B)</p>'));
});


test('MarkdownUp, render keydown once', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
function onKeyDown(event):
    sessionStorageSet('keys', sessionStorageGet('keys') + objectGet(event, 'key'))
endfunction

documentSetKeyDown(onKeyDown)
markdownPrint('Hello')
~~~
`
    });
    window.location.hash = '#';
    window.sessionStorage.setItem('keys', '');
    await app.render();

    // Render again, twice - each render's keydown handler replaces the last
    await app.render(true);
    await app.render(true);
    window.document.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'a'}));
    await flushPromises();
    assert.equal(window.sessionStorage.getItem('keys'), 'a');
    window.document.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'b'}));
    await flushPromises();
    assert.equal(window.sessionStorage.getItem('keys'), 'ab');
});


test('MarkdownUp, render focus', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
function main():
    systemGlobalSet('count', count + 1)
    elementModelRender({ \
        'html': 'input', \
        'attr': { \
            'id': 'test-input', \
            'type': 'text', \
            'value': 'Text ' + count \
        }, \
        'callback': {'click': main} \
    })
    documentSetFocus('test-input')
endfunction

count = 0
main()
~~~
`
    });
    window.location.hash = '#';
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<input id="test-input" type="text" value="Text 1">'));

    let testInput = window.document.getElementById('test-input');
    assert.equal(testInput.value, 'Text 1');
    assert.equal(testInput.selectionStart, 6);
    assert.equal(testInput.selectionEnd, 6);

    await testInput.click();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<input id="test-input" type="text" value="Text 2">'));

    testInput = window.document.getElementById('test-input');
    assert.equal(testInput.value, 'Text 2');
    assert.equal(testInput.selectionStart, 6);
    assert.equal(testInput.selectionEnd, 6);
});


test('MarkdownUp, render document reset ID', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // Patch window.setTimeout and window.clearTimeout
    const windowTimeout = {'id': 0};
    window.setTimeout = (callback, delay) => {
        windowTimeout.callback = callback;
        windowTimeout.delay = delay;
        windowTimeout.id += 1;
        return windowTimeout.id;
    };
    window.clearTimeout = (timeoutId) => {
        assert.equal(timeoutId, windowTimeout.id);
        windowTimeout.callback = null;
        windowTimeout.delay = null;
    };

    const app = new MarkdownUp(window, {
        'menu': false,
        'markdownText': `\
~~~ markdown-script
function main():
    systemGlobalSet('count', count + 1)
    markdownPrint('Hello ' + count)
    windowSetTimeout(main, 1000)
    if(count <= 2, documentSetReset('resetID'))
endfunction

markdownPrint('# Title')
elementModelRender({'html': 'div', 'attr': {'id': 'resetID', 'style': 'display=none'}})

count = 0
windowSetTimeout(main, 1000)
main()
~~~
`
    });
    window.location.hash = '#';
    await app.render();
    assert.equal(windowTimeout.delay, 1000);
    assert.equal(app.runtimeTimeoutId, 1);
    assert.equal(window.document.title, '');
    assert.equal(
        window.document.body.innerHTML,
        '<div id="_top" style="display=none; position: absolute; top: 0;"></div>' +
            '<h1 id="title">Title</h1><div id="resetID" style="display=none"></div><p>Hello 1</p>'
    );

    // Call the timeout callback
    await windowTimeout.callback();
    assert.equal(windowTimeout.delay, 1000);
    assert.equal(app.runtimeTimeoutId, 2);
    assert.equal(window.document.title, '');
    assert.equal(
        window.document.body.innerHTML,
        '<div id="_top" style="display=none; position: absolute; top: 0;"></div>' +
            '<h1 id="title">Title</h1><div id="resetID" style="display=none"></div><p>Hello 2</p>'
    );

    // Call the timeout callback
    await windowTimeout.callback();
    assert.equal(windowTimeout.delay, 1000);
    assert.equal(app.runtimeTimeoutId, 3);
    assert.equal(window.document.title, '');
    assert.equal(
        window.document.body.innerHTML,
        '<div id="_top" style="display=none; position: absolute; top: 0;"></div>' +
            '<p>Hello 3</p>'
    );
});


test('MarkdownUp, render location', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
windowSetLocation('#url=other')
~~~
`
    });
    window.location.hash = '#';
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.startsWith('<div class="menu-burger">'));
    assert.equal(window.location.href, `${jsdomURL}#url=other`);
});


test('MarkdownUp, render location callback', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
function onClick():
    markdownPrint('Hello')
    windowSetLocation('#url=other')
endfunction

elementModelRender({ \
    'html': 'span', \
    'attr': {'id': 'test-span'}, \
    'elem': {'text': 'Click Here'}, \
    'callback': {'click': onClick} \
})
~~~
`
    });
    window.location.hash = '#';
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<span id="test-span">Click Here</span>'));
    assert.equal(window.location.href, `${jsdomURL}#`);

    const testSpan = window.document.getElementById('test-span');
    await testSpan.click();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<p>Hello</p>'));
    assert.equal(window.location.href, `${jsdomURL}#url=other`);
});


test('MarkdownUp, render location hash', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'markdownText': ''});
    window.location.hash = "#var.vName='test'&subtitle";
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.startsWith('<div class="menu-burger">'));
    assert.equal(window.location.href, `${jsdomURL}#var.vName='test'&subtitle`);
});


test('MarkdownUp, render location hash, forced render', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // The application's window, with its location's navigations recorded
    const navigations = [];
    const location = {
        get hash() {
            return window.location.hash;
        },
        get href() {
            return window.location.href;
        },
        set href(url) {
            navigations.push(url);
            window.location.href = url;
        }
    };
    const appWindow = new Proxy(window, {
        get(target, name) {
            if (name === 'location') {
                return location;
            }
            const value = target[name];
            return typeof value === 'function' ? value.bind(target) : value;
        }
    });
    const app = new MarkdownUp(appWindow, {'markdownText': '# Title\n\n## Subtitle'});

    // Rendering a page with a header ID navigates to the header
    window.location.hash = '#subtitle';
    await app.render();
    assert.notEqual(window.document.getElementById('subtitle'), null);
    assert.deepEqual(navigations, ['#subtitle']);
    assert.equal(appWindow.location.href, `${jsdomURL}#subtitle`);

    // Rendering the unchanged page does nothing
    await app.render();
    assert.deepEqual(navigations, ['#subtitle']);

    // A forced render (e.g., the menu's) doesn't navigate to the header - the page stays where it's scrolled to
    await app.render(true);
    window.document.querySelector('.menu-button').click();
    await flushPromises();
    assert.notEqual(window.document.querySelector('.menu'), null);
    assert.deepEqual(navigations, ['#subtitle']);

    // Rendering another page with a header ID navigates to the header
    window.location.hash = "#var.vName='test'&title";
    await app.render();
    assert.deepEqual(navigations, ['#subtitle', "#var.vName='test'&title"]);
});


test('MarkdownUp, render title', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
documentSetTitle('Hello')
markdownPrint('Hello')
~~~
`
    });
    window.location.hash = '#';
    await app.render();
    assert.equal(window.document.title, 'Hello');
    assert(window.document.body.innerHTML.endsWith('<p>Hello</p>'));
});


test('MarkdownUp, render title callback', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
function onClick():
    documentSetTitle('Hello')
    markdownPrint('Hello')
endfunction

elementModelRender({ \
    'html': 'span', \
    'attr': {'id': 'test-span'}, \
    'elem': {'text': 'Click Here'}, \
    'callback': {'click': onClick} \
})
~~~
`
    });
    window.location.hash = '#';
    await app.render();
    assert.equal(window.document.title, '');
    assert(window.document.body.innerHTML.endsWith('<span id="test-span">Click Here</span>'));

    const testSpan = window.document.getElementById('test-span');
    await testSpan.click();
    assert.equal(window.document.title, 'Hello');
    assert(window.document.body.innerHTML.endsWith('<p>Hello</p>'));
});


test('MarkdownUp.updateParams, invalid session/local storage', () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window);
    app.updateParams('', 'BAD', 'BAD');
    assert.deepEqual(app.params, {});
    assert.deepEqual(app.paramsLocal, {});
    assert.deepEqual(app.paramsSession, {});
});


test('MarkdownUp.main, simple', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchResolve = (url) => {
        assert.equal(url, 'README.md');
        return {'ok': true, 'text': () => new Promise((resolve) => {
            resolve('# Hello');
        })};
    };
    window.fetch = (url) => new Promise((resolve) => {
        resolve(fetchResolve(url));
    });
    const app = new MarkdownUp(window);
    app.updateParams('');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'Hello',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'hello'}, 'elem': [{'text': 'Hello'}]}
                ]
            ]
        }
    );
});


test('MarkdownUp.main, url', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchResolve = (url) => {
        assert.equal(url, 'sub/other.md');
        return {'ok': true, 'text': () => new Promise((resolve) => {
            resolve(`\
# Hello

[Absolute link](https://foo.com/foo.html)

[Relative link](foo.html)

[Hash-id link](#hello)

[Hash link with relative URL](#url=file.md)

[Hash link with relative URL and hash-id](#url=file.md&hash-id)

[Hash link with absolute URL](#url=http://file.com)

[Hash link with absolute URL and hash-id](#url=http://file.com&hash-id)

[Hash link with invalid params](#invalid&url=file.md)
`);
        })};
    };
    window.fetch = (url) => new Promise((resolve) => {
        resolve(fetchResolve(url));
    });
    const app = new MarkdownUp(window);
    app.updateParams('url=sub%2Fother.md');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'Hello',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': 'url=sub%2Fother.md&_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'url=sub%2Fother.md&hello'}, 'elem': [{'text': 'Hello'}]},
                    {
                        'html': 'p',
                        'elem': [
                            {
                                'html': 'a',
                                'attr': {'href': 'https://foo.com/foo.html'},
                                'elem': [{'text': 'Absolute link'}]
                            }
                        ]
                    },
                    {
                        'html': 'p',
                        'elem': [
                            {
                                'html': 'a',
                                'attr': {'href': 'sub/foo.html'},
                                'elem': [{'text': 'Relative link'}]
                            }
                        ]
                    },
                    {
                        'html': 'p',
                        'elem': [
                            {
                                'html': 'a',
                                'attr': {'href': '#url=sub%2Fother.md&hello'},
                                'elem': [{'text': 'Hash-id link'}]
                            }
                        ]
                    },
                    {
                        'html': 'p',
                        'elem': [
                            {
                                'html': 'a',
                                'attr': {'href': '#url=sub%2Ffile.md'},
                                'elem': [{'text': 'Hash link with relative URL'}]
                            }
                        ]
                    },
                    {
                        'html': 'p',
                        'elem': [
                            {
                                'html': 'a',
                                'attr': {'href': '#url=sub%2Ffile.md&hash-id'},
                                'elem': [{'text': 'Hash link with relative URL and hash-id'}]
                            }
                        ]
                    },
                    {
                        'html': 'p',
                        'elem': [
                            {
                                'html': 'a',
                                'attr': {'href': '#url=http%3A%2F%2Ffile.com'},
                                'elem': [{'text': 'Hash link with absolute URL'}]
                            }
                        ]
                    },
                    {
                        'html': 'p',
                        'elem': [
                            {
                                'html': 'a',
                                'attr': {'href': '#url=http%3A%2F%2Ffile.com&hash-id'},
                                'elem': [{'text': 'Hash link with absolute URL and hash-id'}]
                            }
                        ]
                    },
                    {
                        'html': 'p',
                        'elem': [
                            {
                                'html': 'a',
                                'attr': {'href': '#url=sub%2Fother.md'},
                                'elem': [{'text': 'Hash link with invalid params'}]
                            }
                        ]
                    }
                ]
            ]
        }
    );
});


test('MarkdownUp.main, markdownText url override', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchResolve = (url) => {
        assert.equal(url, 'other.md');
        return {'ok': true, 'text': () => new Promise((resolve) => {
            resolve('# Hello\n\nGoodbye');
        })};
    };
    window.fetch = (url) => new Promise((resolve) => {
        resolve(fetchResolve(url));
    });
    const app = new MarkdownUp(window, {'markdownText': '# Goodbye\n\nHello'});
    app.updateParams('url=other.md');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'Hello',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': 'url=other.md&_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'url=other.md&hello'}, 'elem': [{'text': 'Hello'}]},
                    {'html': 'p', 'elem': [{'text': 'Goodbye'}]}
                ]
            ]
        }
    );
});


test('MarkdownUp.main, markdownText url override empty', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'markdownText': '# Goodbye\n\nHello'});
    app.updateParams('url=');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'Goodbye',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': 'url=&_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'url=&goodbye'}, 'elem': [{'text': 'Goodbye'}]},
                    {'html': 'p', 'elem': [{'text': 'Hello'}]}
                ]
            ]
        }
    );
});


// Helper function to create the "url" hash parameter not-allowed error result
function hashURLErrorResult(url) {
    return {
        'title': 'MarkdownUp',
        'elements': {'html': 'p', 'elem': {'text': `Error: The "url" hash parameter resource URL "${url}" is not allowed`}}
    };
}


// Helper function to create a MarkdownUp application that tracks its fetched URLs
function hashURLApp(options = null, responseURL = null) {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchURLs = [];
    window.fetch = (url) => new Promise((resolve) => {
        fetchURLs.push(url);
        const response = {'ok': true, 'text': () => new Promise((resolveText) => {
            resolveText('# Hello');
        })};
        if (responseURL !== null) {
            response.url = responseURL;
        }
        resolve(response);
    });
    return [new MarkdownUp(window, options), fetchURLs];
}


test('MarkdownUp.main, url same-origin', async () => {
    for (const url of ['other.md', '../other.md', '/other.md', 'https://github.com/other.md', '//github.com/other.md']) {
        const [app, fetchURLs] = hashURLApp();
        app.updateParams(`url=${encodeURIComponent(url)}`);
        assert.equal((await app.main()).title, 'Hello');
        assert.deepEqual(fetchURLs, [url]);
    }
});


test('MarkdownUp.main, url cross-origin', async () => {
    const urls = [
        'https://other.com/other.md',
        'http://github.com/other.md',
        'https://github.com:8080/other.md',
        'https://github.com.other.com/other.md',
        '//other.com/other.md',
        '\\\\other.com\\other.md',
        'data:text/markdown,%23%20Hello',
        'blob:https://github.com/5b0f4c0c-7b0a-4c0e-8a53-1c9d1f0c3a11',
        'https://'
    ];
    for (const url of urls) {
        const [app, fetchURLs] = hashURLApp();
        app.updateParams(`url=${encodeURIComponent(url)}`);
        assert.deepEqual(await app.main(), hashURLErrorResult(url));
        assert.deepEqual(fetchURLs, []);
    }
});


test('MarkdownUp.main, url cross-origin markdownText', async () => {
    const [app, fetchURLs] = hashURLApp({'markdownText': '# Goodbye'});
    app.updateParams('url=https%3A%2F%2Fother.com%2Fother.md');
    assert.deepEqual(await app.main(), hashURLErrorResult('https://other.com/other.md'));
    assert.deepEqual(fetchURLs, []);
});


test('MarkdownUp.main, url cross-origin view markdown', async () => {
    const [app, fetchURLs] = hashURLApp();
    app.updateParams('url=https%3A%2F%2Fother.com%2Fother.md&view=markdown');
    assert.deepEqual(await app.main(), hashURLErrorResult('https://other.com/other.md'));
    assert.deepEqual(fetchURLs, []);
});


test('MarkdownUp.main, url cross-origin option url', async () => {
    // The application's "url" option is not subject to the "url" hash parameter policy
    for (const hashURL of ['sameOrigin', 'none']) {
        const [app, fetchURLs] = hashURLApp({hashURL, 'url': 'https://other.com/other.md'});
        app.updateParams('');
        assert.equal((await app.main()).title, 'Hello');
        assert.deepEqual(fetchURLs, ['https://other.com/other.md']);
    }
});


test('MarkdownUp.main, url redirect same-origin', async () => {
    const [app, fetchURLs] = hashURLApp(null, 'https://github.com/redirect.md');
    app.updateParams('url=other.md');
    assert.equal((await app.main()).title, 'Hello');
    assert.deepEqual(fetchURLs, ['other.md']);
});


test('MarkdownUp.main, url redirect cross-origin', async () => {
    const [app, fetchURLs] = hashURLApp(null, 'https://other.com/redirect.md');
    app.updateParams('url=other.md');
    assert.deepEqual(await app.main(), hashURLErrorResult('https://other.com/redirect.md'));
    assert.deepEqual(fetchURLs, ['other.md']);
});


test('MarkdownUp.main, url hashURL any', async () => {
    const [app, fetchURLs] = hashURLApp({'hashURL': 'any'}, 'https://another.com/redirect.md');
    app.updateParams('url=https%3A%2F%2Fother.com%2Fother.md');
    assert.equal((await app.main()).title, 'Hello');
    assert.deepEqual(fetchURLs, ['https://other.com/other.md']);
});


test('MarkdownUp.main, url hashURL none', async () => {
    for (const hashURL of ['none', 'unknown']) {
        const [app, fetchURLs] = hashURLApp({hashURL});
        app.updateParams('url=other.md');
        assert.deepEqual(await app.main(), hashURLErrorResult('other.md'));
        assert.deepEqual(fetchURLs, []);

        // The empty "url" hash parameter is no "url" hash parameter
        app.updateParams('url=');
        assert.equal((await app.main()).title, 'Hello');
        assert.deepEqual(fetchURLs, ['README.md']);
    }
});


test('MarkdownUp.main, code block', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchResolve = (url) => {
        assert.equal(url, 'README.md');
        return {'ok': true, 'text': () => new Promise((resolve) => {
            resolve(`\
# Hello

~~~
Code
~~~
`);
        })};
    };
    window.fetch = (url) => new Promise((resolve) => {
        resolve(fetchResolve(url));
    });
    const app = new MarkdownUp(window);
    app.updateParams('');
    const mainElements = await app.main();
    assert.deepEqual(
        deleteElementCallbacks(mainElements),
        {
            'title': 'Hello',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'hello'}, 'elem': [{'text': 'Hello'}]},
                    {
                        'html': 'pre',
                        'attr': {
                            'id': '__markdown_copy_1',
                            'style': 'display: flex;'
                        },
                        'elem': [
                            {
                                'html': 'code',
                                'attr': {'style': 'flex: 1; min-width: 0; overflow-x: auto;'},
                                'elem': {'text': 'Code\n'}
                            },
                            {
                                'svg': 'svg',
                                'attr': {
                                    class: 'barescript-no-print',
                                    'width': '20',
                                    'height': '20',
                                    'viewBox': '0 0 24 24',
                                    'style': 'align-self: flex-start; flex-shrink: 0; cursor: pointer; user-select: none;',
                                    // simple-lint-disable-next-line max-len
                                    'onclick': "window.navigator.clipboard.writeText(document.getElementById('__markdown_copy_1').innerText);"
                                },
                                'elem': {
                                    'svg': 'path',
                                    'attr': {
                                        'fill': 'var(--barescript-color-border)',
                                        // simple-lint-disable-next-line max-len
                                        'd': 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z'
                                    }
                                }
                            }
                        ]
                    }
                ]
            ]
        }
    );
});


test('MarkdownUp.main, fontSize', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
markdownPrint('fontSize = ' + numberToFixed(documentFontSize()))
~~~
`
    });
    app.updateParams(null, '{"fontSize": 14}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    [
                        [
                            {'html': 'p', 'elem': [{'text': 'fontSize = 18.67'}]}
                        ]
                    ]
                ]
            ]
        }
    );
});


test('MarkdownUp.main, fetch script', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchResolve = (url) => {
        assert.equal(url, 'README.md');
        return {'ok': true, 'text': () => new Promise((resolve) => {
            resolve('# Hello');
        })};
    };
    window.fetch = (url) => new Promise((resolve) => {
        resolve(fetchResolve(url));
    });
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
markdownPrint(systemFetch('README.md'))
~~~
`
    });
    app.updateParams('');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    [
                        [
                            {
                                'html': 'h1',
                                'attr': {'id': 'hello'},
                                'elem': [{'text': 'Hello'}]
                            }
                        ]
                    ]
                ]
            ]
        }
    );
});


test('MarkdownUp.main, fetch error', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchResolve = (url) => {
        assert.equal(url, 'README.md');
        return {'ok': false, 'statusText': 'Not Found'};
    };
    window.fetch = (url) => new Promise((resolve) => {
        resolve(fetchResolve(url));
    });
    const app = new MarkdownUp(window);
    app.updateParams('');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'MarkdownUp',
            'elements': {
                'html': 'p',
                'elem': {'text': 'Error: Could not fetch "README.md" - "Not Found"'}
            }
        }
    );
});


test('MarkdownUp.main, fetch error no status text', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchResolve = (url) => {
        assert.equal(url, 'README.md');
        return {'ok': false, 'statusText': ''};
    };
    window.fetch = (url) => new Promise((resolve) => {
        resolve(fetchResolve(url));
    });
    const app = new MarkdownUp(window);
    app.updateParams('');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'MarkdownUp',
            'elements': {
                'html': 'p',
                'elem': {'text': 'Error: Could not fetch "README.md"'}
            }
        }
    );
});


test('MarkdownUp.main, no title', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'markdownText': 'Hello'});
    app.updateParams('');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'p', 'elem': [{'text': 'Hello'}]}
                ]
            ]
        }
    );
});


test('MarkdownUp.main, menu', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'markdownText': 'Hello'});
    app.updateParams('', null, '{"menu": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements({'menu': true}),
                        menuElements()
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'p', 'elem': [{'text': 'Hello'}]}
                ]
            ]
        }
    );
});


test('MarkdownUp.main, no menu', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'markdownText': 'Hello', 'menu': false});
    app.updateParams('', null, '{"menu": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    null,
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'p', 'elem': [{'text': 'Hello'}]}
                ]
            ]
        }
    );
});


test('MarkdownUp.main, menu cycle and toggle', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'markdownText': 'Hello'});
    app.updateParams('view=markdown', '{"fontSize": 18}', '{"menu": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements({'menu': true}),
                        menuElements({'fontSize': 18, 'viewMarkdown': true})
                    ],
                    {'html': 'div', 'attr': {'id': 'view=markdown&_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                {'html': 'div', 'attr': {'class': 'markdown'}, 'elem': {'text': 'Hello'}}
            ]
        }
    );
});


test('MarkdownUp.main, markdown', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'markdownText': 'Hello'});
    app.updateParams('view=markdown', null, null);
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': 'view=markdown&_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                {'html': 'div', 'attr': {'class': 'markdown'}, 'elem': {'text': 'Hello'}}
            ]
        }
    );
});


test('MarkdownUp.main, darkMode', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'markdownText': 'Hello'});
    app.updateParams('', '{"darkMode": true}', '{"menu": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements({'menu': true}),
                        menuElements({'darkMode': true})
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'p', 'elem': [{'text': 'Hello'}]}
                ]
            ]
        }
    );
});


test('MarkdownUp.main, markdown-script', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
# markdown-script

~~~ markdown-script
markdownPrint('Hello', '~~~', 'Code', '~~~')
~~~
`
    });
    app.updateParams('');
    const mainElements = await app.main();
    assert.deepEqual(
        deleteElementCallbacks(mainElements),
        {
            'title': 'markdown-script',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'markdown-script'}, 'elem': [{'text': 'markdown-script'}]},
                    [
                        [
                            {'html': 'p', 'elem': [{'text': 'Hello'}]},
                            {
                                'html': 'pre',
                                'attr': {
                                    'id': '__markdown_copy_1',
                                    'style': 'display: flex;'
                                },
                                'elem': [
                                    {
                                        'html': 'code',
                                        'attr': {'style': 'flex: 1; min-width: 0; overflow-x: auto;'},
                                        'elem': {'text': 'Code\n'}
                                    },
                                    {
                                        'svg': 'svg',
                                        'attr': {
                                            class: 'barescript-no-print',
                                            'width': '20',
                                            'height': '20',
                                            'viewBox': '0 0 24 24',
                                            'style': 'align-self: flex-start; flex-shrink: 0; cursor: pointer; user-select: none;',
                                            // simple-lint-disable-next-line max-len
                                            'onclick': "window.navigator.clipboard.writeText(document.getElementById('__markdown_copy_1').innerText);"
                                        },
                                        'elem': {
                                            'svg': 'path',
                                            'attr': {
                                                'fill': 'var(--barescript-color-border)',
                                                // simple-lint-disable-next-line max-len
                                                'd': 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z'
                                            }
                                        }
                                    }
                                ]
                            }
                        ]
                    ]
                ]
            ]
        }
    );
});


test('MarkdownUp.main, markdown-script execution order', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchResolve = (url) => {
        assert.equal(url, 'data.txt');
        return {'ok': true, 'text': () => new Promise((resolve) => {
            resolve('World');
        })};
    };
    window.fetch = (url) => new Promise((resolve) => {
        resolve(fetchResolve(url));
    });
    const app = new MarkdownUp(window, {
        'markdownText': `\
# markdown-script execution order

~~~ markdown-script
value = systemFetch('data.txt')
~~~

~~~ markdown-script
markdownPrint('Hello, ' + value + '!')
~~~
`
    });
    app.updateParams('');
    const mainElements = await app.main();
    assert.deepEqual(
        deleteElementCallbacks(mainElements),
        {
            'title': 'markdown-script execution order',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {
                        'html': 'h1',
                        'attr': {'id': 'markdown-script-execution-order'},
                        'elem': [{'text': 'markdown-script execution order'}]
                    },
                    null,
                    [
                        [
                            {'html': 'p', 'elem': [{'text': 'Hello, World!'}]}
                        ]
                    ]
                ]
            ]
        }
    );
});


test('MarkdownUp.main, markdown-script windowPlaySound', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // Mock the Web Audio context
    let audioContextCount = 0;
    let createBufferCount = 0;
    const makeParam = () => ({'setValueAtTime': () => null, 'exponentialRampToValueAtTime': () => null});
    window.AudioContext = class {
        constructor() {
            audioContextCount += 1;
            this.state = 'running';
            this.currentTime = 0;
            this.sampleRate = 8;
            this.destination = {};
            this.createGain = () => ({'gain': makeParam(), 'connect': () => null});
            this.createOscillator = () => (
                {'frequency': makeParam(), 'connect': () => null, 'start': () => null, 'stop': () => null}
            );
            this.createBuffer = (unusedChannels, length) => {
                createBufferCount += 1;
                return {'getChannelData': () => new Float32Array(length)};
            };
            this.createBufferSource = () => ({'connect': () => null, 'start': () => null, 'stop': () => null});
            this.createBiquadFilter = () => ({'frequency': {}, 'connect': () => null});
        }
    };

    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
windowPlaySound('click')
windowPlaySound('drumHihat')
windowPlaySound('drumHihat')
~~~
`
    });
    app.updateParams('');

    assert.equal(app.audioContext, null);
    assert.equal(app.audioNoiseBuffer, null);
    await app.main();

    // A single, shared audio context and noise buffer were created across all windowPlaySound calls
    assert.equal(audioContextCount, 1);
    assert.equal(createBufferCount, 1);
    assert(app.audioContext instanceof window.AudioContext);
    assert.notEqual(app.audioNoiseBuffer, null);
});


test('MarkdownUp, key state', () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window);

    // The key state starts empty
    assert.deepEqual(app.keyState, {});

    // A keydown records the key as down along with the modifier flags
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'code': 'ArrowUp', 'ctrlKey': true}));
    assert.deepEqual(app.keyState, {'ArrowUp': true, 'ctrl': true, 'shift': false, 'alt': false, 'meta': false});

    // A keyup records the key as up
    window.dispatchEvent(new window.KeyboardEvent('keyup', {'code': 'ArrowUp'}));
    assert.deepEqual(app.keyState, {'ArrowUp': false, 'ctrl': false, 'shift': false, 'alt': false, 'meta': false});

    // A second key is pressed, then a window blur clears all key state
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'code': 'KeyW', 'shiftKey': true}));
    assert.equal(app.keyState.KeyW, true);
    assert.equal(app.keyState.shift, true);
    window.dispatchEvent(new window.Event('blur'));
    assert.deepEqual(app.keyState, {'ArrowUp': false, 'ctrl': false, 'shift': false, 'alt': false, 'meta': false, 'KeyW': false});
});


test('MarkdownUp.main, markdown-script windowKeyState', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
markdownPrint('ArrowUp is ' + if(windowKeyState('ArrowUp'), 'down', 'up'))
~~~
`
    });

    // No key is down
    window.location.hash = '#';
    await app.render();
    assert(window.document.body.innerHTML.endsWith('<p>ArrowUp is up</p>'));

    // Press ArrowUp and re-render
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'code': 'ArrowUp'}));
    window.location.hash = '#';
    await app.render(true);
    assert(window.document.body.innerHTML.endsWith('<p>ArrowUp is down</p>'));
});


test('MarkdownUp.main, markdown-script invalid markdown line', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
# markdown-script

~~~ markdown-script
markdownPrint('1')
~~~

~~~ markdown-script
markdownPrint(null)
~~~

~~~ markdown-script
markdownPrint({})
~~~

~~~ markdown-script
markdownPrint('2')
~~~
`
    });
    app.updateParams('');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'markdown-script',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'markdown-script'}, 'elem': [{'text': 'markdown-script'}]},
                    [
                        [
                            {'html': 'p', 'elem': [{'text': '1'}]}
                        ]
                    ],
                    [[]],
                    [[]],
                    [
                        [
                            {'html': 'p', 'elem': [{'text': '2'}]}
                        ]
                    ]
                ]
            ]
        }
    );
});


test('MarkdownUp.main, markdown-script globals', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'globals': {'message': 'Globals'},
        'markdownText': `\
~~~ markdown-script
markdownPrint(message)
~~~
`
    });
    app.updateParams('');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    [
                        [
                            {'html': 'p', 'elem': [{'text': 'Globals'}]}
                        ]
                    ]
                ]
            ]
        }
    );
});


test('MarkdownUp.main, markdown-script debug', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const fetchResolve = (url) => {
        assert.equal(url, 'README.md');
        return {'ok': true, 'text': () => new Promise((resolve) => {
            resolve(`\
# markdown-script

~~~ markdown-script
systemLogDebug('Hello')
~~~
`);
        })};
    };
    window.fetch = (url) => new Promise((resolve) => {
        resolve(fetchResolve(url));
    });
    const logs = [];
    window.console = {
        'log': (message) => {
            logs.push(message);
        }
    };
    const app = new MarkdownUp(window);
    app.updateParams('', null, '{"debug": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'markdown-script',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'markdown-script'}, 'elem': [{'text': 'markdown-script'}]},
                    null
                ]
            ]
        }
    );
    const cleanedLogs = logs.map((log) => log.replace(/\d+(\.\d+)? milliseconds/, 'X milliseconds'));
    assert.deepEqual(cleanedLogs, [
        'MarkdownUp: ===== Rendering Markdown document "README.md"',
        'MarkdownUp: Fetching "README.md" ...',
        'MarkdownUp: Fetch completed in X milliseconds',
        'MarkdownUp: Executing script at line number 4 ...',
        'Hello',
        'MarkdownUp: Script static analysis... OK',
        'MarkdownUp: Script executed in X milliseconds',
        'MarkdownUp: Markdown rendered in X milliseconds'
    ]);
});


test('MarkdownUp.main, markdown-script debug text', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const logs = [];
    window.console = {
        'log': (message) => {
            logs.push(message);
        }
    };
    const app = new MarkdownUp(window, {
        'markdownText': `\
# markdown-script

~~~ markdown-script
systemLogDebug('Hello')
~~~
`
    });
    app.updateParams('', null, '{"debug": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'markdown-script',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'markdown-script'}, 'elem': [{'text': 'markdown-script'}]},
                    null
                ]
            ]
        }
    );
    const cleanedLogs = logs.map((log) => log.replace(/\d+(\.\d+)? milliseconds/, 'X milliseconds'));
    assert.deepEqual(cleanedLogs, [
        'MarkdownUp: ===== Rendering Markdown text',
        'MarkdownUp: Executing script at line number 4 ...',
        'Hello',
        'MarkdownUp: Script static analysis... OK',
        'MarkdownUp: Script executed in X milliseconds',
        'MarkdownUp: Markdown rendered in X milliseconds'
    ]);
});


test('MarkdownUp.main, markdown-script debug warnings', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const logs = [];
    window.console = {
        'log': (message) => {
            logs.push(message);
        }
    };
    const app = new MarkdownUp(window, {
        'markdownText': `\
# markdown-script

~~~ markdown-script
~~~

~~~ markdown-script
function foo(a, b):
endfunction
~~~
`
    });
    app.updateParams('', null, '{"debug": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': 'markdown-script',
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    {'html': 'h1', 'attr': {'id': 'markdown-script'}, 'elem': [{'text': 'markdown-script'}]},
                    null,
                    null
                ]
            ]
        }
    );
    const cleanedLogs = logs.map((log) => log.replace(/\d+(\.\d+)? milliseconds/, 'X milliseconds'));
    assert.deepEqual(cleanedLogs, [
        'MarkdownUp: ===== Rendering Markdown text',
        'MarkdownUp: Executing script at line number 4 ...',
        'MarkdownUp: Script static analysis... 1 warning:',
        'MarkdownUp: :1: Empty script',
        'MarkdownUp: Script executed in X milliseconds',
        'MarkdownUp: Executing script at line number 7 ...',
        'MarkdownUp: Script static analysis... 2 warnings:',
        'MarkdownUp: :1: Unused argument "a" of function "foo"',
        'MarkdownUp: :1: Unused argument "b" of function "foo"',
        'MarkdownUp: Script executed in X milliseconds',
        'MarkdownUp: Markdown rendered in X milliseconds'
    ]);
});


test('MarkdownUp.main, markdown-script variables', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
markdownPrint('varName = ' + varName)
~~~
`
    });
    app.updateParams('var.varName=5');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': 'var.varName=5&_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    [
                        [
                            {'html': 'p', 'elem': [{'text': 'varName = 5'}]}
                        ]
                    ]
                ]
            ]
        }
    );
});


test('MarkdownUp.main, markdown-script variables error', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const logs = [];
    window.console = {
        'log': (message) => {
            logs.push(message);
        }
    };
    const app = new MarkdownUp(
        window,
        {
            'markdownText': `\
~~~ markdown-script
markdownPrint('varName = ' + varName)
~~~
`
        }
    );
    app.updateParams('var.varName=foo%20bar', null, '{"debug": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': 'var.varName=foo%20bar&_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    [
                        [
                            {'html': 'p', 'elem': [{'text': 'varName = null'}]}
                        ]
                    ]
                ]
            ]
        }
    );
    const cleanedLogs = logs.map((log) => log.replace(/\d+(\.\d+)? milliseconds/, 'X milliseconds'));
    assert.deepEqual(cleanedLogs, [
        `\
MarkdownUp: Error evaluating variable "varName" expression "foo bar": Syntax error
foo bar
   ^
`,
        'MarkdownUp: ===== Rendering Markdown text',
        'MarkdownUp: Executing script at line number 2 ...',
        'MarkdownUp: Script static analysis... 1 warning:',
        'MarkdownUp: :1: Unknown global variable "varName"',
        'MarkdownUp: Script executed in X milliseconds',
        'MarkdownUp: Markdown rendered in X milliseconds'
    ]);
});


test('MarkdownUp.main, markdown-script runtime error', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {
        'markdownText': `\
~~~ markdown-script
foobar()
~~~
`
    });
    app.updateParams('');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()),
        {
            'title': null,
            'elements': [
                [
                    [
                        menuBurgerElements(),
                        null
                    ],
                    {'html': 'div', 'attr': {'id': '_top', 'style': 'display=none; position: absolute; top: 0;'}}
                ],
                [
                    [
                        null,
                        {'html': 'pre', 'elem': {'text': 'Undefined function "foobar"'}}
                    ]
                ]
            ]
        }
    );
});


test('MarkdownUp.main, menu options', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.console.log = () => null;
    const app = new MarkdownUp(window, {'markdownText': 'Hello', 'helpURL': '#help'});
    app.updateParams('', '{"fontSize": 24, "lineHeight": 1.5}', '{"menu": 1, "debug": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()).elements[0][0],
        [
            menuBurgerElements({'menu': true}),
            menuElements({'debug': true, 'fontSize': 24, 'fontSizeUp': false, 'helpURL': '#help', 'lineHeight': 1.5})
        ]
    );

    app.updateParams('', '{"fontSize": 8}', '{"menu": 1}');
    assert.deepEqual(
        deleteElementCallbacks(await app.main()).elements[0][0],
        [
            menuBurgerElements({'menu': true}),
            menuElements({'fontSize': 8, 'fontSizeDown': false, 'helpURL': '#help'})
        ]
    );
});


//
// Voice playback
//


// Helper to create an application with a mock audio context and a mock PicoVox - the window's text ranges (jsdom has no
// layout) are at its top
function testVoiceApp(window, options) {
    mockVoiceWindow(window);
    window.Range.prototype.getBoundingClientRect = () => ({'top': 0, 'bottom': 20});
    const app = new MarkdownUp(window, options);
    const picovox = mockPicovox();
    app.voice.loadFn = () => Promise.resolve(picovox);
    return [app, picovox];
}


// Helper to get the voice playback bar's button elements, by label
function voiceButtons(bar) {
    return Object.fromEntries(Array.from(bar.querySelectorAll('button')).map((button) => [button.getAttribute('aria-label'), button]));
}


// Helper to get the voice playback bar's button labels - with its play or pause button's label
function voiceButtonLabels(playLabel) {
    return ['Rewind', 'Skip back', 'Previous sentence', playLabel, 'Next sentence', 'Skip forward', 'Voice', 'Speaking rate', 'Close'];
}


// Helper to record the page's scrolls - the ID of each element scrolled to, and the arguments of each window scroll
function voiceScrolls(window) {
    const scrolls = [];
    window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() {
        scrolls.push(this.id);
    };
    window.scrollTo = (...args) => {
        scrolls.push(args);
    };
    return scrolls;
}


// Helper function to create the voice playback bar elements
function voiceElements({playing = true, rate = 1, voice = 'Michael'} = {}) {
    const buttonElements = (label, path, fill = true, isPrimary = false) => ({
        'html': 'button',
        'attr': {'type': 'button', 'class': `voice-button${isPrimary ? ' voice-primary' : ''}`, 'aria-label': label},
        'elem': iconElements(path, isPrimary ? 22 : 18, fill)
    });
    return {
        'html': 'div',
        'attr': {'class': 'voice', 'role': 'group', 'aria-label': 'Read aloud'},
        'elem': [
            buttonElements('Rewind', 'M5,6 H8 V18 H5 Z M19,6 L10,12 L19,18 Z'),
            buttonElements('Skip back', 'M12,6 L3,12 L12,18 Z M21,6 L12,12 L21,18 Z'),
            buttonElements(
                'Previous sentence',
                'M12,4.5 A8.5,8.5,0,1,1,3.65,14.6 H6.42 A5.8,5.8,0,1,0,12,7.2 V9.8 L7.2,5.6 L12,1.4 Z ' +
                    'M9.75,11.9 H14.25 A0.75,0.75,0,0,1,14.25,13.4 H9.75 A0.75,0.75,0,0,1,9.75,11.9 Z ' +
                    'M9.75,14.7 H12.25 A0.75,0.75,0,0,1,12.25,16.2 H9.75 A0.75,0.75,0,0,1,9.75,14.7 Z'
            ),
            (playing
                ? buttonElements('Pause', 'M8,6 H11 V18 H8 Z M13,6 H16 V18 H13 Z', true, true)
                : buttonElements('Play', 'M9,6 L18,12 L9,18 Z', true, true)),
            buttonElements(
                'Next sentence',
                'M12,4.5 A8.5,8.5,0,1,0,20.35,14.6 H17.58 A5.8,5.8,0,1,1,12,7.2 V9.8 L16.8,5.6 L12,1.4 Z ' +
                    'M9.75,11.9 H14.25 A0.75,0.75,0,0,1,14.25,13.4 H9.75 A0.75,0.75,0,0,1,9.75,11.9 Z ' +
                    'M9.75,14.7 H12.25 A0.75,0.75,0,0,1,12.25,16.2 H9.75 A0.75,0.75,0,0,1,9.75,14.7 Z'
            ),
            buttonElements('Skip forward', 'M3,6 L12,12 L3,18 Z M12,6 L21,12 L12,18 Z'),
            {'html': 'button', 'attr': {'type': 'button', 'class': 'voice-text', 'aria-label': 'Voice'}, 'elem': {'text': voice}},
            {'html': 'span', 'attr': {'class': 'voice-separator'}, 'elem': {'text': '|'}},
            {
                'html': 'button',
                'attr': {'type': 'button', 'class': 'voice-text', 'aria-label': 'Speaking rate'},
                'elem': {'text': `${rate}x`}
            },
            buttonElements('Close', 'M7,7 L17,17 M17,7 L7,17', false)
        ]
    };
}


test('MarkdownUp, read aloud', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const [app, picovox] = testVoiceApp(window, {'markdownText': `\
[Home](#home) | [Docs](#docs)

# The Title

Hello there.

~~~
code block
~~~

## Section Two

Goodbye.
`});
    await app.render();
    assert.equal(app.voice.state(), null);
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), null);

    // Click the read aloud menu item - the page is read aloud (without its navigation links) and the menu closes
    menuItem(window, 'Read aloud').click();
    await flushTasks();
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{}');
    assert.equal(window.document.querySelector('.menu'), null);
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.deepEqual(app.voice.audioContext.calls, ['resume']);
    assert.deepEqual(picovox.calls.map(([text]) => text), ['The Title', 'Hello there.', 'Section Two', 'Goodbye.']);
    assert.deepEqual(picovox.calls[0][1], {'voice': 'michael', 'rate': 1, 'seed': 1000, 'pause': 0, 'sampleRate': 24000});

    // The voice playback bar is rendered in its own element
    let bar = window.document.getElementById('markdownUpVoiceDefault');
    assert.equal(bar, window.document.body.firstChild);
    assert.equal(bar.className, 'voice-default');
    assert.deepEqual(Object.keys(voiceButtons(bar)), voiceButtonLabels('Pause'));
    assert.deepEqual(deleteElementCallbacks(app.voiceElements()), voiceElements());

    // The page read aloud isn't a script's voice playback
    const scriptOptions = app.createScriptOptions();
    assert.equal(scriptOptions.voice.state(), null);
    scriptOptions.voice.setText('Other text.', true);
    scriptOptions.voice.close();
    await flushTasks();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.equal(picovox.calls.length, 4);

    // An unchanged voice playback bar isn't rendered again
    const barVoice = bar.firstChild;
    app.renderVoice();
    assert.equal(bar.firstChild, barVoice);

    // Pause and play
    voiceButtons(bar).Pause.click();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': false});
    assert.deepEqual(deleteElementCallbacks(app.voiceElements()), voiceElements({'playing': false}));
    assert.notEqual(bar.firstChild, barVoice);
    voiceButtons(bar).Play.click();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.deepEqual(Object.keys(voiceButtons(bar)), voiceButtonLabels('Pause'));

    // Skip forward, skip back, and rewind - the page scrolls to the section's header, or to its top
    const scrolls = voiceScrolls(window);
    const urlBefore = window.location.href;
    voiceButtons(bar)['Skip forward'].click();
    assert.equal(app.voice.playback.run.position, 2);
    assert.deepEqual(scrolls, ['section-two']);
    voiceButtons(bar)['Skip back'].click();
    assert.equal(app.voice.playback.run.position, 0);
    assert.deepEqual(scrolls, ['section-two', [0, 0]]);
    voiceButtons(bar)['Skip forward'].click();
    voiceButtons(bar).Rewind.click();
    assert.equal(app.voice.playback.run.position, 0);
    assert.deepEqual(scrolls, ['section-two', [0, 0], 'section-two', [0, 0]]);
    assert.equal(window.location.href, urlBefore);

    // Skip forward from the last section doesn't move the playback, so the page doesn't scroll
    voiceButtons(bar)['Skip forward'].click();
    voiceButtons(bar)['Skip forward'].click();
    assert.equal(app.voice.playback.run.position, 2);
    assert.deepEqual(scrolls, ['section-two', [0, 0], 'section-two', [0, 0], 'section-two']);
    voiceButtons(bar).Rewind.click();
    scrolls.length = 0;

    // The page doesn't scroll to a section without a header ID, or to a header that's no longer in the page
    app.voiceMoved({'start': false, 'sectionId': null});
    app.voiceMoved({'start': false, 'sectionId': 'unknown'});
    assert.deepEqual(scrolls, []);

    // Change the voice and the speaking rate
    assert.equal(voiceButtons(bar).Voice.textContent, 'Michael');
    voiceButtons(bar).Voice.click();
    assert.equal(voiceButtons(bar).Voice.textContent, 'Sarah');
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"voice":"sarah"}');
    assert.equal(voiceButtons(bar)['Speaking rate'].textContent, '1x');
    voiceButtons(bar)['Speaking rate'].click();
    assert.equal(voiceButtons(bar)['Speaking rate'].textContent, '1.1x');
    assert.equal(window.localStorage.getItem('MarkdownUp'), '{"voice":"sarah","voiceRate":1.1}');
    assert.deepEqual(deleteElementCallbacks(app.voiceElements()), voiceElements({'rate': 1.1, 'voice': 'Sarah'}));
    await flushTasks();
    assert.deepEqual(
        picovox.calls[picovox.calls.length - 1][1],
        {'voice': 'sarah', 'rate': 1.1, 'seed': 1003, 'pause': 0.4, 'sampleRate': 24000}
    );

    // The page read aloud continues when the page is rendered again - and its voice playback bar is left in place
    const barVoiceRendered = bar.firstChild;
    await app.render(true);
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), bar);
    assert.equal(bar, window.document.body.firstChild);
    assert.equal(bar.firstChild, barVoiceRendered);
    assert(window.document.body.innerHTML.endsWith('<p>Goodbye.</p>'));
    assert.equal(window.document.querySelectorAll('.menu-burger').length, 1);
    assert.equal(voiceButtons(bar).Voice.textContent, 'Sarah');

    // A new page ends the page read aloud - the page directory's voice playback bar is shown, so the new page is read
    // aloud, paused
    window.location.hash = '#var.vPage=2';
    await app.render();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': false});
    assert.equal(window.localStorage.getItem('MarkdownUpDirs'), '[{"dir":"https://github.com/craigahobbs/","readAloud":true}]');

    // Read aloud again, with the preferred voice and speaking rate
    const callCount = picovox.calls.length;
    window.document.querySelector('.menu-button').click();
    await flushTasks();
    menuItem(window, 'Read aloud').click();
    await flushTasks();
    assert.deepEqual(
        picovox.calls[callCount],
        ['The Title', {'voice': 'sarah', 'rate': 1.1, 'seed': 1000, 'pause': 0, 'sampleRate': 24000}]
    );

    // Close
    bar = window.document.getElementById('markdownUpVoiceDefault');
    voiceButtons(bar).Close.click();
    assert.equal(app.voice.state(), null);
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), null);
    await flushTasks();
});


test('MarkdownUp, read aloud highlight', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const markdownText = `\
# The Title

Hello there. How are you?

## Section Two

Goodbye.
`;
    const [app] = testVoiceApp(window, {markdownText});
    await app.render();

    // The browser's highlights, the window's scrolls, the sentences' positions in the window, and the voice playback's
    // sentence change timers (recorded rather than run)
    window.CSS.highlights = new Map();
    window.Highlight = class {
        constructor(...ranges) {
            this.ranges = ranges;
        }
    };
    const highlighted = () => {
        const highlight = window.CSS.highlights.get('markdown-up-voice') ?? null;
        return highlight !== null ? highlight.ranges.map((range) => range.toString()) : null;
    };
    const scrolls = [];
    window.scrollBy = (options) => {
        scrolls.push(options);
    };
    let isReducedMotion = false;
    window.matchMedia = (query) => ({'matches': query === '(prefers-reduced-motion: reduce)' && isReducedMotion});
    const rects = {};
    window.Range.prototype.getBoundingClientRect = function getBoundingClientRect() {
        return rects[this.toString()] ?? {'top': 0, 'bottom': 0};
    };
    const timers = [];
    window.setTimeout = (callback) => {
        timers.push(callback);
        return timers.length;
    };
    window.clearTimeout = () => null;

    // Read the page aloud - its first sentence is highlighted
    menuItem(window, 'Read aloud').click();
    await flushTasks();
    assert.deepEqual(highlighted(), ['The Title']);
    assert.equal(timers.length, 3);

    // The playback plays on into a sentence in the window - the highlight moves, and the page doesn't scroll
    assert.equal(window.innerHeight, 768);
    rects['The Title'] = {'top': 10, 'bottom': 40};
    rects['Hello there.'] = {'top': 50, 'bottom': 70};
    timers[0]();
    assert.deepEqual(highlighted(), ['Hello there.']);
    assert.deepEqual(scrolls, []);

    // The playback plays on into a sentence near the window's bottom - the page follows it, scrolling it to the
    // window's top quarter
    rects['How are you?'] = {'top': 600, 'bottom': 620};
    timers[1]();
    assert.deepEqual(highlighted(), ['How are you?']);
    assert.deepEqual(scrolls, [{'top': 408, 'behavior': 'smooth'}]);

    // The page is scrolled away from the highlighted sentence (above or below it) - the page doesn't follow
    rects['How are you?'] = {'top': -100, 'bottom': -80};
    rects['Section Two'] = {'top': 900, 'bottom': 920};
    timers[2]();
    assert.deepEqual(highlighted(), ['Section Two']);
    app.voiceHighlight(true);
    assert.deepEqual(scrolls, [{'top': 408, 'behavior': 'smooth'}]);

    // A sentence above the window's top is followed - instantly, if the user prefers reduced motion
    rects['Section Two'] = {'top': -10, 'bottom': 10};
    isReducedMotion = true;
    app.voiceHighlight(true);
    assert.deepEqual(scrolls, [{'top': 408, 'behavior': 'smooth'}, {'top': -202, 'behavior': 'instant'}]);
    scrolls.length = 0;

    // The next and previous sentence buttons - the page follows the sentence, even if it's scrolled away from the
    // sentence that was highlighted
    const bar = window.document.getElementById('markdownUpVoiceDefault');
    app.voice.audioContext.currentTime = 3.1;
    assert.equal(app.voice.playbackSentence(), 3);
    rects['Section Two'] = {'top': -500, 'bottom': -480};
    rects['Goodbye.'] = {'top': 700, 'bottom': 720};
    voiceButtons(bar)['Next sentence'].click();
    assert.deepEqual(highlighted(), ['Goodbye.']);
    assert.deepEqual(scrolls, [{'top': 508, 'behavior': 'instant'}]);
    voiceButtons(bar)['Previous sentence'].click();
    assert.deepEqual(highlighted(), ['Section Two']);
    assert.deepEqual(scrolls, [{'top': 508, 'behavior': 'instant'}, {'top': -692, 'behavior': 'instant'}]);

    // A sentence in the window isn't scrolled to
    rects['How are you?'] = {'top': 70, 'bottom': 90};
    rects['Section Two'] = {'top': 100, 'bottom': 120};
    voiceButtons(bar)['Previous sentence'].click();
    assert.deepEqual(highlighted(), ['How are you?']);
    voiceButtons(bar)['Next sentence'].click();
    assert.deepEqual(highlighted(), ['Section Two']);
    assert.equal(scrolls.length, 2);
    scrolls.length = 0;

    // Pause - the sentence stays highlighted
    voiceButtons(bar).Pause.click();
    assert.deepEqual(highlighted(), ['Section Two']);

    // The page is rendered again - the sentence is highlighted in the new page
    const rangePrev = app.voiceRange;
    await app.render(true);
    assert.notEqual(app.voiceRange, rangePrev);
    assert.deepEqual(highlighted(), ['Section Two']);

    // No sentence was highlighted, or the sentence isn't in the page - the page doesn't follow
    app.voiceRange = null;
    app.voiceHighlight(true);
    assert.deepEqual(highlighted(), ['Section Two']);
    window.document.querySelector('h2').remove();
    app.voiceHighlight(true);
    assert.equal(highlighted(), null);
    assert.deepEqual(scrolls, []);

    // Close - the highlight is removed
    await app.render(true);
    assert.deepEqual(highlighted(), ['Section Two']);
    app.voice.close();
    assert.equal(highlighted(), null);
    assert.equal(app.voiceRange, null);

    // A script's voice playback isn't highlighted - its next sentence doesn't scroll the page
    app.createScriptOptions().voice.speak(markdownText, true, null);
    await flushTasks();
    assert.equal(highlighted(), null);
    voiceButtons(window.document.getElementById('markdownUpVoiceDefault'))['Next sentence'].click();
    assert.equal(app.voice.playback.position, 1);
    assert.equal(highlighted(), null);
    assert.deepEqual(scrolls, []);
    app.voice.close();
});


test('MarkdownUp, read aloud resume', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const markdownText = `\
# The Title

Hello there. How are you?

## Section Two

Goodbye.
`;
    const [app] = testVoiceApp(window, {markdownText});
    await app.render();

    // The window's scrolls, the sentences' positions in the window, and the voice playback's sentence change timers
    // (recorded rather than run)
    const scrolls = [];
    window.scrollBy = (options) => {
        scrolls.push(options);
    };
    window.scrollTo = (...args) => {
        scrolls.push(args);
    };
    window.matchMedia = () => ({'matches': false});
    let rectTop = 0;
    window.Range.prototype.getBoundingClientRect = () => ({'top': rectTop, 'bottom': rectTop + 20});
    const timers = [];
    window.setTimeout = (callback) => {
        timers.push(callback);
        return timers.length;
    };
    window.clearTimeout = () => null;
    const places = () => JSON.parse(window.localStorage.getItem('MarkdownUpVoice'));
    const readAloud = async () => {
        window.document.querySelector('.menu-button').click();
        await flushTasks();
        menuItem(window, 'Read aloud').click();
    };
    const page = 'https://github.com/craigahobbs/README.md';

    // Read the page aloud - at its start, it has no place
    menuItem(window, 'Read aloud').click();
    assert.equal(app.voice.playback.position, 0);
    assert.deepEqual(places(), []);
    await flushTasks();

    // The page's place is saved as the playback plays on
    timers[0]();
    assert.deepEqual(places(), [{page, 'index': 1, 'words': 'Hellothere', 'sectionId': 'the-title'}]);
    timers[1]();
    assert.deepEqual(places(), [{page, 'index': 2, 'words': 'Howareyou', 'sectionId': 'the-title'}]);

    // Close - the place is kept
    app.voice.close();
    assert.deepEqual(places(), [{page, 'index': 2, 'words': 'Howareyou', 'sectionId': 'the-title'}]);

    // Read the page aloud again - it resumes at its place, and the page follows the highlighted sentence there
    rectTop = 700;
    await readAloud();
    assert.equal(app.voice.playback.position, 2);
    assert.deepEqual(scrolls, [{'top': 508, 'behavior': 'smooth'}]);

    // Rewind - the page has no place, and it's scrolled to its top
    app.voiceMoved(app.voice.rewind());
    assert.deepEqual(places(), []);
    assert.deepEqual(scrolls, [{'top': 508, 'behavior': 'smooth'}, [0, 0]]);

    // Read the page aloud from the start - the page scrolls to the title, as it's scrolled away from it
    app.voice.close();
    await readAloud();
    assert.equal(app.voice.playback.position, 0);
    assert.deepEqual(scrolls, [{'top': 508, 'behavior': 'smooth'}, [0, 0], {'top': 508, 'behavior': 'smooth'}]);

    // The page isn't scrolled to the title if it's in the window
    app.voice.close();
    rectTop = 100;
    await readAloud();
    assert.equal(scrolls.length, 3);

    // The other pages' places are kept, most recent first - at most 50 of them
    window.localStorage.setItem(
        'MarkdownUpVoice',
        JSON.stringify(Array.from({'length': 50}, (unused, ix) => ({'page': `page${ix}`, 'index': 1, 'words': 'Hello'})))
    );
    app.voice.sentenceForward();
    assert.equal(places().length, 50);
    assert.deepEqual(places()[0], {page, 'index': 1, 'words': 'Hellothere', 'sectionId': 'the-title'});
    assert.deepEqual(places()[1], {'page': 'page0', 'index': 1, 'words': 'Hello'});
    assert.deepEqual(places()[49], {'page': 'page48', 'index': 1, 'words': 'Hello'});

    // Invalid places are ignored
    window.localStorage.setItem('MarkdownUpVoice', '[{"page": "page0"}]');
    app.voice.sentenceForward();
    assert.deepEqual(places(), [{page, 'index': 2, 'words': 'Howareyou', 'sectionId': 'the-title'}]);
    window.localStorage.setItem('MarkdownUpVoice', 'not JSON');
    app.voice.sentenceForward();
    assert.deepEqual(places(), [{page, 'index': 3, 'words': 'SectionTwo', 'sectionId': 'section-two'}]);

    // A page with variables is its own page
    window.location.hash = '#var.vPage=2';
    await app.render();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': false});
    await readAloud();
    app.voice.sentenceForward();
    assert.deepEqual(places(), [
        {'page': `${page}#var.vPage=2`, 'index': 1, 'words': 'Hellothere', 'sectionId': 'var.vPage=2&the-title'},
        {page, 'index': 3, 'words': 'SectionTwo', 'sectionId': 'section-two'}
    ]);

    // Closing the voice playback bar forgets the page's place - the other pages' places are kept
    voiceButtons(window.document.getElementById('markdownUpVoiceDefault')).Close.click();
    assert.equal(app.voice.state(), null);
    assert.deepEqual(places(), [{page, 'index': 3, 'words': 'SectionTwo', 'sectionId': 'section-two'}]);

    // A script's voice playback has no place - closing it keeps the pages' places
    app.createScriptOptions().voice.speak(markdownText, true, null);
    app.voice.sentenceForward();
    assert.equal(places().length, 1);
    app.voiceClose();
    assert.equal(places().length, 1);
    await flushTasks();
});


test('MarkdownUp, read aloud option', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    const [app, picovox] = testVoiceApp(window, {'markdownText': `\
# The Title

Hello there. How are you?

## Section Two

Goodbye.
`, 'readAloud': true});
    const scrolls = [];
    window.scrollBy = (options) => {
        scrolls.push(options);
    };
    window.matchMedia = () => ({'matches': false});
    const {classList} = window.document.documentElement;
    await app.render();

    // The page read aloud's voice playback bar is shown, paused at its start (with no sentence highlighted) - and the
    // page makes room for it. Nothing is loaded or played until it's played.
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': false});
    assert.equal(app.voice.sentences().index, 0);
    assert.equal(app.voiceRange, null);
    assert.equal(app.voice.audioContext, null);
    assert(classList.contains('markdown-up-voice'));
    let bar = window.document.getElementById('markdownUpVoiceDefault');
    assert.deepEqual(Object.keys(voiceButtons(bar)), voiceButtonLabels('Play'));
    await flushTasks();
    assert.deepEqual(picovox.calls, []);

    // Play - the first sentence is highlighted, and the page follows it (it's in the window, so the page doesn't scroll)
    voiceButtons(bar).Play.click();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.equal(app.voiceRange.toString(), 'The Title');
    await flushTasks();
    assert.equal(picovox.calls[0][0], 'The Title');
    assert.deepEqual(scrolls, []);

    // Close - the page directory's bar stays closed, as the page is rendered again and on a new page
    voiceButtons(bar).Close.click();
    assert.equal(app.voice.state(), null);
    assert(!classList.contains('markdown-up-voice'));
    assert.equal(window.localStorage.getItem('MarkdownUpDirs'), '[{"dir":"https://github.com/craigahobbs/","readAloud":false}]');
    await app.render(true);
    assert.equal(app.voice.state(), null);
    window.location.hash = '#var.vPage=4';
    await app.render();
    assert.equal(app.voice.state(), null);

    // Read aloud - the page directory's bar is shown again
    window.document.querySelector('.menu-button').click();
    await flushTasks();
    menuItem(window, 'Read aloud').click();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.equal(window.localStorage.getItem('MarkdownUpDirs'), '[{"dir":"https://github.com/craigahobbs/","readAloud":true}]');
    await flushTasks();
    app.voice.close();

    // A new page shows the bar, paused at the page's saved place - the page follows the highlighted sentence there
    // (instantly, rather than navigating to the URL's header ID), as its play does
    window.localStorage.setItem('MarkdownUpVoice', JSON.stringify([{
        'page': 'https://github.com/craigahobbs/README.md#var.vPage=2',
        'index': 4,
        'words': 'Goodbye',
        'sectionId': 'var.vPage=2&section-two'
    }]));
    window.Range.prototype.getBoundingClientRect = () => ({'top': 700, 'bottom': 720});
    window.location.hash = '#var.vPage=2&the-title';
    await app.render();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': false});
    assert.equal(app.voice.sentences().index, 4);
    assert.equal(app.voiceRange.toString(), 'Goodbye.');
    assert.equal(window.location.hash, '#var.vPage=2&the-title');
    assert.deepEqual(scrolls, [{'top': 508, 'behavior': 'instant'}]);
    bar = window.document.getElementById('markdownUpVoiceDefault');
    voiceButtons(bar).Play.click();
    assert.deepEqual(scrolls, [{'top': 508, 'behavior': 'instant'}, {'top': 508, 'behavior': 'smooth'}]);
    app.voice.close();

    // A script's voice playback continues on a new page - the page read aloud isn't shown
    app.createScriptOptions().voice.speak('Hello.', true, 'key1');
    window.location.hash = '#var.vPage=3';
    await app.render();
    assert.deepEqual(app.voice.state(), {'key': 'key1', 'playing': true});
    app.voice.close();
    await flushTasks();
});


test('MarkdownUp, voice option', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    const [app] = testVoiceApp(window, {'markdownText': 'Hello.', 'readAloud': true, 'voice': 'robert'});
    await app.render();

    // The page is read aloud in the default voice
    const voiceLabel = () => voiceButtons(window.document.getElementById('markdownUpVoiceDefault')).Voice.textContent;
    assert.equal(app.voice.voice, 'robert');
    assert.equal(voiceLabel(), 'Robert');

    // The voice the user chooses overrides it
    window.localStorage.setItem('MarkdownUp', '{"voice": "sarah"}');
    app.voice.close();
    window.location.hash = '#var.vPage=2';
    await app.render();
    assert.equal(app.voice.voice, 'sarah');
    assert.equal(voiceLabel(), 'Sarah');
    app.voice.close();
});


test('MarkdownUp, page directory state', async () => {
    const {window} = new JSDOM('', {'url': 'https://example.com/book/index.html#var.vPage=1'});
    window.matchMedia = () => ({'matches': true});
    const [app] = testVoiceApp(window, {'markdownText': contentsMarkdown, 'contents': true});
    const dirStates = () => JSON.parse(window.localStorage.getItem('MarkdownUpDirs'));

    // The contents option opens the drawer in a wide window (where it's pinned beside the page)
    assert.equal(app.pageDir(), 'https://example.com/book/');
    await app.render();
    assert.notEqual(window.document.getElementById('markdownUpContents'), null);
    assert.equal(dirStates(), null);

    // The page directory's state overrides the option - in a narrow window too
    app.contentsClose();
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert.deepEqual(dirStates(), [{'dir': 'https://example.com/book/', 'contents': false}]);
    window.location.hash = '#var.vPage=2';
    await app.render();
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    app.dirStateSet('contents', true);
    window.matchMedia = () => ({'matches': false});
    app.renderContents();
    assert.notEqual(window.document.getElementById('markdownUpContents'), null);

    // In a narrow window, the option doesn't open the drawer (it would be over the page)
    window.localStorage.removeItem('MarkdownUpDirs');
    app.renderContents();
    assert.equal(window.document.getElementById('markdownUpContents'), null);

    // Other directories' states are kept, most recent first - at most 50 of them
    window.localStorage.setItem(
        'MarkdownUpDirs',
        JSON.stringify(Array.from({'length': 50}, (unused, ix) => ({'dir': `https://example.com/dir${ix}/`, 'contents': true})))
    );
    app.dirStateSet('readAloud', false);
    assert.equal(dirStates().length, 50);
    assert.deepEqual(dirStates()[0], {'dir': 'https://example.com/book/', 'readAloud': false});
    assert.deepEqual(dirStates()[49], {'dir': 'https://example.com/dir48/', 'contents': true});
    app.dirStateSet('contents', true);
    assert.deepEqual(dirStates()[0], {'dir': 'https://example.com/book/', 'readAloud': false, 'contents': true});
    assert.equal(dirStates().length, 50);

    // Invalid states are ignored
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": 1}]');
    assert.deepEqual(app.dirState(), {});
    app.dirStateSet('contents', false);
    assert.deepEqual(dirStates(), [{'dir': 'https://example.com/book/', 'contents': false}]);
});


test('MarkdownUp, page directory state, media controls stop', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    const mediaSession = new MockMediaSession();
    Object.defineProperty(window.navigator, 'mediaSession', {'value': mediaSession});
    window.MediaMetadata = MockMediaMetadata;
    const [app] = testVoiceApp(window, {'markdownText': 'Hello.', 'readAloud': true});
    await app.render();

    // The media controls' stop closes the page directory's voice playback bar
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': false});
    mediaSession.handlers.stop();
    assert.equal(app.voice.state(), null);
    assert.deepEqual(app.dirState(), {'dir': 'https://github.com/craigahobbs/', 'readAloud': false});

    // With no playback, stop does nothing
    window.localStorage.removeItem('MarkdownUpDirs');
    mediaSession.handlers.stop();
    assert.deepEqual(app.dirState(), {});

    // A script's voice playback's stop doesn't close the page directory's bar
    app.createScriptOptions().voice.speak('Hello.', true, 'key1');
    mediaSession.handlers.stop();
    assert.equal(app.voice.state(), null);
    assert.deepEqual(app.dirState(), {});
    await flushTasks();
});


test('MarkdownUp, voice trace', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    const mediaSession = new MockMediaSession();
    Object.defineProperty(window.navigator, 'mediaSession', {'value': mediaSession});
    window.MediaMetadata = MockMediaMetadata;
    const fetches = [];
    window.fetch = (url, options) => {
        fetches.push([url.slice(url.lastIndexOf('/') + 1), options]);
        return url.endsWith('/app.js')
            ? Promise.resolve({'headers': {'get': (name) => `${name} of app.js`}})
            : Promise.reject(new Error('Failed to fetch'));
    };
    const copies = [];
    let isCopy = true;
    Object.defineProperty(window.navigator, 'clipboard', {'value': {
        'writeText': (text) => {
            copies.push(text);
            return isCopy ? Promise.resolve() : Promise.reject(new Error('Not allowed'));
        }
    }});
    const [app] = testVoiceApp(window, {'markdownText': '# The Title\n\nHello there.', 'voiceTrace': true});
    const trace = () => window.document.getElementById('markdownUpVoiceTrace');
    const traceButton = (label) => (
        Array.from(trace().querySelectorAll('.voice-trace-button')).find((button) => button.textContent === label)
    );
    const traceLines = () => trace().querySelector('.voice-trace-events').textContent.split('\n');

    // The trace's events - but for the window's own page show event, whenever it is
    const traceEvents = () => traceLines().map((line) => line.slice(13)).filter((event) => event !== 'page pageshow');

    // The voice trace is shown, most recent first - with the builds of the application's files
    assert.equal(trace(), null);
    app.voice.trace('before render');
    assert.equal(trace(), window.document.body.firstChild);
    assert.equal(trace().querySelector('.voice-trace-header span').textContent, 'Voice trace');
    assert.match(traceLines().at(-1), /^\d\d:\d\d:\d\d\.\d{3} before render$/);
    await flushTasks();
    assert.deepEqual(fetches, [['app.js', {'cache': 'force-cache'}], ['voice.js', {'cache': 'force-cache'}]]);
    assert.deepEqual(traceEvents(), ['build voice.js: unknown', 'build app.js: Last-Modified of app.js', 'before render']);

    // The trace is saved as it's shown
    const traceSaved = () => JSON.parse(window.localStorage.getItem('MarkdownUpVoiceTrace'));
    assert.deepEqual(
        traceSaved().map(({event}) => event).filter((event) => event !== 'page pageshow'),
        ['before render', 'build app.js: Last-Modified of app.js', 'build voice.js: unknown']
    );

    // A page render leaves the trace in place - without the voice playback bar, and with it
    const traceElement = trace();
    await app.render();
    assert.equal(trace(), traceElement);
    assert.notEqual(window.document.querySelector('h1'), null);

    // The page's being shown and hidden, its visibility, and the media controls' actions are traced, with the voice
    // playback's events
    window.dispatchEvent(new window.Event('pageshow'));
    assert.equal(traceLines()[0].slice(13), 'page pageshow');
    window.document.dispatchEvent(new window.Event('visibilitychange'));
    window.dispatchEvent(new window.Event('pagehide'));
    app.voiceReadAloudStart();
    mediaSession.handlers.pause();
    assert.deepEqual(traceEvents().slice(0, -3).reverse(), [
        `page ${window.document.visibilityState}`,
        'page pagehide',
        'output created (context suspended, silent loop)',
        'output start',
        'speak (2 sentences, from 0)',
        'run start (sentence 0)',
        'media control pause',
        'pause',
        'output pause'
    ]);
    assert.equal(fetches.length, 2);
    await app.render(true);
    assert.equal(trace(), traceElement);

    // The copy button copies the trace, in order
    traceButton('Copy').click();
    assert.deepEqual(copies[0].split('\n'), traceLines().reverse());
    isCopy = false;
    traceButton('Copy').click();
    assert.equal(copies.length, 2);
    await flushTasks();

    // The clear button clears the trace
    traceButton('Clear').click();
    assert.equal(trace(), traceElement);
    assert.deepEqual(traceLines(), ['']);
    assert.deepEqual(traceSaved(), []);
    app.voice.close();
    assert.deepEqual(traceEvents(), ['output pause', 'close']);
    await flushTasks();
});


test('MarkdownUp, voice trace restore', async () => {
    const traceLines = (window) => (
        window.document.querySelector('.voice-trace-events').textContent.split('\n').map((line) => line.slice(13)).
            filter((event) => event !== 'page pageshow')
    );

    // A page that's reloaded has the trace's saved events - they're before its events
    let {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.fetch = () => Promise.reject(new Error('Failed to fetch'));
    window.localStorage.setItem('MarkdownUpVoiceTrace', '[{"time": 1000, "event": "play"}, {"time": 2000, "event": "page hidden"}]');
    let [app] = testVoiceApp(window, {'markdownText': 'Hello.', 'voiceTrace': true});
    await app.render();
    await flushTasks();
    assert.deepEqual(traceLines(window), ['build voice.js: unknown', 'build app.js: unknown', 'page hidden', 'play']);
    assert.equal(window.document.querySelector('.voice-trace-events').textContent.split('\n').at(-1), '00:00:01.000 play');

    // Invalid saved events are ignored
    ({window} = new JSDOM('', {'url': jsdomURL}));
    window.location.hash = '#';
    window.fetch = () => Promise.reject(new Error('Failed to fetch'));
    window.localStorage.setItem('MarkdownUpVoiceTrace', '[{"time": "soon"}]');
    [app] = testVoiceApp(window, {'markdownText': 'Hello.', 'voiceTrace': true});
    await app.render();
    await flushTasks();
    assert.deepEqual(traceLines(window), ['build voice.js: unknown', 'build app.js: unknown']);

    // Without the option, there's no voice trace
    ({window} = new JSDOM('', {'url': jsdomURL}));
    window.location.hash = '#';
    [app] = testVoiceApp(window, {'markdownText': 'Hello.'});
    await app.render();
    app.voice.trace('event');
    assert.equal(window.document.getElementById('markdownUpVoiceTrace'), null);
    assert.equal(window.localStorage.getItem('MarkdownUpVoiceTrace'), null);
});


test('MarkdownUp, read aloud option, nothing to read', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    const [app] = testVoiceApp(window, {'markdownText': '~~~\ncode\n~~~\n', 'readAloud': true});
    await app.render();
    assert.equal(app.voice.state(), null);
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), null);
    assert(!window.document.documentElement.classList.contains('markdown-up-voice'));
});


test('MarkdownUp, media session', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const mediaSession = new MockMediaSession();
    Object.defineProperty(window.navigator, 'mediaSession', {'value': mediaSession});
    window.MediaMetadata = MockMediaMetadata;
    const [app] = testVoiceApp(window, {'markdownText': `\
# The Title

Hello there.

## Section Two

Goodbye. So long.
`});
    await app.render();
    const scrolls = voiceScrolls(window);

    // The media controls are the voice playback's - there's no playback
    assert.deepEqual(
        Object.keys(mediaSession.handlers),
        ['play', 'pause', 'stop', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'seekto']
    );
    assert.equal(mediaSession.metadata, null);
    assert.equal(mediaSession.playbackState, 'none');
    assert.deepEqual(mediaSession.positions, []);

    // Read the page aloud - the title is the page's (its first section's too)
    menuItem(window, 'Read aloud').click();
    assert.equal(window.document.title, 'The Title');
    assert(mediaSession.metadata instanceof MockMediaMetadata);
    assert.deepEqual({...mediaSession.metadata}, {'title': 'The Title'});
    assert.equal(mediaSession.playbackState, 'playing');
    assert.deepEqual(mediaSession.positions, [{'position': 0, 'duration': 48 / 14, 'playbackRate': 1}]);
    await flushTasks();

    // An unchanged title isn't set again
    const {metadata} = mediaSession;
    app.updateMediaSession();
    assert.equal(mediaSession.metadata, metadata);

    // Pause and play
    mediaSession.handlers.pause();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': false});
    assert.equal(mediaSession.playbackState, 'paused');
    mediaSession.handlers.play();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.equal(mediaSession.playbackState, 'playing');
    assert.equal(mediaSession.metadata, metadata);

    // The next track is the next section - the title is the section's, with the page's, and the page scrolls to it
    mediaSession.handlers.nexttrack();
    assert.equal(app.voice.playback.run.position, 2);
    assert.deepEqual({...mediaSession.metadata}, {'title': 'Section Two', 'artist': 'The Title'});
    assert.deepEqual(scrolls, ['section-two']);
    const charsPerSecond = app.voice.charsPerSecond();
    assert.deepEqual(
        mediaSession.positions[mediaSession.positions.length - 1],
        {'position': 21 / charsPerSecond, 'duration': 48 / charsPerSecond, 'playbackRate': 1}
    );

    // Seek - within the section, the title is unchanged
    const metadataSection = mediaSession.metadata;
    mediaSession.handlers.seekto({'seekTime': 45 / charsPerSecond});
    assert.equal(app.voice.playback.run.position, 4);
    assert.equal(mediaSession.metadata, metadataSection);
    assert.deepEqual(scrolls, ['section-two']);
    assert.deepEqual(
        mediaSession.positions[mediaSession.positions.length - 1],
        {'position': 40 / charsPerSecond, 'duration': 48 / charsPerSecond, 'playbackRate': 1}
    );

    // A section that's no longer in the page has no title
    const {pageElements} = app;
    app.pageElements = null;
    app.updateMediaSession();
    assert.deepEqual({...mediaSession.metadata}, {'title': 'The Title'});
    app.pageElements = pageElements;

    // The previous track is the section's start, or the previous section
    mediaSession.handlers.previoustrack();
    assert.equal(app.voice.playback.run.position, 2);
    assert.deepEqual({...mediaSession.metadata}, {'title': 'Section Two', 'artist': 'The Title'});
    mediaSession.handlers.previoustrack();
    assert.equal(app.voice.playback.run.position, 0);
    assert.deepEqual({...mediaSession.metadata}, {'title': 'The Title'});
    assert.deepEqual(scrolls, ['section-two', 'section-two', [0, 0]]);
    assert.equal(mediaSession.positions[mediaSession.positions.length - 1].position, 0);

    // Seek forward and backward are the next and previous sentence
    mediaSession.handlers.seekforward();
    assert.equal(app.voice.playback.run.position, 1);
    mediaSession.handlers.seekbackward();
    assert.equal(app.voice.playback.run.position, 0);
    assert.equal(mediaSession.positions[mediaSession.positions.length - 1].position, 0);

    // Stop closes the playback
    mediaSession.handlers.stop();
    assert.equal(app.voice.state(), null);
    assert.equal(mediaSession.metadata, null);
    assert.equal(mediaSession.playbackState, 'none');
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), null);

    // The media controls do nothing without a playback
    const positionCount = mediaSession.positions.length;
    mediaSession.handlers.play();
    mediaSession.handlers.nexttrack();
    mediaSession.handlers.seekto({'seekTime': 1});
    assert.equal(app.voice.state(), null);
    assert.equal(mediaSession.positions.length, positionCount);

    // A script's voice playback - the title is the page's, and its text's end isn't known until it's final
    const scriptOptions = app.createScriptOptions();
    scriptOptions.voice.speak('# Section Two\n\nHello. Goodbye.', false, 'key1');
    assert.deepEqual({...mediaSession.metadata}, {'title': 'The Title'});
    assert.equal(mediaSession.playbackState, 'playing');
    assert.deepEqual(
        mediaSession.positions[mediaSession.positions.length - 1],
        {'position': 0, 'duration': Infinity, 'playbackRate': 1}
    );
    mediaSession.handlers.pause();
    assert.deepEqual(scriptOptions.voice.state(), {'key': 'key1', 'playing': false});
    assert.equal(mediaSession.playbackState, 'paused');
    scriptOptions.voice.close();
    assert.equal(mediaSession.playbackState, 'none');
    await flushTasks();
});


test('MarkdownUp, media session unsupported action', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const mediaSession = new MockMediaSession(['stop', 'seekto']);
    Object.defineProperty(window.navigator, 'mediaSession', {'value': mediaSession});
    window.MediaMetadata = MockMediaMetadata;
    const [app] = testVoiceApp(window, {'markdownText': '# The Title\n\nHello there.'});
    await app.render();

    // The media controls have the actions that the browser has
    assert.deepEqual(Object.keys(mediaSession.handlers), ['play', 'pause', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward']);
    menuItem(window, 'Read aloud').click();
    assert.equal(mediaSession.playbackState, 'playing');
    mediaSession.handlers.pause();
    assert.equal(mediaSession.playbackState, 'paused');
    app.voice.close();
    await flushTasks();
});


test('MarkdownUp, read aloud nothing', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const [app, picovox] = testVoiceApp(window, {'markdownText': '~~~\ncode block\n~~~\n'});
    await app.render();

    // Click the read aloud menu item - the page has nothing to read, so the menu just closes
    menuItem(window, 'Read aloud').click();
    await flushTasks();
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{}');
    assert.equal(window.document.querySelector('.menu'), null);
    assert.equal(app.voice.state(), null);
    assert.equal(app.voice.audioContext, null);
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), null);
    assert.deepEqual(picovox.calls, []);
});


test('MarkdownUp, read aloud before PicoVox loads', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#view=markdown';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const [app, picovox] = testVoiceApp(window, {'markdownText': '# The Title\n\nHello *there*.'});
    let loadResolve;
    app.voice.loadFn = () => new Promise((resolve) => {
        loadResolve = resolve;
    });
    await app.render();
    assert(window.document.body.innerHTML.endsWith('<div class="markdown"># The Title\n\nHello *there*.</div>'));

    // Click the read aloud menu item
    menuItem(window, 'Read aloud').click();
    await flushTasks();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});

    // The voice can't be changed until PicoVox loads
    const bar = window.document.getElementById('markdownUpVoiceDefault');
    assert.equal(voiceButtons(bar).Voice.textContent, 'Michael');
    voiceButtons(bar).Voice.click();
    assert.equal(voiceButtons(bar).Voice.textContent, 'Michael');
    assert.equal(window.localStorage.getItem('MarkdownUp'), null);

    // PicoVox loads - the Markdown text view's text is read aloud as Markdown
    loadResolve(picovox);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['The Title', 'Hello there.']);
    voiceButtons(bar).Voice.click();
    assert.equal(voiceButtons(bar).Voice.textContent, 'Sarah');
    app.voice.close();
    await flushTasks();
});


test('MarkdownUp, voice script', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUp', '{"voice": "james", "voiceRate": 1.5}');
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const [app, picovox] = testVoiceApp(window, {'markdownText': `\
# The Title

~~~ markdown-script
if !systemGlobalGet('vPage'):
    voiceSpeak('Hello there. More te', false, 'key1')
endif
markdownPrint('State: ' + jsonStringify(voiceState()))
~~~
`});
    await app.render();
    await flushTasks();
    assert(window.document.body.innerHTML.includes('<p>State: {"key":"key1","playing":true}</p>'));
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), window.document.body.firstChild);
    assert.deepEqual(app.voice.state(), {'key': 'key1', 'playing': true});
    assert.deepEqual(picovox.calls, [
        ['Hello there.', {'voice': 'james', 'rate': 1.5, 'seed': 1000, 'pause': 0, 'sampleRate': 24000}]
    ]);

    // Setting the same text does nothing
    const scriptOptions = app.createScriptOptions();
    const {sentences} = app.voice.playback;
    scriptOptions.voice.setText('Hello there. More te', false);
    assert.equal(app.voice.playback.sentences, sentences);

    // The text grows
    scriptOptions.voice.setText('Hello there. More text. And mo', false);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['Hello there.', 'More text.']);
    scriptOptions.voice.setText('Hello there. More text. And mo', true);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['Hello there.', 'More text.', 'And mo']);

    // Moving a script's voice playback doesn't scroll the page
    const scrolls = voiceScrolls(window);
    voiceButtons(window.document.getElementById('markdownUpVoiceDefault')).Rewind.click();
    assert.equal(app.voice.playback.run.position, 0);
    assert.deepEqual(scrolls, []);
    await flushTasks();
    picovox.calls.splice(3);

    // A script's voice playback continues on a new page
    window.location.hash = '#var.vPage=2';
    await app.render();
    await flushTasks();
    assert.deepEqual(app.voice.state(), {'key': 'key1', 'playing': true});
    assert.equal(picovox.calls.length, 3);

    // Reading the page aloud replaces the script's voice playback
    menuItem(window, 'Read aloud').click();
    await flushTasks();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.equal(scriptOptions.voice.state(), null);
    assert.deepEqual(picovox.calls.slice(3).map(([text]) => text), ['The Title', 'State: {"key":"key1","playing":true}']);

    // A script's voice playback replaces the page read aloud
    scriptOptions.voice.speak('Bye.', true, null);
    assert.deepEqual(scriptOptions.voice.state(), {'key': null, 'playing': true});
    scriptOptions.voice.close();
    assert.equal(scriptOptions.voice.state(), null);
    assert.equal(app.voice.state(), null);
    scriptOptions.voice.setText('Bye bye.', true);
    assert.equal(app.voice.state(), null);
    await flushTasks();
});


test('MarkdownUp, voice playback bar page element', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // Patch window.setTimeout and window.clearTimeout
    const windowTimeout = {};
    window.setTimeout = (callback) => {
        windowTimeout.callback = callback;
        return 1;
    };
    window.clearTimeout = () => null;

    window.location.hash = '#';
    const [app] = testVoiceApp(window, {
        'menu': false,
        'markdownText': `\
~~~ markdown-script
function main(count):
    markdownPrint('Count ' + count)
    elementModelRender({'html': 'div', 'attr': {'id': 'markdownUpVoice'}})
    windowSetTimeout(systemPartial(main, count + 1), 1000)
endfunction

markdownPrint('# Title')
windowSetTimeout(systemPartial(main, 1), 1000)
~~~
`
    });
    await app.render();
    assert.equal(
        window.document.body.innerHTML,
        '<div id="_top" style="display=none; position: absolute; top: 0;"></div><h1 id="title">Title</h1>'
    );

    // Start a voice playback - the page has no voice playback bar element, so the bar is rendered in its own element
    const scriptOptions = app.createScriptOptions();
    scriptOptions.voice.speak('Hello.', true, null);
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), window.document.body.firstChild);
    assert.equal(window.document.querySelectorAll('.voice').length, 1);

    // The page renders its voice playback bar element - the bar is rendered in it
    await windowTimeout.callback();
    assert.deepEqual(voiceElementsParagraphs(app.pageElements), [{'text': 'Count 1', 'section': false}]);
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), null);
    let pageBar = window.document.getElementById('markdownUpVoice');
    assert.equal(pageBar, window.document.body.lastChild);
    assert.equal(window.document.querySelectorAll('.voice').length, 1);
    assert.equal(pageBar.firstChild.className, 'voice');

    // The page renders again
    await windowTimeout.callback();
    assert.notEqual(window.document.getElementById('markdownUpVoice'), pageBar);
    pageBar = window.document.getElementById('markdownUpVoice');
    assert.equal(pageBar.firstChild.className, 'voice');

    // Close the voice playback - the page's voice playback bar element is cleared
    voiceButtons(pageBar).Close.click();
    assert.equal(app.voice.state(), null);
    assert.equal(pageBar.firstChild, null);
    app.renderVoice();
    assert.equal(pageBar.firstChild, null);
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), null);
    await flushTasks();
});


test('MarkdownUp, voice playback bar document reset', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // Patch window.setTimeout and window.clearTimeout
    const windowTimeout = {};
    window.setTimeout = (callback) => {
        windowTimeout.callback = callback;
        return 1;
    };
    window.clearTimeout = () => null;

    window.location.hash = '#';
    const [app] = testVoiceApp(window, {
        'menu': false,
        'markdownText': `\
~~~ markdown-script
function main(count):
    markdownPrint('Hello ' + count)
    windowSetTimeout(systemPartial(main, count + 1), 1000)
    documentSetReset(if(count <= 2, 'resetID', 'unknownID'))
endfunction

elementModelRender({'html': 'div', 'attr': {'id': 'resetID'}})
main(1)
~~~
`
    });
    await app.render();
    const {body} = window.document;
    assert(body.innerHTML.endsWith('<div id="resetID"></div><p>Hello 1</p>'));

    // Start a voice playback - the voice playback bar's own element is the body's first element
    app.createScriptOptions().voice.speak('Hello.', true, null);
    await flushTasks();
    const bar = window.document.getElementById('markdownUpVoiceDefault');
    const barVoice = bar.firstChild;
    assert.equal(bar, body.firstChild);
    assert.equal(barVoice.className, 'voice');

    // The page renders below its reset element - the voice playback bar is left in place
    await windowTimeout.callback();
    assert(body.innerHTML.endsWith('<div id="resetID"></div><p>Hello 2</p>'));
    assert.equal(body.firstChild, bar);
    assert.equal(bar.firstChild, barVoice);

    // The reset ID is unknown, so the page's elements are all removed - the voice playback bar is still left in place
    await windowTimeout.callback();
    assert.equal(body.children.length, 2);
    assert.equal(body.lastChild.outerHTML, '<p>Hello 3</p>');
    assert.equal(body.firstChild, bar);
    assert.equal(bar.firstChild, barVoice);
    app.voice.close();
    assert.equal(body.children.length, 1);
    await flushTasks();
});


test('MarkdownUp, voice script new document', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.fetch = (url) => Promise.resolve({'ok': true, 'text': () => Promise.resolve(`# Document ${url}`)});
    window.location.hash = '#url=one.md';
    const [app] = testVoiceApp(window);
    await app.render();
    assert(window.document.body.innerHTML.endsWith('Document one.md</h1>'));

    // A script's voice playback continues on a new page of the document
    app.createScriptOptions().voice.speak('Hello.', true, 'key1');
    window.location.hash = '#url=one.md&var.vPage=2';
    await app.render();
    assert.deepEqual(app.voice.state(), {'key': 'key1', 'playing': true});
    assert.notEqual(window.document.getElementById('markdownUpVoiceDefault'), null);

    // A new document ends it
    window.location.hash = '#url=two.md&var.vPage=2';
    await app.render();
    assert(window.document.body.innerHTML.endsWith('Document two.md</h1>'));
    assert.equal(app.voice.state(), null);
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), null);
    await flushTasks();
});


test('MarkdownUp, page elements document reset', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // Patch window.setTimeout and window.clearTimeout
    const windowTimeout = {};
    window.setTimeout = (callback) => {
        windowTimeout.callback = callback;
        return 1;
    };
    window.clearTimeout = () => null;

    window.location.hash = '#';
    const app = new MarkdownUp(window, {
        'menu': false,
        'markdownText': `\
Intro

~~~ markdown-script
function main(count):
    markdownPrint('Hello ' + count)
    windowSetTimeout(systemPartial(main, count + 1), 1000)
    documentSetReset(if(count <= 2, 'resetID', 'unknownID'))
endfunction

markdownPrint('# Title')
elementModelRender({'html': 'div', 'attr': {'id': 'resetID'}})
main(1)
~~~
`
    });
    await app.render();
    assert.deepEqual(voiceElementsParagraphs(app.pageElements).map(({text}) => text), ['Intro', 'Title', 'Hello 1']);

    // Call the timeout callback - the page elements are reset
    await windowTimeout.callback();
    assert.deepEqual(voiceElementsParagraphs(app.pageElements).map(({text}) => text), ['Intro', 'Title', 'Hello 2']);

    // Call the timeout callback - the reset ID is unknown, so there are no page elements after the reset
    await windowTimeout.callback();
    assert.equal(window.document.body.innerHTML, '<p>Hello 3</p>');
    assert.deepEqual(voiceElementsParagraphs(app.pageElements).map(({text}) => text), ['Hello 3']);
});


test('MarkdownUp, voice lines', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    const [app, picovox] = testVoiceApp(window, {'markdownText': `\
~~~ markdown-script
voiceLoad()
voiceSay('Go for ignition.', 'james', 'angry')
markdownPrint('Ready: ' + voiceReady())
markdownPrint('State: ' + jsonStringify(voiceState()))
~~~
`});
    await app.render();
    await flushTasks();

    // The line is said - it isn't a voice playback, so there's no voice playback bar
    const audioContext = app.voice.lineAudioContext;
    assert.deepEqual(audioContext.calls, ['resume', 'resume']);
    assert.deepEqual(picovox.calls, [
        ['Go for ignition.', {'voice': 'james', 'style': 'angry', 'rate': 1, 'seed': 1000, 'pause': 0, 'sampleRate': 24000}]
    ]);
    assert(window.document.body.innerHTML.endsWith('<p>Ready: true\nState: null</p>'));
    assert.equal(app.voice.state(), null);
    assert.equal(window.document.getElementById('markdownUpVoiceDefault'), null);
    assert.equal(app.voice.lines.size, 1);
    assert.deepEqual(audioContext.sources.map((source) => source.stopped), [false]);

    // Rendering the page anew stops its lines (and the page says its line again)
    await app.render(true);
    await flushTasks();
    assert.deepEqual(audioContext.sources.map((source) => source.stopped), [true, false]);
    assert.equal(app.voice.lines.size, 1);

    // The script library's voiceClose stops the lines
    app.createScriptOptions().voice.close();
    assert.deepEqual(audioContext.sources.map((source) => source.stopped), [true, true]);
    assert.equal(app.voice.lines.size, 0);
});


//
// Contents drawer
//


// The contents drawer test Markdown - its sections are "the-title", "section-two", and "section-three"
const contentsMarkdown = `\
[Home](#home)

# The Title

Hello there.

## Section Two

Goodbye.

### Section Three

The end.
`;


// The contents drawer test Markdown's sections
const contentsSections = [
    {'level': 0, 'text': 'The Title', 'id': 'the-title'},
    {'level': 1, 'text': 'Section Two', 'id': 'section-two'},
    {'level': 2, 'text': 'Section Three', 'id': 'section-three'}
];


// Helper function to create the contents drawer elements
function contentsElements(sections) {
    return [
        {'html': 'div', 'attr': {'class': 'contents-backdrop'}},
        {
            'html': 'nav',
            'attr': {'class': 'contents', 'aria-label': 'Contents'},
            'elem': [
                {
                    'html': 'div',
                    'attr': {'class': 'contents-header'},
                    'elem': [
                        iconElements('M3,5 L5,5 M8,5 L21,5 M7,12 L9,12 M12,12 L21,12 M7,19 L9,19 M12,19 L21,19'),
                        {'html': 'span', 'attr': {'class': 'contents-title'}, 'elem': {'text': 'Contents'}},
                        {
                            'html': 'button',
                            'attr': {'type': 'button', 'class': 'contents-close', 'aria-label': 'Close contents'},
                            'elem': iconElements('M7,7 L17,17 M17,7 L7,17')
                        }
                    ]
                },
                sections.map(({level, text, id, read = true, reading = null}) => {
                    let readLabel = `Read aloud from "${text}"`;
                    let readPath = 'M9,6 L18,12 L9,18 Z';
                    if (reading === 'playing') {
                        readLabel = 'Pause reading aloud';
                        readPath = 'M8,6 H11 V18 H8 Z M13,6 H16 V18 H13 Z';
                    } else if (reading === 'paused') {
                        readLabel = 'Resume reading aloud';
                    }
                    return {
                        'html': 'div',
                        'attr': {'class': `contents-item contents-level-${level}${reading !== null ? ' contents-reading' : ''}`},
                        'elem': [
                            {'html': 'a', 'attr': {'class': 'contents-link', 'href': `#${id}`}, 'elem': {'text': text}},
                            !read ? null : {
                                'html': 'button',
                                'attr': {'type': 'button', 'class': 'contents-read', 'aria-label': readLabel},
                                'elem': iconElements(readPath, 14, true)
                            }
                        ]
                    };
                })
            ]
        }
    ];
}


// Helper function to get the contents drawer's links - each [text, href, aria-current]
function contentsLinks(window) {
    return Array.from(window.document.querySelectorAll('#markdownUpContents .contents-link')).map(
        (link) => [link.textContent, link.getAttribute('href'), link.getAttribute('aria-current')]
    );
}


// Helper function to set the page's header positions (the top of each header's bounding rectangle, by ID)
function setHeaderTops(window, tops) {
    for (const [id, top] of Object.entries(tops)) {
        window.document.getElementById(id).getBoundingClientRect = () => ({top});
    }
}


test('MarkdownUp, contents', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': contentsMarkdown});
    await app.render();
    assert.deepEqual(
        deleteElementCallbacks(app.burgerElements())[0],
        [menuBurgerElements({'menu': true}), menuElements({'contents': false})]
    );
    assert.equal(menuItem(window, 'Contents').getAttribute('aria-checked'), 'false');
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert(!window.document.documentElement.classList.contains('markdown-up-contents'));

    // Scrolling the page does nothing while the drawer is closed
    window.dispatchEvent(new window.Event('scroll'));

    // Click the contents menu item - the drawer opens and the menu closes
    menuItem(window, 'Contents').click();
    await flushPromises();
    assert.equal(window.localStorage.getItem('MarkdownUpDirs'), '[{"dir":"https://github.com/craigahobbs/","contents":true}]');
    assert.equal(window.document.querySelector('.menu'), null);
    const contents = window.document.getElementById('markdownUpContents');
    assert.equal(contents, window.document.body.firstChild);
    assert(window.document.documentElement.classList.contains('markdown-up-contents'));
    assert.deepEqual(deleteElementCallbacks(app.contentsElements(app.contentsSections(), null, false)), contentsElements(contentsSections));

    // The current section is the last section whose header is scrolled above the top quarter of the window
    assert.deepEqual(contentsLinks(window), [
        ['The Title', '#the-title', null],
        ['Section Two', '#section-two', null],
        ['Section Three', '#section-three', 'location']
    ]);
    setHeaderTops(window, {'the-title': -100, 'section-two': 100, 'section-three': 600});
    window.dispatchEvent(new window.Event('scroll'));
    assert.deepEqual(contentsLinks(window), [
        ['The Title', '#the-title', null],
        ['Section Two', '#section-two', 'location'],
        ['Section Three', '#section-three', null]
    ]);
    setHeaderTops(window, {'the-title': 600, 'section-two': 700, 'section-three': 800});
    window.dispatchEvent(new window.Event('scroll'));
    assert.deepEqual(contentsLinks(window), [
        ['The Title', '#the-title', null],
        ['Section Two', '#section-two', null],
        ['Section Three', '#section-three', null]
    ]);

    // Rendering the page again leaves the drawer in place - unchanged, it isn't rendered again
    const contentsNav = contents.firstChild;
    await app.render(true);
    assert.equal(window.document.getElementById('markdownUpContents'), contents);
    assert.equal(window.document.body.firstChild, contents);
    assert.equal(contents.firstChild, contentsNav);

    // The drawer is left as it is while the page renders
    const rendered = app.render(true);
    assert.equal(app.pageElements, null);
    app.renderContents();
    assert.equal(window.document.getElementById('markdownUpContents'), contents);
    await rendered;
    assert.equal(window.document.getElementById('markdownUpContents'), contents);
    assert.equal(contents.firstChild, contentsNav);
    assert(window.document.body.innerHTML.endsWith('<p>The end.</p>'));
    assert.equal(window.document.querySelectorAll('.menu-burger').length, 1);

    // The contents menu item closes the drawer
    window.document.querySelector('.menu-button').click();
    await flushPromises();
    assert.equal(menuItem(window, 'Contents').getAttribute('aria-checked'), 'true');
    menuItem(window, 'Contents').click();
    await flushPromises();
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{}');
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert(!window.document.documentElement.classList.contains('markdown-up-contents'));
    assert(window.document.body.innerHTML.endsWith('<p>The end.</p>'));
});


test('MarkdownUp, contents close', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});

    // A narrow window - the drawer opens over the page
    window.matchMedia = () => ({'matches': false});
    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": "https://github.com/craigahobbs/", "contents": true}]');
    const app = new MarkdownUp(window, {'markdownText': contentsMarkdown});
    const open = () => {
        app.dirStateSet('contents', true);
        app.renderContents();
        return window.document.getElementById('markdownUpContents');
    };
    await app.render();
    assert.notEqual(window.document.getElementById('markdownUpContents'), null);

    // The close button closes the drawer (without rendering the page)
    const bodyLast = window.document.body.lastChild;
    window.document.querySelector('.contents-close').click();
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert.equal(window.localStorage.getItem('MarkdownUpDirs'), '[{"dir":"https://github.com/craigahobbs/","contents":false}]');
    assert.equal(window.document.body.lastChild, bodyLast);

    // A click on the backdrop closes the drawer
    open().querySelector('.contents-backdrop').click();
    assert.equal(window.document.getElementById('markdownUpContents'), null);

    // The escape key closes the drawer if it has the focus
    let contents = open();
    window.document.body.focus();
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'Escape'}));
    assert.equal(window.document.getElementById('markdownUpContents'), contents);
    contents.querySelector('.contents-link').focus();
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'a'}));
    assert.equal(window.document.getElementById('markdownUpContents'), contents);
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'Escape'}));
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    window.dispatchEvent(new window.KeyboardEvent('keydown', {'key': 'Escape'}));

    // Navigating to a section closes the drawer over the page
    open().querySelector('.contents-link').click();
    assert.notEqual(window.document.getElementById('markdownUpContents'), null);
    await flushPromises();
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert.equal(window.location.hash, '#the-title');

    // Navigating to a section leaves the drawer pinned beside the page
    const queries = [];
    window.matchMedia = (query) => {
        queries.push(query);
        return {'matches': true};
    };
    contents = open();
    contents.querySelectorAll('.contents-link')[1].click();
    await flushPromises();
    assert.equal(window.document.getElementById('markdownUpContents'), contents);
    assert.equal(window.location.hash, '#section-two');
    assert.deepEqual(Array.from(new Set(queries)), ['(min-width: 640px)']);

    // The Markdown source view has no sections, so it has no drawer - it's back on a page with sections
    window.location.hash = '#view=markdown';
    await app.render();
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert(!window.document.documentElement.classList.contains('markdown-up-contents'));
    assert.equal(window.localStorage.getItem('MarkdownUpDirs'), '[{"dir":"https://github.com/craigahobbs/","contents":true}]');
    assert.notEqual(window.document.querySelector('.markdown'), null);
    window.location.hash = '#';
    await app.render();
    assert.notEqual(window.document.getElementById('markdownUpContents'), null);
});


test('MarkdownUp, contents page place', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    const app = new MarkdownUp(window, {'markdownText': contentsMarkdown});
    await app.render();
    const scrolls = [];
    window.scrollBy = (...args) => {
        scrolls.push(args);
    };

    // The page has no place before it's laid out
    assert.equal(app.pagePlace(), null);

    // The page's place is its first element (the innermost one) that's at or below the top of the window - the menu
    // burger is fixed, and the title is above the window. Its top depends on the page's width (the drawer is pinned).
    const {classList} = window.document.documentElement;
    const tops = {'closed': -5, 'open': -45};
    const placeRect = () => {
        const top = tops[classList.contains('markdown-up-contents') ? 'open' : 'closed'];
        return {top, 'bottom': top + 60};
    };
    const burger = window.document.querySelector('.menu-burger');
    const paragraph = window.document.querySelector('h2 + p');
    const span = window.document.createElement('span');
    paragraph.append(span);
    burger.getBoundingClientRect = () => ({'top': 8, 'bottom': 44});
    window.document.getElementById('the-title').getBoundingClientRect = () => ({'top': -500, 'bottom': -470});
    paragraph.getBoundingClientRect = placeRect;
    span.getBoundingClientRect = placeRect;
    window.getComputedStyle = (element) => ({'position': element === burger ? 'fixed' : 'static'});
    assert.deepEqual(app.pagePlace(), [span, -5]);

    // Opening the drawer keeps the page's place
    app.dirStateSet('contents', true);
    app.renderContents();
    assert(classList.contains('markdown-up-contents'));
    assert.deepEqual(scrolls, [[0, -40]]);

    // Rendering the open drawer again doesn't scroll the page
    app.renderContents();
    assert.deepEqual(scrolls, [[0, -40]]);

    // Closing the drawer keeps the page's place
    window.document.querySelector('.contents-close').click();
    assert(!classList.contains('markdown-up-contents'));
    assert.deepEqual(scrolls, [[0, -40], [0, 40]]);

    // The page isn't scrolled if its place doesn't move (the drawer is over the page)
    tops.open = -5;
    app.dirStateSet('contents', true);
    app.renderContents();
    assert(classList.contains('markdown-up-contents'));
    assert.deepEqual(scrolls, [[0, -40], [0, 40]]);
});


test('MarkdownUp, contents navigate', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#var.vPage=2';
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": "https://github.com/craigahobbs/", "contents": true}]');
    window.matchMedia = () => ({'matches': true});
    const scrolls = voiceScrolls(window);
    const [app] = testVoiceApp(window, {'markdownText': '## One\n\nHello'});
    await app.render();

    // The page's sections - a Markdown header (its ID is the page's URL hash for the header), a header with an ID
    // that's set by an application, and a header that's not in the page
    const results = window.document.createElement('h2');
    results.id = 'results';
    window.document.body.append(results);
    app.pageElements = [
        {'html': 'h2', 'attr': {'id': 'var.vPage=2&one'}, 'elem': {'text': 'One'}},
        {'html': 'h2', 'attr': {'id': 'results'}, 'elem': {'text': 'Results'}},
        {'html': 'h2', 'attr': {'id': 'missing'}, 'elem': {'text': 'Missing'}},
        {'html': 'h2', 'attr': {'id': 'a=b'}, 'elem': {'text': 'Equals'}}
    ];
    app.renderContents();
    const contents = window.document.getElementById('markdownUpContents');
    let clickPrevented = null;
    window.document.addEventListener('click', (event) => {
        clickPrevented = event.defaultPrevented;
    });
    const linkClick = (text) => {
        Array.from(contents.querySelectorAll('.contents-link')).find((elem) => elem.textContent === text).click();
        return clickPrevented;
    };

    // An application's header is scrolled to - navigating to it would change the page's hash parameters
    assert.equal(linkClick('Results'), true);
    assert.deepEqual(scrolls, ['results']);
    assert.equal(window.location.hash, '#var.vPage=2');

    // A header that's not in the page isn't scrolled to
    assert.equal(linkClick('Missing'), true);
    assert.equal(linkClick('Equals'), true);
    assert.deepEqual(scrolls, ['results']);
    assert.equal(window.location.hash, '#var.vPage=2');

    // Reading aloud from an application's header scrolls to it (and the drawer scrolls to its section)
    contents.querySelector('[aria-label=\'Read aloud from "Results"\']').click();
    assert.equal(app.voice.playback.position, 1);
    assert.deepEqual(scrolls, ['results', '', 'results']);
    assert.equal(window.location.hash, '#var.vPage=2');
    app.voice.close();

    // A Markdown header is navigated to
    assert.equal(linkClick('One'), false);
    await flushTasks();
    assert.deepEqual(scrolls, ['results', '', 'results']);
    assert.equal(window.location.hash, '#var.vPage=2&one');
    assert.equal(window.document.getElementById('markdownUpContents'), contents);
});


test('MarkdownUp, contents focus', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": "https://github.com/craigahobbs/", "contents": true}]');
    const app = new MarkdownUp(window, {'markdownText': contentsMarkdown});
    await app.render();
    const contents = window.document.getElementById('markdownUpContents');

    // The drawer changes (the page has fewer sections) - the keyboard focus stays in the drawer
    const links = contents.querySelectorAll('.contents-link');
    links[links.length - 1].focus();
    app.pageElements = [{'html': 'h2', 'attr': {'id': 'one'}, 'elem': {'text': 'One'}}];
    app.renderContents();
    assert.deepEqual(contentsLinks(window), [['One', '#one', null]]);
    assert.equal(window.document.activeElement, contents.querySelector('.contents-close'));

    // The drawer changes without the keyboard focus - the focus is left where it is
    window.document.activeElement.blur();
    app.pageElements = [{'html': 'h2', 'attr': {'id': 'two'}, 'elem': {'text': 'Two'}}];
    app.renderContents();
    assert.deepEqual(contentsLinks(window), [['Two', '#two', null]]);
    assert.equal(window.document.activeElement, window.document.body);
});


test('MarkdownUp, contents window width', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    let pinned = true;
    window.matchMedia = () => ({'matches': pinned});
    const app = new MarkdownUp(window, {'markdownText': `\
~~~ markdown-script
function main():
    markdownPrint('# Title', '', 'Width: ' + windowWidth())
endfunction

windowSetResize(main)
main()
~~~
`});
    await app.render();
    assert(window.document.body.innerHTML.endsWith('<p>Width: 1024</p>'));
    assert.equal(app.createScriptOptions().windowWidthFn(), 1024);

    // Opening the pinned drawer narrows the page - the application's window resize handler is called
    app.dirStateSet('contents', true);
    app.renderContentsResize();
    await flushPromises();
    assert.notEqual(window.document.getElementById('markdownUpContents'), null);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 724</p>'));
    assert.equal(app.createScriptOptions().windowWidthFn(), 724);

    // Closing the pinned drawer widens the page
    window.document.querySelector('.contents-close').click();
    await flushPromises();
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 1024</p>'));

    // The drawer over the page doesn't change the page's width
    pinned = false;
    app.dirStateSet('contents', true);
    app.renderContentsResize();
    await flushPromises();
    assert.notEqual(window.document.getElementById('markdownUpContents'), null);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 1024</p>'));
    assert.equal(app.createScriptOptions().windowWidthFn(), 1024);
});


test('MarkdownUp, contents window width, no resize handler', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#subtitle';
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": "https://github.com/craigahobbs/", "contents": true}]');
    window.matchMedia = () => ({'matches': true});
    const scrolls = voiceScrolls(window);
    const app = new MarkdownUp(window, {'markdownText': `\
~~~ markdown-script
if !systemGlobalGet('vPage'):
    markdownPrint('# Title', '', '## Subtitle', '')
endif
markdownPrint('Width: ' + windowWidth())
~~~
`});

    // The page's sections aren't known until it's rendered, so it's rendered before the pinned drawer opens - as it
    // used the window's width (and has no window resize handler), it's rendered again for its width
    await app.render();
    assert.equal(app.runtimeCount, 2);
    assert.notEqual(window.document.getElementById('markdownUpContents'), null);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 724</p>'));
    assert.deepEqual(scrolls, []);
    assert.equal(window.location.hash, '#subtitle');

    // A page with no sections closes the drawer - it's rendered again for its width
    window.location.hash = '#var.vPage=2';
    await app.render();
    assert.equal(app.runtimeCount, 4);
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 1024</p>'));

    // A page with sections again
    window.location.hash = '#';
    await app.render();
    assert.equal(app.runtimeCount, 6);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 724</p>'));

    // A forced render with the drawer open is rendered once
    await app.render(true);
    assert.equal(app.runtimeCount, 7);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 724</p>'));

    // Closing the drawer renders the page again for its width
    window.document.querySelector('.contents-close').click();
    await flushPromises();
    assert.equal(app.runtimeCount, 8);
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 1024</p>'));
});


test('MarkdownUp, contents window width, sections by width, resize handler', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": "https://github.com/craigahobbs/", "contents": true}]');
    window.matchMedia = () => ({'matches': true});
    const app = new MarkdownUp(window, {'markdownText': `\
~~~ markdown-script
function main():
    if windowWidth() > 1000:
        markdownPrint('# Title', '')
    endif
    markdownPrint('Width: ' + windowWidth())
endfunction

windowSetResize(main)
main()
~~~
`});

    // The page has sections only at its full width - its window resize handler is called only once
    await app.render();
    await flushPromises();
    assert.equal(app.runtimeCount, 1);
    assert.equal(app.pageResizing, false);
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 724</p>'));
});


// Helper function to get the page's header IDs
function headerIds(window) {
    return Array.from(window.document.querySelectorAll('h1, h2, h3')).map((header) => header.id);
}


test('MarkdownUp, header IDs, update', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    const app = new MarkdownUp(window, {'markdownText': `\
~~~ markdown-script
function main():
    markdownPrint('# Title', '', '## Sub', '', '## Sub')
endfunction

windowSetResize(main)
main()
~~~
`});
    await app.render();
    assert.deepEqual(headerIds(window), ['title', 'sub', 'sub2']);

    // An update replaces the page - its headers have the same IDs
    await app.runtimeWindowResize();
    assert.deepEqual(headerIds(window), ['title', 'sub', 'sub2']);
    await app.runtimeWindowResize();
    assert.deepEqual(headerIds(window), ['title', 'sub', 'sub2']);
});


test('MarkdownUp, header IDs, update document reset', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#var.vX=1';
    const app = new MarkdownUp(window, {'markdownText': `\
~~~ markdown-script
function update():
    systemGlobalSet('count', count + 1)
    if count == 1:
        documentSetReset('reset')
    endif
    markdownPrint('## Early')
    elementModelRender([ \
        {'svg': 'svg'}, \
        {'html': 'p', 'attr': {'class': 'note'}, 'elem': {'text': 'Note'}}, \
        {'html': 'h3', 'attr': {'id': 'script'}, 'elem': {'text': 'Script'}} \
    ])
    markdownPrint('## Early', '', '## Title')
endfunction

count = 0
windowSetResize(update)
markdownPrint('# Title')
elementModelRender({'html': 'div', 'attr': {'id': 'reset'}})
markdownPrint('## Early')
~~~
`});
    await app.render();
    assert.deepEqual(headerIds(window), ['var.vX=1&title', 'var.vX=1&early']);

    // An update replaces the part of the page after the document reset element - its headers' IDs are unique among
    // those of the part that remains
    await app.runtimeWindowResize();
    assert.deepEqual(headerIds(window), ['var.vX=1&title', 'var.vX=1&early', 'script', 'var.vX=1&early2', 'var.vX=1&title2']);

    // An update replaces the page
    await app.runtimeWindowResize();
    assert.deepEqual(headerIds(window), ['var.vX=1&early', 'script', 'var.vX=1&early2', 'var.vX=1&title']);
    await app.runtimeWindowResize();
    assert.deepEqual(headerIds(window), ['var.vX=1&early', 'script', 'var.vX=1&early2', 'var.vX=1&title']);
});


test('MarkdownUp, contents window width, sections by width', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": "https://github.com/craigahobbs/", "contents": true}]');
    window.matchMedia = () => ({'matches': true});
    const app = new MarkdownUp(window, {'markdownText': `\
~~~ markdown-script
if windowWidth() > 1000:
    markdownPrint('# Title', '')
endif
markdownPrint('Width: ' + windowWidth())
~~~
`});

    // The page has sections only at its full width - it's rendered again for its width only once
    await app.render();
    assert.equal(app.runtimeCount, 2);
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert(window.document.body.innerHTML.endsWith('<p>Width: 724</p>'));
});


test('MarkdownUp, contents window width, unused', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": "https://github.com/craigahobbs/", "contents": true}]');
    window.matchMedia = () => ({'matches': true});
    const app = new MarkdownUp(window, {'markdownText': contentsMarkdown});

    // The page doesn't use the window's width, so it's rendered once
    await app.render();
    assert.equal(app.runtimeCount, 1);
    assert.notEqual(window.document.getElementById('markdownUpContents'), null);
});


test('MarkdownUp, contents no menu', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": "https://github.com/craigahobbs/", "contents": true}]');
    const app = new MarkdownUp(window, {'markdownText': contentsMarkdown, 'menu': false});
    await app.render();
    assert.equal(window.document.getElementById('markdownUpContents'), null);
});


test('MarkdownUp, contents menu item', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');

    // The menu has "Contents" when the page has sections - one section is enough (the drawer opens for it)
    for (const [markdownText, isContents] of [['Hello', false], ['# Title\n\n- Hello', true], ['# Title\n\n## One', true]]) {
        const app = new MarkdownUp(window, {markdownText});
        await app.render(true);
        assert.equal(menuItem(window, 'Contents') !== undefined, isContents);
    }

    // The drawer opens for a page with one section
    menuItem(window, 'Contents').click();
    await flushPromises();
    assert.equal(window.document.querySelectorAll('#markdownUpContents .contents-link').length, 2);
});


test('MarkdownUp, contents sections', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.localStorage.setItem('MarkdownUpDirs', '[{"dir": "https://github.com/craigahobbs/", "contents": true}]');
    const app = new MarkdownUp(window, {'markdownText': '## One\n\nHello'});
    await app.render();

    // A section that can't be read aloud has no read aloud button, and a section that isn't in the document is never
    // the current section
    app.pageElements = [
        {'html': 'h2', 'attr': {'id': 'one'}, 'elem': {'text': 'One'}},
        {'html': 'h1', 'attr': {'id': 'stars'}, 'elem': {'text': '* * *'}},
        {'html': 'h3', 'elem': {'text': 'No ID'}},
        {'html': 'h3', 'attr': {'id': ''}, 'elem': {'text': 'Empty ID'}}
    ];
    setHeaderTops(window, {'one': 500});
    app.renderContents();
    assert.deepEqual(deleteElementCallbacks(app.contentsElements(app.contentsSections(), null, false)), contentsElements([
        {'level': 1, 'text': 'One', 'id': 'one'},
        {'level': 0, 'text': '* * *', 'id': 'stars', 'read': false}
    ]));
    assert.deepEqual(contentsLinks(window), [
        ['One', '#one', null],
        ['* * *', '#stars', null]
    ]);
    setHeaderTops(window, {'one': -100});
    app.contentsCurrent();
    assert.deepEqual(contentsLinks(window), [
        ['One', '#one', 'location'],
        ['* * *', '#stars', null]
    ]);
});


test('MarkdownUp, contents read aloud', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.location.hash = '#';
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    window.matchMedia = () => ({'matches': true});
    const scrolled = [];
    window.HTMLElement.prototype.scrollIntoView = function scrollIntoView(options) {
        scrolled.push([this.querySelector('.contents-link').textContent, options]);
    };
    const [app, picovox] = testVoiceApp(window, {'markdownText': contentsMarkdown});
    await app.render();

    // Read the page aloud, then open the drawer - it follows the voice playback bar
    menuItem(window, 'Read aloud').click();
    await flushTasks();
    window.document.querySelector('.menu-button').click();
    await flushTasks();
    menuItem(window, 'Contents').click();
    await flushTasks();
    const bar = window.document.getElementById('markdownUpVoiceDefault');
    const contents = window.document.getElementById('markdownUpContents');
    assert.deepEqual(Array.from(window.document.body.children).slice(0, 2), [bar, contents]);

    // The section being read aloud is marked, and the drawer scrolls to it
    assert.equal(app.voice.sectionId(), 'the-title');
    assert.deepEqual(
        deleteElementCallbacks(app.contentsElements(app.contentsSections(), 'the-title', true)),
        contentsElements([{...contentsSections[0], 'reading': 'playing'}, ...contentsSections.slice(1)])
    );
    assert.deepEqual(
        deleteElementCallbacks(app.contentsElements(app.contentsSections(), 'the-title', false)),
        contentsElements([{...contentsSections[0], 'reading': 'paused'}, ...contentsSections.slice(1)])
    );
    const readingLinks = () => Array.from(contents.querySelectorAll('.contents-reading .contents-link')).map((link) => link.textContent);
    assert.deepEqual(readingLinks(), ['The Title']);
    assert.deepEqual(scrolled, [['The Title', {'block': 'nearest'}]]);

    // An unchanged section being read aloud isn't scrolled to again
    app.renderContents();
    assert.equal(scrolled.length, 1);

    // Read aloud from a section - and navigate to it. The changed drawer keeps the keyboard focus, and the unchanged
    // voice playback bar isn't rendered again.
    const callCount = picovox.calls.length;
    const barVoice = bar.firstChild;
    const readButton = contents.querySelector('[aria-label=\'Read aloud from "Section Three"\']');
    readButton.focus();
    readButton.click();
    assert.equal(app.voice.playback.position, 4);
    assert.equal(window.location.hash, '#section-three');
    assert.deepEqual(readingLinks(), ['Section Three']);
    assert.notEqual(window.document.activeElement, readButton);
    assert.equal(window.document.activeElement.getAttribute('aria-label'), 'Pause reading aloud');
    assert.equal(bar.firstChild, barVoice);
    assert.deepEqual(scrolled, [['The Title', {'block': 'nearest'}], ['Section Three', {'block': 'nearest'}]]);
    await flushTasks();
    assert.deepEqual(picovox.calls.slice(callCount).map(([text]) => text), ['Section Three', 'The end.']);
    assert.equal(window.document.getElementById('markdownUpContents'), contents);

    // The section being read aloud's button pauses the playback, as the voice playback bar's does - and the bar's
    // pause and play change the section's button
    const readButtons = () => Array.from(contents.querySelectorAll('.contents-read')).map((button) => button.getAttribute('aria-label'));
    assert.deepEqual(readButtons(), ['Read aloud from "The Title"', 'Read aloud from "Section Two"', 'Pause reading aloud']);
    contents.querySelector('[aria-label=\'Pause reading aloud\']').click();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': false});
    assert.deepEqual(Object.keys(voiceButtons(bar)), voiceButtonLabels('Play'));
    assert.deepEqual(readButtons(), ['Read aloud from "The Title"', 'Read aloud from "Section Two"', 'Resume reading aloud']);
    assert.deepEqual(readingLinks(), ['Section Three']);
    voiceButtons(bar).Play.click();
    assert.deepEqual(readButtons(), ['Read aloud from "The Title"', 'Read aloud from "Section Two"', 'Pause reading aloud']);
    voiceButtons(bar).Pause.click();
    assert.deepEqual(readButtons(), ['Read aloud from "The Title"', 'Read aloud from "Section Two"', 'Resume reading aloud']);

    // The paused section's button plays (resumes) the playback where it paused
    const resumeCount = picovox.calls.length;
    contents.querySelector('[aria-label=\'Resume reading aloud\']').click();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.equal(app.voice.playback.run.position, 4);
    assert.deepEqual(Object.keys(voiceButtons(bar)), voiceButtonLabels('Pause'));
    assert.deepEqual(readButtons(), ['Read aloud from "The Title"', 'Read aloud from "Section Two"', 'Pause reading aloud']);
    await flushTasks();
    assert.equal(picovox.calls.length, resumeCount);

    // Reading aloud from another section while paused starts there - the paused place is lost
    contents.querySelector('[aria-label=\'Pause reading aloud\']').click();
    contents.querySelector('[aria-label=\'Read aloud from "The Title"\']').click();
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': true});
    assert.equal(app.voice.playback.position, 0);
    assert.deepEqual(readingLinks(), ['The Title']);
    assert.deepEqual(readButtons(), ['Pause reading aloud', 'Read aloud from "Section Two"', 'Read aloud from "Section Three"']);
    await flushTasks();

    // Reading aloud from a section does nothing as the page renders (it has nothing to read yet)
    const rendered = app.render(true);
    contents.querySelector('[aria-label=\'Read aloud from "Section Two"\']').click();
    assert.equal(app.voice.playback.position, 0);
    await rendered;
    await flushTasks();

    // Closing the voice playback unmarks the section
    window.document.querySelector('#markdownUpVoiceDefault [aria-label=Close]').click();
    assert.equal(app.voice.state(), null);
    assert.deepEqual(readingLinks(), []);
    assert.equal(scrolled.length, 3);

    // A script's voice playback doesn't mark the section
    app.createScriptOptions().voice.speak('# The Title\n\nHello.', true, null);
    assert.notEqual(app.voice.state(), null);
    assert.deepEqual(readingLinks(), []);
    app.voice.close();

    // The page read aloud, paused at its start, doesn't mark the section until it's played
    app.voiceReadAloudStart(null, true);
    assert.deepEqual(app.voice.state(), {'key': null, 'playing': false});
    assert.deepEqual(readingLinks(), []);
    assert.deepEqual(readButtons(), ['Read aloud from "The Title"', 'Read aloud from "Section Two"', 'Read aloud from "Section Three"']);
    voiceButtons(window.document.getElementById('markdownUpVoiceDefault')).Play.click();
    assert.deepEqual(readingLinks(), ['The Title']);
    assert.deepEqual(readButtons(), ['Pause reading aloud', 'Read aloud from "Section Two"', 'Read aloud from "Section Three"']);
    assert.deepEqual(scrolled[scrolled.length - 1], ['The Title', {'block': 'nearest'}]);
    await flushTasks();
    app.voice.close();

    // Read aloud from a section closes the drawer over the page
    window.matchMedia = () => ({'matches': false});
    contents.querySelector('[aria-label=\'Read aloud from "Section Two"\']').click();
    assert.equal(app.voice.playback.position, 2);
    assert.equal(window.location.hash, '#section-two');
    await flushTasks();
    assert.equal(window.document.getElementById('markdownUpContents'), null);
    assert.notEqual(app.voice.state(), null);
    app.voice.close();
});


// Helper function to create a files application - with a mock IndexedDB, the file inputs it creates, and its files
async function filesApp() {
    const {window} = new JSDOM('', {'url': jsdomURL});
    window.indexedDB = new MockIndexedDB();
    const inputs = [];
    const createElement = window.document.createElement.bind(window.document);
    window.document.createElement = (tagName) => {
        const element = createElement(tagName);
        if (tagName === 'input') {
            inputs.push(element);
        }
        return element;
    };
    const clipboard = {'text': '', 'error': false};
    Object.defineProperty(window.navigator, 'clipboard', {
        'value': {'readText': () => (clipboard.error ? Promise.reject(new Error('Denied')) : Promise.resolve(clipboard.text))}
    });
    const app = new MarkdownUp(window, {'files': true, 'markdownText': '# Home\n\n[Other](#url=other.md)'});
    await app.run();
    const files = () => JSON.parse(window.localStorage.getItem('MarkdownUpFiles'));
    return [window, app, inputs, files, clipboard];
}


// Helper function to choose a file with a file input
async function filesInputChoose(window, input, files) {
    Object.defineProperty(input, 'files', {'value': files});
    input.dispatchEvent(new window.Event('change'));
    await flushPromises();
}


// Helper function to get the files view's files - each one's text and delete button label
function filesViewItems(window) {
    return Array.from(window.document.querySelectorAll('.files-item')).map(
        (item) => [item.querySelector('.files-link').textContent, item.querySelector('.files-delete').getAttribute('aria-label')]
    );
}


test('MarkdownUp, files', async () => {
    const [window, app, inputs, files, clipboard] = await filesApp();
    assert.equal(window.document.title, 'Home');

    // The menu's Files item shows the files view
    app.menuSessionToggle('menu');
    await flushPromises();
    menuItem(window, 'Files').click();
    await flushPromises();
    assert.equal(window.location.hash, '#view=files');
    assert.equal(window.document.title, 'Files');
    assert.equal(menuItem(window, 'Files').getAttribute('aria-checked'), 'true');
    assert.deepEqual(filesViewItems(window), []);
    assert.equal(window.document.querySelector('.files'), null);
    assert(window.document.body.innerHTML.includes('<p>No files</p>'));

    // Pasting nothing, or a clipboard that can't be read, does nothing
    const pasteShow = () => window.document.querySelectorAll('.files-button')[1].click();
    clipboard.text = ' \n';
    pasteShow();
    await flushPromises();
    clipboard.text = '# Pasted\n\nHello';
    clipboard.error = true;
    pasteShow();
    await flushPromises();
    assert.equal(window.location.hash, '#view=files');
    assert.equal(files(), null);

    // Paste Markdown
    clipboard.error = false;
    pasteShow();
    await flushPromises();
    const [{'id': pastedId}] = files();
    assert.deepEqual(files(), [{'id': pastedId, 'title': 'Pasted'}]);
    assert.equal(window.location.hash, `#doc=${pastedId}`);
    assert.equal(window.document.title, 'Pasted');
    assert(window.document.body.innerHTML.endsWith(`<h1 id="doc=${pastedId}&amp;pasted">Pasted</h1><p>Hello</p>`));
    assert.equal(window.indexedDB.stores.files.get(pastedId), '# Pasted\n\nHello');

    // Open a file with the menu's "Open file" item - the menu closes
    menuItem(window, 'Open file…').click();
    await flushPromises();
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{}');
    assert.equal(inputs.length, 1);
    assert.equal(inputs[0].type, 'file');
    assert.equal(inputs[0].accept, '.md,.markdown,.txt,text/markdown,text/plain');
    await filesInputChoose(window, inputs[0], [new window.File(['# Notes\n\nNotes text'], 'notes.md')]);
    const [{'id': notesId}] = files();
    assert.deepEqual(files(), [{'id': notesId, 'name': 'notes.md', 'title': 'Notes'}, {'id': pastedId, 'title': 'Pasted'}]);
    assert.equal(window.location.hash, `#doc=${notesId}`);
    assert.equal(window.document.title, 'Notes');
    assert(window.document.body.innerHTML.endsWith('<p>Notes text</p>'));

    // Opening the file again, changed, replaces it - and shows it again
    await filesInputChoose(window, createdInput(app, inputs), [new window.File(['# Notes\n\nNew notes'], 'notes.md')]);
    assert.deepEqual(files(), [{'id': notesId, 'name': 'notes.md', 'title': 'Notes'}, {'id': pastedId, 'title': 'Pasted'}]);
    assert.equal(window.location.hash, `#doc=${notesId}`);
    assert(window.document.body.innerHTML.endsWith('<p>New notes</p>'));
    assert.equal(window.indexedDB.stores.files.get(notesId), '# Notes\n\nNew notes');

    // A file input with no file does nothing
    await filesInputChoose(window, createdInput(app, inputs), []);
    assert.equal(files().length, 2);

    // Pasting Markdown with the title of Markdown pasted replaces it - and a file with no title, or no name, is new
    window.location.hash = '#view=files';
    await flushPromises();
    clipboard.text = '# Pasted\n\nAgain';
    pasteShow();
    await flushPromises();
    assert.equal(window.location.hash, `#doc=${pastedId}`);
    assert(window.document.body.innerHTML.endsWith('<p>Again</p>'));
    clipboard.text = 'No title';
    app.menuSessionToggle('menu');
    await flushPromises();
    menuItem(window, 'Paste').click();
    await flushPromises();
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{}');
    window.location.hash = '#view=files';
    await flushPromises();
    window.document.querySelectorAll('.files-button')[0].click();
    await filesInputChoose(window, inputs.at(-1), [new window.File(['No title either'], 'untitled.md')]);
    const [{'id': untitledId}, {'id': noTitleId}] = files();
    assert.deepEqual(files(), [
        {'id': untitledId, 'name': 'untitled.md'},
        {'id': noTitleId},
        {'id': pastedId, 'title': 'Pasted'},
        {'id': notesId, 'name': 'notes.md', 'title': 'Notes'}
    ]);

    // The files view lists the files, most recent first
    window.location.hash = '#view=files';
    await flushPromises();
    assert.deepEqual(filesViewItems(window), [
        ['untitled.md', 'Delete untitled.md'],
        ['Untitled', 'Delete Untitled'],
        ['Pasted', 'Delete Pasted'],
        ['Notesnotes.md', 'Delete Notes']
    ]);
    assert.equal(
        window.document.querySelector('.files-item:last-child').innerHTML,
        `<a class="files-link" href="#doc=${notesId}"><span class="files-title">Notes</span><span class="files-name">notes.md</span></a>` +
            '<button type="button" class="files-delete" aria-label="Delete Notes">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" ' +
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7,7 L17,17 M17,7 L7,17"></path></svg></button>'
    );

    // Delete a file
    window.document.querySelector('[aria-label="Delete Untitled"]').click();
    await flushPromises();
    assert.equal(window.location.hash, '#view=files');
    assert.deepEqual(filesViewItems(window).map(([text]) => text), ['untitled.md', 'Pasted', 'Notesnotes.md']);
    assert.equal(window.indexedDB.stores.files.has(noTitleId), false);

    // Delete a file with the location's hash parameters in another order - the files view is rendered again
    window.location.hash = `#view=files&doc=${notesId}`;
    await flushPromises();
    window.document.querySelector('[aria-label="Delete untitled.md"]').click();
    await flushPromises();
    assert.equal(window.location.hash, `#view=files&doc=${notesId}`);
    assert.deepEqual(filesViewItems(window).map(([text]) => text), ['Pasted', 'Notesnotes.md']);
    assert.equal(window.indexedDB.stores.files.has(untitledId), false);

    // Show a file, then the files view, and delete it - the files view has no file
    window.location.hash = `#doc=${notesId}`;
    await flushPromises();
    assert.equal(window.document.title, 'Notes');
    app.menuSessionToggle('menu');
    await flushPromises();
    menuItem(window, 'Files').click();
    await flushPromises();
    assert.equal(window.location.hash, `#doc=${notesId}&view=files`);
    window.document.querySelector('[aria-label="Delete Notes"]').click();
    await flushPromises();
    assert.equal(window.location.hash, '#view=files');
    assert.deepEqual(filesViewItems(window).map(([text]) => text), ['Pasted']);

    // A file that's not stored
    window.location.hash = `#doc=${notesId}`;
    await flushPromises();
    assert.equal(window.document.title, 'MarkdownUp');
    assert(window.document.body.innerHTML.endsWith('<p>Error: The file is not stored</p>'));

    // A file that's shown is read from storage (once) and is the most recent file
    await app.fileAdd('last.md', 'Last');
    await flushPromises();
    assert.deepEqual(files().map(({name = null}) => name), ['last.md', null]);
    app.fileCache = null;
    window.location.hash = `#doc=${pastedId}`;
    await flushPromises();
    assert.equal(window.document.title, 'Pasted');
    assert.deepEqual(files().map(({name = null}) => name), [null, 'last.md']);
    window.indexedDB.error = 'open';
    await app.render(true);
    assert.equal(window.document.title, 'Pasted');
});


// Helper function to get the file input the application creates as it opens a file (the files view's button)
function createdInput(app, inputs) {
    app.filePick();
    return inputs.at(-1);
}


test('MarkdownUp, files drop', async () => {
    const [window, , , files] = await filesApp();

    // A drag with files may drop, a drag without files is the page's
    const dragOver = (types) => {
        const event = new window.Event('dragover', {'cancelable': true});
        event.dataTransfer = {types};
        window.dispatchEvent(event);
        return event.defaultPrevented;
    };
    assert.equal(dragOver(['Files']), true);
    assert.equal(dragOver(['text/plain']), false);

    // A drop with no files is the page's
    const drop = (dropFiles) => {
        const event = new window.Event('drop', {'cancelable': true});
        event.dataTransfer = {'files': dropFiles};
        window.dispatchEvent(event);
        return event.defaultPrevented;
    };
    assert.equal(drop([]), false);
    assert.equal(files(), null);

    // A file that isn't text isn't opened - its drop is still the application's (the browser doesn't show it)
    assert.equal(drop([new window.File(['\u0089PNG'], 'photo.png', {'type': 'image/png'})]), true);
    assert.equal(drop([new window.File(['data'], 'data.bin')]), true);
    await flushPromises();
    assert.equal(files(), null);
    assert.equal(window.location.hash, '');

    // A file dropped is opened - a Markdown or text file by its name, whatever its type, or any file of a text type
    assert.equal(drop([new window.File(['# Dropped\n\nHi'], 'dropped.md')]), true);
    await flushPromises();
    const [{id}] = files();
    assert.deepEqual(files(), [{id, 'name': 'dropped.md', 'title': 'Dropped'}]);
    assert.equal(window.location.hash, `#doc=${id}`);
    assert.equal(window.document.title, 'Dropped');
    for (const [name, type] of [['README.MD', ''], ['notes.markdown', ''], ['notes.TXT', ''], ['notes', 'text/plain']]) {
        drop([new window.File([`# ${name}`], name, {type})]);
        await flushPromises();
        assert.equal(files()[0].name, name);
    }
    assert.equal(files().length, 5);
});


test('MarkdownUp, files not stored', async () => {
    const [window, app, , files] = await filesApp();

    // A file whose text can't be stored is shown, but isn't a file
    window.indexedDB.error = 'abort';
    await app.fileAdd('a.md', '# A');
    await flushPromises();
    assert.equal(files(), null);
    assert.match(window.location.hash, /^#doc=/);
    assert.equal(window.document.title, 'A');
});


test('MarkdownUp, files most kept', async () => {
    const [window, app, , files] = await filesApp();

    // The files past the most kept are deleted
    const filesOld = Array.from({'length': 50}, (unused, ix) => ({'id': `id${ix}`, 'name': `file${ix}.md`}));
    window.localStorage.setItem('MarkdownUpFiles', JSON.stringify(filesOld));
    window.indexedDB.stores = {'files': new Map(filesOld.map(({id}) => [id, 'text']))};
    await app.fileAdd('new.md', 'new');
    assert.equal(files().length, 50);
    assert.equal(files()[0].name, 'new.md');
    assert.equal(files()[49].id, 'id48');
    assert.equal(window.indexedDB.stores.files.has('id49'), false);
    assert.equal(window.indexedDB.stores.files.has('id48'), true);
});


test('MarkdownUp, files option off', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'markdownText': '# Home'});
    for (const paramString of ['doc=a', 'view=files']) {
        app.updateParams(paramString);
        assert.deepEqual(await app.main(), {
            'title': 'MarkdownUp',
            'elements': {'html': 'p', 'elem': {'text': 'Error: Files are not allowed'}}
        });
    }
});


test('MarkdownUp, files links and page key', () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const app = new MarkdownUp(window, {'files': true});

    // A link to a resource URL isn't to the file shown
    app.updateParams('doc=a');
    assert.equal(app.modifyURL('#url=other.md'), '#url=other.md');
    assert.equal(app.modifyURL('#var.x=1'), '#doc=a&var.x=1');
    assert.equal(app.voicePageKey(), 'doc:a');
    app.updateParams('doc=a&var.x=1');
    assert.equal(app.voicePageKey(), 'doc:a#var.x=1');
});


test('MarkdownUp.main, files view', async () => {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const files = [{'id': 'a', 'name': 'a.md', 'title': 'A'}, {'id': 'b', 'name': 'b.md'}];
    window.localStorage.setItem('MarkdownUpFiles', JSON.stringify(files));
    const app = new MarkdownUp(window, {'files': true});
    app.updateParams('view=files', null, '{"menu": 1}');
    const filesButton = (label) => ({'html': 'button', 'attr': {'type': 'button', 'class': 'files-button'}, 'elem': {'text': label}});
    const fileItem = (id, label, name) => ({
        'html': 'li',
        'attr': {'class': 'files-item'},
        'elem': [
            {
                'html': 'a',
                'attr': {'class': 'files-link', 'href': `#doc=${id}`},
                'elem': [
                    {'html': 'span', 'attr': {'class': 'files-title'}, 'elem': {'text': label}},
                    name === null ? null : {'html': 'span', 'attr': {'class': 'files-name'}, 'elem': {'text': name}}
                ]
            },
            {
                'html': 'button',
                'attr': {'type': 'button', 'class': 'files-delete', 'aria-label': `Delete ${label}`},
                'elem': iconElements('M7,7 L17,17 M17,7 L7,17')
            }
        ]
    });

    // The paste button is shown where the browser can read the clipboard
    for (const paste of [false, true]) {
        if (paste) {
            Object.defineProperty(window.navigator, 'clipboard', {'value': {'readText': null}});
        }
        assert.deepEqual(
            deleteElementCallbacks(await app.main()),
            {
                'title': 'Files',
                'elements': [
                    [
                        [
                            menuBurgerElements({'menu': true}),
                            menuElements({'files': true, paste, 'readAloud': false})
                        ],
                        {'html': 'div', 'attr': {'id': 'view=files&_top', 'style': 'display=none; position: absolute; top: 0;'}}
                    ],
                    {'html': 'h1', 'elem': {'text': 'Files'}},
                    {
                        'html': 'p',
                        'attr': {'class': 'files-actions'},
                        'elem': [filesButton('Open file…'), paste ? filesButton('Paste') : null]
                    },
                    {'html': 'ul', 'attr': {'class': 'files'}, 'elem': [fileItem('a', 'A', 'a.md'), fileItem('b', 'b.md', null)]}
                ]
            }
        );
    }
});


test('MarkdownUp, files same name', async () => {
    const [window, app] = await filesApp();
    const files = () => JSON.parse(window.localStorage.getItem('MarkdownUpFiles')).map(({name, title = null}) => [name, title]);

    // Open a file, and wait for it to be shown - a file shown after the next is opened is read again, and moved to the
    // front
    const fileOpen = async (text) => {
        await app.fileAdd('README.md', text);
        await flushPromises();
    };

    // Files with the same name and their own titles are each a file - one folder's "README.md", and another's
    await fileOpen('# Project A\n\nA text');
    await fileOpen('# Project B\n\nB text');
    await fileOpen('No title');
    assert.deepEqual(files(), [['README.md', null], ['README.md', 'Project B'], ['README.md', 'Project A']]);
    assert.equal(window.indexedDB.stores.files.size, 3);

    // A file opened again, changed, replaces the file with its name and title - it's the most recent
    await fileOpen('# Project A\n\nA new text');
    await fileOpen('Still no title');
    assert.deepEqual(files(), [['README.md', null], ['README.md', 'Project A'], ['README.md', 'Project B']]);
    assert.deepEqual(
        Array.from(window.indexedDB.stores.files.values()).sort(),
        ['# Project A\n\nA new text', '# Project B\n\nB text', 'Still no title']
    );
});


test('MarkdownUp, files menu', async () => {
    const [window, app] = await filesApp();
    const menuLabels = () => Array.from(window.document.querySelectorAll('.menu-label')).map((element) => element.textContent);
    const menuOther = ['Dark mode', 'Font size', 'Line height', 'Markdown source', 'Debug', 'Help'];

    // A file's menu has its page's items first - its contents, if it has sections
    await app.fileAdd('a.md', '# A\n\n## One\n\nOne.\n\n## Two\n\nTwo.');
    await flushPromises();
    app.menuSessionToggle('menu');
    await flushPromises();
    assert.deepEqual(menuLabels(), ['Read aloud', 'Contents', 'Open file…', 'Paste', 'Files', 'Close file', ...menuOther]);
    assert.deepEqual(
        deleteElementCallbacks((await app.main()).elements[0][0]),
        [menuBurgerElements({'menu': true}), menuElements({'closeFile': true, 'contents': false, 'files': false, 'paste': true})]
    );

    // The files view has nothing to read aloud, and no file to close
    menuItem(window, 'Files').click();
    await flushPromises();
    assert.deepEqual(menuLabels(), ['Open file…', 'Paste', 'Files', ...menuOther]);

    // Close the file - the application's page is shown, the menu is closed, and the file is still a file
    menuItem(window, 'Files').click();
    await flushPromises();
    const [{id}] = JSON.parse(window.localStorage.getItem('MarkdownUpFiles'));
    assert.equal(window.location.hash, `#doc=${id}`);
    menuItem(window, 'Close file').click();
    await flushPromises();
    assert.equal(window.location.hash, '');
    assert.equal(window.document.title, 'Home');
    assert.equal(window.sessionStorage.getItem('MarkdownUp'), '{}');
    assert.deepEqual(JSON.parse(window.localStorage.getItem('MarkdownUpFiles')).map((file) => file.id), [id]);

    // The application's page has no file to close
    app.menuSessionToggle('menu');
    await flushPromises();
    assert.deepEqual(menuLabels(), ['Read aloud', 'Contents', 'Open file…', 'Paste', 'Files', ...menuOther]);
});


// Helper function to create a window with a mock service worker container - a new version of the application is
// waiting, if isWaiting is true. Its "calls" are what's done.
function offlineWindow(isWaiting) {
    const {window} = new JSDOM('', {'url': jsdomURL});
    const calls = [];
    const registration = {
        'waiting': isWaiting ? {'postMessage': (message) => calls.push(['postMessage', message])} : null,
        'installing': null,
        'addEventListener': (type) => calls.push(['registration', type])
    };
    Object.defineProperty(window.navigator, 'serviceWorker', {'value': {
        'controller': {},
        'addEventListener': (type) => calls.push(['serviceWorker', type]),
        'register': (url, options) => {
            calls.push(['register', url, options]);
            return Promise.resolve(registration);
        }
    }});
    return [window, calls];
}


test('MarkdownUp, offline', async () => {
    // The application's service worker is registered - there's no new version
    const [window, calls] = offlineWindow(false);
    window.sessionStorage.setItem('MarkdownUp', '{"menu": 1}');
    const app = new MarkdownUp(window, {'markdownText': 'Hello', 'offline': 'sw.js'});
    await app.run();
    assert.deepEqual(calls, [['register', 'sw.js', {'updateViaCache': 'none'}], ['registration', 'updatefound']]);
    assert.equal(app.offlineUpdate, null);
    assert.equal(menuItem(window, 'Update MarkdownUp'), undefined);
    assert.equal(window.document.querySelector('.menu-button').className, 'menu-button');

    // A new version of the application is installed - the menu button is marked, and the page isn't rendered again
    const page = window.document.querySelector('p');
    const update = () => calls.push(['update']);
    app.offlineUpdated(update);
    assert.equal(window.document.querySelector('.menu-button').className, 'menu-button menu-update');
    assert.equal(window.document.querySelector('p'), page);
    assert.equal(menuItem(window, 'Update MarkdownUp'), undefined);

    // The menu, rendered again, has its update
    assert.deepEqual(
        deleteElementCallbacks((await app.main()).elements[0][0]),
        [menuBurgerElements({'menu': true, 'update': true}), menuElements({'update': true})]
    );
    await app.render(true);
    calls.length = 0;
    menuItem(window, 'Update MarkdownUp').click();
    assert.deepEqual(calls, [['update']]);
});


test('MarkdownUp, offline update waiting', async () => {
    // A new version of the application is waiting as the page loads - the menu has its update, which the waiting
    // version is told of
    const [window, calls] = offlineWindow(true);
    const app = new MarkdownUp(window, {'markdownText': 'Hello', 'offline': 'sw.js'});
    await app.run();
    assert.equal(window.document.querySelector('.menu-button').className, 'menu-button menu-update');
    calls.length = 0;
    app.menuSessionToggle('menu');
    await flushPromises();
    menuItem(window, 'Update MarkdownUp').click();
    assert.deepEqual(calls, [['serviceWorker', 'controllerchange'], ['postMessage', 'update']]);
});


test('MarkdownUp, offline no menu', async () => {
    // With no menu, there's no menu button to mark
    const [window] = offlineWindow(true);
    const app = new MarkdownUp(window, {'markdownText': 'Hello', 'menu': false, 'offline': 'sw.js'});
    await app.run();
    assert.notEqual(app.offlineUpdate, null);
    assert.equal(window.document.querySelector('.menu-button'), null);
});
