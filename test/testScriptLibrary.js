// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

import {} from 'bare-script/lib/bare.js';
import {JSDOM} from 'jsdom/lib/api.js';
import {MarkdownScriptRuntime} from '../lib/script.js';
import {strict as assert} from 'node:assert';
import {markdownScriptFunctions} from '../lib/scriptLibrary.js';
import test from 'node:test';


// Generic test runtime options
const testRuntime = () => {
    const {window} = new JSDOM('', {'url': 'https://github.com/craigahobbs/markdown-up'});
    const urlFn = (url) => (url.startsWith('/') ? url : `/foo/${url}`);
    const options = {
        'debug': true,
        'fontSize': 12,
        'markdownOptions': {
            'codeBlocks': {},
            urlFn,
            'headerIds': true,
            'usedHeaderIds': new Set()
        },
        urlFn,
        window
    };
    options.runtime = new MarkdownScriptRuntime(options);
    return options.runtime;
};


//
// Document functions
//


test('script library, documentFontSize', () => {
    const runtime = testRuntime();
    assert.equal(markdownScriptFunctions.documentFontSize([], runtime.options), 16);
});


test('script library, documentInputFile', async () => {
    const runtime = testRuntime();
    const {document} = runtime.options.window;
    const files = [];
    let updates = 0;
    runtime.options.runtimeUpdateFn = () => {
        updates += 1;
    };
    const callback = ([file]) => {
        files.push(file);
    };
    const inputFile = async () => {
        assert.equal(markdownScriptFunctions.documentInputFile(['test-file', callback], runtime.options), undefined);
        for (let ix = 0; ix < 5; ix++) {
            // eslint-disable-next-line no-promise-executor-return
            await new Promise((resolve) => setTimeout(resolve, 0));
            await runtime.eventQueue;
        }
    };

    // No such element, an element that isn't a file input, and a file input with no file selected
    await inputFile();
    document.body.innerHTML = '<div id="test-file"/>';
    await inputFile();
    document.body.innerHTML = '<input id="test-file" type="file"/>';
    await inputFile();
    assert.deepEqual(files, [null, null, null]);
    assert.equal(updates, 3);

    // A file input with a file selected - the file is read in the background
    const file = {'name': 'song.json', 'text': () => Promise.resolve('{"title": "Song"}')};
    Object.defineProperty(document.getElementById('test-file'), 'files', {'value': [file], 'configurable': true});
    assert.equal(markdownScriptFunctions.documentInputFile(['test-file', callback], runtime.options), undefined);
    assert.equal(files.length, 3);
    await inputFile();
    assert.deepEqual(files.slice(3), [
        {'name': 'song.json', 'text': '{"title": "Song"}'},
        {'name': 'song.json', 'text': '{"title": "Song"}'}
    ]);
    assert.equal(updates, 5);

    // A file that can't be read
    const fileError = {'name': 'song.json', 'text': () => Promise.reject(new Error('The file is gone'))};
    Object.defineProperty(document.getElementById('test-file'), 'files', {'value': [fileError]});
    await inputFile();
    assert.deepEqual(files.slice(5), [null]);
    assert.equal(updates, 6);
});


test('script library, documentInputFile callback error', async () => {
    const runtime = testRuntime();
    const logs = [];
    let updates = 0;
    runtime.options.logFn = (message) => logs.push(message);
    runtime.options.runtimeUpdateFn = () => {
        updates += 1;
    };
    const callback = () => {
        throw new Error('BOOM!');
    };
    const inputFile = async () => {
        markdownScriptFunctions.documentInputFile(['test-file', callback], runtime.options);
        for (let ix = 0; ix < 5; ix++) {
            // eslint-disable-next-line no-promise-executor-return
            await new Promise((resolve) => setTimeout(resolve, 0));
            await runtime.eventQueue;
        }
    };

    // The callback function's error is logged
    await inputFile();
    assert.deepEqual(logs, ['MarkdownUp: Error executing documentInputFile callback: BOOM!']);
    assert.equal(updates, 1);

    // No logFn is provided - reaching it would throw, proving nothing was logged when debug is off
    delete runtime.options.logFn;
    runtime.options.debug = false;
    await inputFile();
    assert.equal(updates, 2);
});


test('script library, documentInputValue', () => {
    const runtime = testRuntime();
    assert.equal(markdownScriptFunctions.documentInputValue(['test-input'], runtime.options), null);
    runtime.options.window.document.body.innerHTML = '<div id="test-input"/>';
    assert.equal(markdownScriptFunctions.documentInputValue(['test-input'], runtime.options), null);
    runtime.options.window.document.body.innerHTML = '<input id="test-input" type="text" value="The text"/>';
    assert.equal(markdownScriptFunctions.documentInputValue(['test-input'], runtime.options), 'The text');
});


// Helper to create test runtime options for saving a file - "picker" is the mock save file picker (null for a browser
// that has none). Returns the runtime, the saved files' names that the callback function was called with, the logs,
// the runtime updates, and the function that waits for a save and its callback.
function testOutputFileRuntime(picker) {
    const runtime = testRuntime();
    const names = [];
    const logs = [];
    const updates = [];
    runtime.options.logFn = (message) => logs.push(message);
    runtime.options.runtimeUpdateFn = () => updates.push(true);
    if (picker !== null) {
        runtime.options.window.showSaveFilePicker = picker;
    }
    const callback = ([name]) => {
        names.push(name);
    };
    const flush = async () => {
        for (let ix = 0; ix < 5; ix++) {
            // eslint-disable-next-line no-promise-executor-return
            await new Promise((resolve) => setTimeout(resolve, 0));
            await runtime.eventQueue;
        }
    };
    return {runtime, names, logs, updates, callback, flush};
}


test('script library, documentOutputFile', async () => {
    // Mock the save file picker - the user names the file "saved.txt"
    const pickerCalls = [];
    const writes = [];
    const picker = (pickerOptions) => {
        pickerCalls.push(pickerOptions);
        return Promise.resolve({
            'name': 'saved.txt',
            'createWritable': () => Promise.resolve({
                'write': (data) => {
                    writes.push(['write', data]);
                    return Promise.resolve();
                },
                'close': () => {
                    writes.push(['close']);
                    return Promise.resolve();
                }
            })
        });
    };
    const {runtime, names, logs, updates, callback, flush} = testOutputFileRuntime(picker);

    // Save text - the callback function is called with the saved file's name
    runtime.options.statementCount = 7;
    assert.equal(markdownScriptFunctions.documentOutputFile(['hello.txt', 'Hello!', callback], runtime.options), undefined);
    assert.deepEqual(names, []);
    await flush();
    assert.deepEqual(pickerCalls, [{'suggestedName': 'hello.txt'}]);
    assert.deepEqual(writes, [['write', 'Hello!'], ['close']]);
    assert.deepEqual(names, ['saved.txt']);
    assert.equal(runtime.options.statementCount, 0);
    assert.equal(updates.length, 1);

    // Save bytes, with no callback function
    assert.equal(markdownScriptFunctions.documentOutputFile(['hello.bin', [72, 105]], runtime.options), undefined);
    await flush();
    assert.deepEqual(pickerCalls[1], {'suggestedName': 'hello.bin'});
    assert(writes[2][1] instanceof Uint8Array);
    assert.deepEqual(Array.from(writes[2][1]), [72, 105]);
    assert.deepEqual(names, ['saved.txt']);
    assert.equal(updates.length, 1);
    assert.deepEqual(logs, []);
});


test('script library, documentOutputFile not saved', async () => {
    // The user cancels the save file dialog - it isn't an error
    const pickerError = new Error('The user aborted a request.');
    pickerError.name = 'AbortError';
    const {runtime, names, logs, updates, callback, flush} = testOutputFileRuntime(() => Promise.reject(pickerError));
    markdownScriptFunctions.documentOutputFile(['hello.txt', 'Hello!', callback], runtime.options);
    await flush();
    assert.deepEqual(names, [null]);
    assert.deepEqual(logs, []);
    assert.equal(updates.length, 1);

    // The file can't be written
    const picker2 = () => Promise.resolve({'name': 'saved.txt', 'createWritable': () => Promise.reject(new Error('No access'))});
    const {'runtime': runtime2, 'names': names2, 'logs': logs2, 'callback': callback2, 'flush': flush2} = testOutputFileRuntime(picker2);
    markdownScriptFunctions.documentOutputFile(['hello.txt', 'Hello!', callback2], runtime2.options);
    await flush2();
    assert.deepEqual(names2, [null]);
    assert.deepEqual(logs2, ['MarkdownUp: Error saving file: No access']);

    // The browser has no save file dialog
    const {'runtime': runtime3, 'names': names3, 'logs': logs3, 'callback': callback3, 'flush': flush3} = testOutputFileRuntime(null);
    markdownScriptFunctions.documentOutputFile(['hello.txt', 'Hello!', callback3], runtime3.options);
    await flush3();
    assert.deepEqual(names3, [null]);
    assert.equal(logs3.length, 1);
    assert.match(logs3[0], /^MarkdownUp: Error saving file: .*showSaveFilePicker is not a function$/);

    // No logFn is provided - reaching it would throw, proving nothing was logged when debug is off
    delete runtime3.options.logFn;
    runtime3.options.debug = false;
    markdownScriptFunctions.documentOutputFile(['hello.txt', 'Hello!', callback3], runtime3.options);
    await flush3();
    assert.deepEqual(names3, [null, null]);
});


test('script library, documentOutputFile callback error', async () => {
    const {runtime, logs, updates, flush} = testOutputFileRuntime(null);
    runtime.options.debug = false;
    const callback = () => {
        throw new Error('BOOM!');
    };

    // No logFn is called - nothing is logged when debug is off
    markdownScriptFunctions.documentOutputFile(['hello.txt', 'Hello!', callback], runtime.options);
    await flush();
    assert.deepEqual(logs, []);
    assert.equal(updates.length, 1);

    // The callback function's error is logged
    runtime.options.debug = true;
    markdownScriptFunctions.documentOutputFile(['hello.txt', 'Hello!', callback], runtime.options);
    await flush();
    assert.equal(logs.length, 2);
    assert.equal(logs[1], 'MarkdownUp: Error executing documentOutputFile callback: BOOM!');
    assert.equal(updates.length, 2);
});


test('script library, documentOutputFile invalid', () => {
    const pickerCalls = [];
    const {runtime} = testOutputFileRuntime((pickerOptions) => pickerCalls.push(pickerOptions));
    for (const data of [null, 7, [72, 256]]) {
        assert.throws(
            () => {
                markdownScriptFunctions.documentOutputFile(['hello.txt', data], runtime.options);
            },
            {
                'name': 'ValueArgsError',
                'message': `Invalid "data" argument value, ${JSON.stringify(data)}`
            }
        );
    }
    assert.throws(
        () => {
            markdownScriptFunctions.documentOutputFile([null, 'Hello!'], runtime.options);
        },
        {
            'name': 'ValueArgsError',
            'message': 'Invalid "name" argument value, null'
        }
    );
    assert.deepEqual(pickerCalls, []);
});


test('script library, documentOutputFileSupported', () => {
    const {runtime} = testOutputFileRuntime(null);
    assert.equal(markdownScriptFunctions.documentOutputFileSupported([], runtime.options), false);
    const {'runtime': runtime2} = testOutputFileRuntime(() => null);
    assert.equal(markdownScriptFunctions.documentOutputFileSupported([], runtime2.options), true);
});


test('script library, documentSetFocus', () => {
    const runtime = testRuntime();
    assert.equal(runtime.documentFocus, null);
    markdownScriptFunctions.documentSetFocus(['test-input'], runtime.options);
    assert.equal(runtime.documentFocus, 'test-input');
});


test('script library, documentSetKeyDown', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;

    // Test keydown handler function
    const keyEvents = [];
    const keyHandler = ([event], options) => {
        assert.notEqual(options, null);
        keyEvents.push(event);
    };

    // Set the keydown handler
    assert.equal(runtime.documentKeyDown, null);
    markdownScriptFunctions.documentSetKeyDown([keyHandler], runtime.options);
    assert.equal(typeof runtime.documentKeyDown, 'function');
    assert.equal(runtime.documentKeyDown.constructor.name, 'AsyncFunction');

    // Create a mock event
    const mockEvent = {
        'key': 'a',
        'code': 'KeyA',
        'keyCode': 65,
        'ctrlKey': false,
        'altKey': false,
        'shiftKey': false,
        'metaKey': false,
        'repeat': false,
        'location': 0
    };

    // Trigger the keydown handler
    await runtime.documentKeyDown(mockEvent);
    assert.deepEqual(keyEvents, [
        {
            'key': 'a',
            'code': 'KeyA',
            'keyCode': 65,
            'ctrlKey': false,
            'altKey': false,
            'shiftKey': false,
            'metaKey': false,
            'repeat': false,
            'location': 0
        }
    ]);
    assert.equal(runtimeUpdateCount, 1);
});


test('script library, documentSetKeyDown async', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;

    // Test keydown handler function
    const keyEvents = [];
    // eslint-disable-next-line require-await
    const keyHandler = async ([event], options) => {
        assert.notEqual(options, null);
        keyEvents.push(event);
    };

    // Set the keydown handler
    assert.equal(runtime.documentKeyDown, null);
    markdownScriptFunctions.documentSetKeyDown([keyHandler], runtime.options);
    assert.equal(typeof runtime.documentKeyDown, 'function');
    assert.equal(runtime.documentKeyDown.constructor.name, 'AsyncFunction');

    // Create a mock event with different properties
    const mockEvent = {
        'key': 'Enter',
        'code': 'Enter',
        'keyCode': 13,
        'ctrlKey': true,
        'altKey': false,
        'shiftKey': true,
        'metaKey': false,
        'repeat': true,
        'location': 0
    };

    // Trigger the keydown handler
    await runtime.documentKeyDown(mockEvent);
    assert.deepEqual(keyEvents, [
        {
            'key': 'Enter',
            'code': 'Enter',
            'keyCode': 13,
            'ctrlKey': true,
            'altKey': false,
            'shiftKey': true,
            'metaKey': false,
            'repeat': true,
            'location': 0
        }
    ]);
    assert.equal(runtimeUpdateCount, 1);
});


test('script library, documentSetKeyDown callback error', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;
    const logs = [];
    runtime.options.logFn = (message) => logs.push(message);

    // Test keydown handler function that throws
    let keydownCount = 0;
    const keyHandler = ([_event], options) => {
        assert.notEqual(options, null);
        keydownCount += 1;
        throw new Error('BOOM!');
    };

    // Set the keydown handler
    assert.equal(runtime.documentKeyDown, null);
    markdownScriptFunctions.documentSetKeyDown([keyHandler], runtime.options);
    assert.equal(typeof runtime.documentKeyDown, 'function');
    assert.equal(runtime.documentKeyDown.constructor.name, 'AsyncFunction');

    // Create a mock event
    const mockEvent = {
        'key': 'a',
        'code': 'KeyA',
        'keyCode': 65,
        'ctrlKey': false,
        'altKey': false,
        'shiftKey': false,
        'metaKey': false,
        'repeat': false,
        'location': 0
    };

    // Trigger the keydown handler
    assert.equal(keydownCount, 0);
    assert.deepEqual(logs, []);
    await runtime.documentKeyDown(mockEvent);
    assert.equal(keydownCount, 1);
    assert.deepEqual(logs, ['MarkdownUp: Error executing documentSetKeyDown callback: BOOM!']);
    assert.equal(runtimeUpdateCount, 1);
});


test('script library, documentSetReset', () => {
    const runtime = testRuntime();
    assert.equal(runtime.documentReset, null);
    assert.equal(markdownScriptFunctions.documentSetReset(['resetID'], runtime.options), undefined);
    assert.equal(runtime.documentReset, 'resetID');
});


test('script library, documentSetTitle', () => {
    const runtime = testRuntime();
    assert.equal(runtime.documentTitle, null);
    markdownScriptFunctions.documentSetTitle(['The Title'], runtime.options);
    assert.equal(runtime.documentTitle, 'The Title');
});


test('script library, documentURL', () => {
    const runtime = testRuntime();
    assert.equal(markdownScriptFunctions.documentURL(['/foo/bar/'], runtime.options), '/foo/bar/');
    assert.equal(markdownScriptFunctions.documentURL(['bar/'], runtime.options), '/foo/bar/');
});


//
// Element Model functions
//


test('script library, elementModelRender', () => {
    const runtime = testRuntime();
    const elements = [
        {'html': 'p', 'elem': {'text': 'Text 1'}},
        {'html': 'p', 'elem': {'text': 'Text 2'}}
    ];
    markdownScriptFunctions.elementModelRender([elements], runtime.options);
    assert.deepEqual(runtime.resetElements(), [
        [
            {'html': 'p', 'elem': {'text': 'Text 1'}},
            {'html': 'p', 'elem': {'text': 'Text 2'}}
        ]
    ]);
});


test('script library, elementModelRender null', () => {
    const runtime = testRuntime();
    markdownScriptFunctions.elementModelRender([null], runtime.options);
    assert.deepEqual(runtime.resetElements(), [
        null
    ]);
});


test('script library, elementModelRender callback null', () => {
    const runtime = testRuntime();
    const elements = [
        {'html': 'p', 'elem': {'text': 'Text 1'}, 'callback': null}
    ];
    markdownScriptFunctions.elementModelRender([elements], runtime.options);
    assert.deepEqual(runtime.resetElements(), [
        [
            {'html': 'p', 'elem': {'text': 'Text 1'}, 'callback': null}
        ]
    ]);
});


test('script library, elementModelRender callback', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;

    // Event handler function
    const eventHandlerCodes = [];
    const eventHandler = ([keyCode], options) => {
        assert.notEqual(options, null);
        eventHandlerCodes.push(keyCode);
    };

    // Render the element model
    const elementModel = [
        {
            'html': 'input',
            'attr': {'id': 'test-input', 'type': 'text', 'value': 'The text'},
            'callback': {
                'keyup': eventHandler
            }
        }
    ];
    markdownScriptFunctions.elementModelRender([elementModel], runtime.options);
    const elements = runtime.resetElements();
    const elementCallback = elements[0][0].callback;
    assert.equal(typeof elementCallback, 'function');
    assert.equal(elementCallback.constructor.name, 'Function');
    delete elements[0][0].callback;
    assert.deepEqual(elements, [
        [
            {
                'html': 'input',
                'attr': {'id': 'test-input', 'type': 'text', 'value': 'The text'}
            }
        ]
    ]);
    assert.deepEqual(eventHandlerCodes, []);
    assert.equal(runtimeUpdateCount, 0);

    // Call the element callback
    const mockElementEvents = {};
    const mockElement = {
        'addEventListener': (eventType, eventCallback) => {
            mockElementEvents[eventType] = eventCallback;
        }
    };
    elementCallback(mockElement);
    assert.equal(typeof mockElementEvents.keyup, 'function');
    assert.equal(mockElementEvents.keyup.constructor.name, 'AsyncFunction');
    assert.deepEqual(eventHandlerCodes, []);
    assert.equal(runtimeUpdateCount, 0);

    // Call the element handler function
    const mockEvent = {'keyCode': 13};
    await mockElementEvents.keyup(mockEvent);
    assert.deepEqual(eventHandlerCodes, [13]);
    assert.equal(runtimeUpdateCount, 1);
});


test('script library, elementModelRender callback async', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;

    // Event handler function
    let clickCount = 0;
    // eslint-disable-next-line require-await
    const eventHandler = async (args, options) => {
        assert.notEqual(options, null);
        clickCount += 1;
    };

    // Render the element model
    const elementModel = [
        {
            'html': 'a',
            'attr': {'style': 'cursor: pointer; user-select: none;'},
            'elem': {'text': 'Click Me'},
            'callback': {'click': eventHandler}
        }
    ];
    markdownScriptFunctions.elementModelRender([elementModel], runtime.options);
    const elements = runtime.resetElements();
    const elementCallback = elements[0][0].callback;
    assert.equal(typeof elementCallback, 'function');
    assert.equal(elementCallback.constructor.name, 'Function');
    delete elements[0][0].callback;
    assert.deepEqual(elements, [
        [
            {
                'html': 'a',
                'attr': {'style': 'cursor: pointer; user-select: none;'},
                'elem': {'text': 'Click Me'}
            }
        ]
    ]);
    assert.deepEqual(clickCount, 0);
    assert.equal(runtimeUpdateCount, 0);

    // Call the element callback
    const mockElementEvents = {};
    const mockElement = {
        'addEventListener': (eventType, eventCallback) => {
            mockElementEvents[eventType] = eventCallback;
        }
    };
    elementCallback(mockElement);
    assert.equal(typeof mockElementEvents.click, 'function');
    assert.equal(mockElementEvents.click.constructor.name, 'AsyncFunction');
    assert.deepEqual(clickCount, 0);
    assert.equal(runtimeUpdateCount, 0);

    // Call the element handler function
    const mockEvent = {};
    await mockElementEvents.click(mockEvent);
    assert.deepEqual(clickCount, 1);
    assert.equal(runtimeUpdateCount, 1);
});


test('script library, elementModelRender callback SVG click', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;

    // Event handler function
    const eventHandlerArgs = [];
    const eventHandler = (args, options) => {
        assert.notEqual(options, null);
        eventHandlerArgs.push(args);
    };

    // Render the element model
    const elementModel = [
        {
            'html': 'svg',
            'attr': {'width': 800, 'height': 600},
            'callback': {
                'click': eventHandler
            }
        }
    ];
    markdownScriptFunctions.elementModelRender([elementModel], runtime.options);
    const elements = runtime.resetElements();
    const elementCallback = elements[0][0].callback;
    assert.equal(typeof elementCallback, 'function');
    assert.equal(elementCallback.constructor.name, 'Function');
    delete elements[0][0].callback;
    assert.deepEqual(elements, [
        [
            {
                'html': 'svg',
                'attr': {'width': 800, 'height': 600}
            }
        ]
    ]);
    assert.deepEqual(eventHandlerArgs, []);
    assert.equal(runtimeUpdateCount, 0);

    // Call the element callback
    const mockElementEvents = {};
    const mockElement = {
        'addEventListener': (eventType, eventCallback) => {
            mockElementEvents[eventType] = eventCallback;
        }
    };
    elementCallback(mockElement);
    assert.equal(typeof mockElementEvents.click, 'function');
    assert.equal(mockElementEvents.click.constructor.name, 'AsyncFunction');
    assert.deepEqual(eventHandlerArgs, []);
    assert.equal(runtimeUpdateCount, 0);

    // Call the element handler function
    const mockEvent = {
        'clientX': 300,
        'clientY': 150,
        'target': {
            'namespaceURI': 'http://www.w3.org/2000/svg',
            'ownerSVGElement': {
                'getBoundingClientRect': () => ({'left': 100, 'top': 50, 'width': 800, 'height': 600})
            }
        }
    };
    await mockElementEvents.click(mockEvent);
    assert.deepEqual(eventHandlerArgs, [[200, 100, 800, 600]]);
    assert.equal(runtimeUpdateCount, 1);

    // Call the element handler function as top-level SVG
    const mockEventTop = {
        'clientX': 300,
        'clientY': 150,
        'target': {
            'namespaceURI': 'http://www.w3.org/2000/svg',
            'getBoundingClientRect': () => ({'left': 100, 'top': 50, 'width': 800, 'height': 600})
        }
    };
    eventHandlerArgs.length = 0;
    await mockElementEvents.click(mockEventTop);
    assert.deepEqual(eventHandlerArgs, [[200, 100, 800, 600]]);
    assert.equal(runtimeUpdateCount, 2);
});


test('script library, elementModelRender callback error', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;
    const logs = [];
    runtime.options.logFn = (message) => logs.push(message);

    // Event handler function
    let clickCount = 0;
    const eventHandler = (args, options) => {
        assert.notEqual(options, null);
        clickCount += 1;
        throw new Error('BOOM!');
    };

    // Render the element model
    const elementModel = [
        {
            'html': 'a',
            'attr': {'style': 'cursor: pointer; user-select: none;'},
            'elem': {'text': 'Click Me'},
            'callback': {'click': eventHandler}
        }
    ];
    markdownScriptFunctions.elementModelRender([elementModel], runtime.options);
    const elements = runtime.resetElements();
    const elementCallback = elements[0][0].callback;
    assert.equal(typeof elementCallback, 'function');
    assert.equal(elementCallback.constructor.name, 'Function');
    delete elements[0][0].callback;
    assert.deepEqual(elements, [
        [
            {
                'html': 'a',
                'attr': {'style': 'cursor: pointer; user-select: none;'},
                'elem': {'text': 'Click Me'}
            }
        ]
    ]);
    assert.deepEqual(clickCount, 0);
    assert.equal(runtimeUpdateCount, 0);

    // Call the element callback
    const mockElementEvents = {};
    const mockElement = {
        'addEventListener': (eventType, eventCallback) => {
            mockElementEvents[eventType] = eventCallback;
        }
    };
    elementCallback(mockElement);
    assert.equal(typeof mockElementEvents.click, 'function');
    assert.equal(mockElementEvents.click.constructor.name, 'AsyncFunction');
    assert.deepEqual(clickCount, 0);
    assert.equal(runtimeUpdateCount, 0);
    assert.deepEqual(logs, []);

    // Call the element handler function
    const mockEvent = {};
    await mockElementEvents.click(mockEvent);
    assert.deepEqual(clickCount, 1);
    assert.equal(runtimeUpdateCount, 1);
    assert.deepEqual(logs, ['MarkdownUp: Error executing elementModelRender callback: BOOM!']);
});


//
// Local storage functions
//


test('script library, localStorageClear', () => {
    const runtime = testRuntime();
    runtime.options.window.localStorage.setItem('foo', 'bar');
    assert.equal(runtime.options.window.localStorage.getItem('foo'), 'bar');
    markdownScriptFunctions.localStorageClear([], runtime.options);
    assert.equal(runtime.options.window.localStorage.getItem('foo'), null);
});


test('script library, localStorageGet', () => {
    const runtime = testRuntime();
    assert.equal(markdownScriptFunctions.localStorageGet(['foo'], runtime.options), null);
    runtime.options.window.localStorage.setItem('foo', 'bar');
    assert.equal(markdownScriptFunctions.localStorageGet(['foo'], runtime.options), 'bar');
});


test('script library, localStorageSet', () => {
    const runtime = testRuntime();
    assert.equal(runtime.options.window.localStorage.getItem('foo'), null);
    markdownScriptFunctions.localStorageSet(['foo', 'bar'], runtime.options);
    assert.equal(runtime.options.window.localStorage.getItem('foo'), 'bar');
});


test('script library, localStorageRemove', () => {
    const runtime = testRuntime();
    runtime.options.window.localStorage.setItem('foo', 'bar');
    assert.equal(runtime.options.window.localStorage.getItem('foo'), 'bar');
    markdownScriptFunctions.localStorageRemove(['foo'], runtime.options);
    assert.equal(runtime.options.window.localStorage.getItem('foo'), null);
});


//
// Markdown functions
//


test('script library, markdownPrint', () => {
    const runtime = testRuntime();
    runtime.options.markdownOptions = {'headerIds': true};
    markdownScriptFunctions.markdownPrint(['# Title', ['', 'Hello\n\nWorld!']], runtime.options);
    assert.deepEqual(runtime.resetElements(), [
        [
            {
                'html': 'h1',
                'attr': {'id': 'title'},
                'elem': [
                    {'text': 'Title'}
                ]
            },
            {
                'html': 'p',
                'elem': [{'text': 'Hello'}]
            },
            {
                'html': 'p',
                'elem': [{'text': 'World!'}]
            }
        ]
    ]);
});


//
// Session storage functions
//


test('script library, sessionStorageClear', () => {
    const runtime = testRuntime();
    runtime.options.window.sessionStorage.setItem('foo', 'bar');
    assert.equal(runtime.options.window.sessionStorage.getItem('foo'), 'bar');
    markdownScriptFunctions.sessionStorageClear([], runtime.options);
    assert.equal(runtime.options.window.sessionStorage.getItem('foo'), null);
});


test('script library, sessionStorageGet', () => {
    const runtime = testRuntime();
    assert.equal(markdownScriptFunctions.sessionStorageGet(['foo'], runtime.options), null);
    runtime.options.window.sessionStorage.setItem('foo', 'bar');
    assert.equal(markdownScriptFunctions.sessionStorageGet(['foo'], runtime.options), 'bar');
});


test('script library, sessionStorageSet', () => {
    const runtime = testRuntime();
    assert.equal(runtime.options.window.sessionStorage.getItem('foo'), null);
    markdownScriptFunctions.sessionStorageSet(['foo', 'bar'], runtime.options);
    assert.equal(runtime.options.window.sessionStorage.getItem('foo'), 'bar');
});


test('script library, sessionStorageRemove', () => {
    const runtime = testRuntime();
    runtime.options.window.sessionStorage.setItem('foo', 'bar');
    assert.equal(runtime.options.window.sessionStorage.getItem('foo'), 'bar');
    markdownScriptFunctions.sessionStorageRemove(['foo'], runtime.options);
    assert.equal(runtime.options.window.sessionStorage.getItem('foo'), null);
});


//
// Song functions
//


// Helper to create test runtime options with a mock song playback that records its calls - a "play" call's "onEnded"
// is the last of the "ended" functions
function testSongRuntime(state = null) {
    const runtime = testRuntime();
    const calls = [];
    const ended = [];
    const logs = [];
    const updates = [];
    runtime.options.logFn = (message) => logs.push(message);
    runtime.options.runtimeUpdateFn = () => updates.push(true);
    runtime.options.song = {
        'close': (...args) => {
            calls.push(['close', ...args]);
        },
        'load': (...args) => {
            calls.push(['load', ...args]);
        },
        'pause': (...args) => {
            calls.push(['pause', ...args]);
        },
        'play': (song, key, onEnded) => {
            calls.push(['play', song, key]);
            ended.push(onEnded);
        },
        'resume': (...args) => {
            calls.push(['resume', ...args]);
        },
        'state': (...args) => {
            calls.push(['state', ...args]);
            return state;
        }
    };
    return {runtime, calls, ended, logs, updates};
}


test('script library, songClose', () => {
    const {runtime, calls} = testSongRuntime();
    assert.equal(markdownScriptFunctions.songClose([], runtime.options), undefined);
    assert.deepEqual(calls, [['close']]);
});


test('script library, songLoad', () => {
    const {runtime, calls} = testSongRuntime();
    assert.equal(markdownScriptFunctions.songLoad([], runtime.options), undefined);
    assert.equal(markdownScriptFunctions.songLoad(['# Song: Test'], runtime.options), undefined);
    assert.equal(markdownScriptFunctions.songLoad([{'title': 'Test'}], runtime.options), undefined);
    assert.deepEqual(calls, [
        ['load', null],
        ['load', '# Song: Test'],
        ['load', {'title': 'Test'}]
    ]);
});


test('script library, songLoad invalid', () => {
    const {runtime, calls} = testSongRuntime();
    assert.throws(
        () => {
            markdownScriptFunctions.songLoad([7], runtime.options);
        },
        {
            'name': 'ValueArgsError',
            'message': 'Invalid "song" argument value, 7'
        }
    );
    assert.deepEqual(calls, []);
});


test('script library, songPause', () => {
    const {runtime, calls} = testSongRuntime();
    assert.equal(markdownScriptFunctions.songPause([], runtime.options), undefined);
    assert.deepEqual(calls, [['pause']]);
});


test('script library, songPlay', async () => {
    const {runtime, calls, ended, logs, updates} = testSongRuntime();
    const errors = [];
    const callback = ([error], options) => {
        assert.equal(options, runtime.options);
        errors.push(error);
    };
    assert.equal(markdownScriptFunctions.songPlay(['# Song: Test'], runtime.options), undefined);
    assert.equal(markdownScriptFunctions.songPlay([{'title': 'Test'}, callback, {'id': 1}], runtime.options), undefined);
    assert.deepEqual(calls, [
        ['play', '# Song: Test', null],
        ['play', {'title': 'Test'}, {'id': 1}]
    ]);

    // A song with no callback function ends - its error is logged
    ended[0](null);
    ended[0]('The song is not valid');
    await runtime.eventQueue;
    assert.deepEqual(logs, ['MarkdownUp: Error playing song: The song is not valid']);
    assert.deepEqual(updates, []);

    // A song with a callback function ends - the callback function is called
    assert.equal(runtime.options.statementCount, undefined);
    ended[1](null);
    await runtime.eventQueue;
    assert.deepEqual(errors, [null]);
    assert.equal(runtime.options.statementCount, 0);
    assert.equal(updates.length, 1);
    ended[1]('The song is not valid');
    await runtime.eventQueue;
    assert.deepEqual(errors, [null, 'The song is not valid']);
    assert.deepEqual(logs, [
        'MarkdownUp: Error playing song: The song is not valid',
        'MarkdownUp: Error playing song: The song is not valid'
    ]);
    assert.equal(updates.length, 2);
});


test('script library, songPlay callback error', async () => {
    const {runtime, ended, logs, updates} = testSongRuntime();
    const callback = () => {
        throw new Error('BOOM!');
    };

    // The callback function's error is logged
    markdownScriptFunctions.songPlay(['# Song: Test', callback], runtime.options);
    ended[0](null);
    await runtime.eventQueue;
    assert.deepEqual(logs, ['MarkdownUp: Error executing songPlay callback: BOOM!']);
    assert.equal(updates.length, 1);

    // No logFn is provided - reaching it would throw, proving nothing was logged when debug is off
    delete runtime.options.logFn;
    runtime.options.debug = false;
    ended[0]('The song is not valid');
    await runtime.eventQueue;
    assert.equal(updates.length, 2);
});


test('script library, songPlay invalid', () => {
    const {runtime, calls} = testSongRuntime();
    for (const song of [null, 7, ['# Song: Test']]) {
        assert.throws(
            () => {
                markdownScriptFunctions.songPlay([song], runtime.options);
            },
            {
                'name': 'ValueArgsError',
                'message': `Invalid "song" argument value, ${JSON.stringify(song)}`
            }
        );
    }
    assert.throws(
        () => {
            markdownScriptFunctions.songPlay(['# Song: Test', 'callback'], runtime.options);
        },
        {
            'name': 'ValueArgsError',
            'message': 'Invalid "callback" argument value, "callback"'
        }
    );
    assert.deepEqual(calls, []);
});


test('script library, songResume', () => {
    const {runtime, calls} = testSongRuntime();
    assert.equal(markdownScriptFunctions.songResume([], runtime.options), undefined);
    assert.deepEqual(calls, [['resume']]);
});


test('script library, songState', () => {
    const {runtime, calls} = testSongRuntime();
    assert.equal(markdownScriptFunctions.songState([], runtime.options), null);
    assert.deepEqual(calls, [['state']]);

    const state = {'key': 'a', 'playing': true, 'time': 1.5, 'seconds': 90};
    const {'runtime': runtime2} = testSongRuntime(state);
    assert.deepEqual(markdownScriptFunctions.songState([], runtime2.options), state);
});


//
// Voice functions
//


// Helper to create test runtime options with a mock voice playback that records its calls
function testVoiceRuntime(state = null) {
    const runtime = testRuntime();
    const calls = [];
    runtime.options.voice = {
        'close': (...args) => {
            calls.push(['close', ...args]);
        },
        'load': (...args) => {
            calls.push(['load', ...args]);
        },
        'ready': (...args) => {
            calls.push(['ready', ...args]);
            return state !== null;
        },
        'say': (...args) => {
            calls.push(['say', ...args]);
        },
        'setText': (...args) => {
            calls.push(['setText', ...args]);
        },
        'speak': (...args) => {
            calls.push(['speak', ...args]);
        },
        'state': (...args) => {
            calls.push(['state', ...args]);
            return state;
        }
    };
    return [runtime, calls];
}


test('script library, voiceClose', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.equal(markdownScriptFunctions.voiceClose([], runtime.options), undefined);
    assert.deepEqual(calls, [['close']]);
});


test('script library, voiceLoad', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.equal(markdownScriptFunctions.voiceLoad([], runtime.options), undefined);
    assert.deepEqual(calls, [['load']]);
});


test('script library, voiceReady', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.equal(markdownScriptFunctions.voiceReady([], runtime.options), false);
    assert.deepEqual(calls, [['ready']]);

    const [runtime2, calls2] = testVoiceRuntime({'key': null, 'playing': true});
    assert.equal(markdownScriptFunctions.voiceReady([], runtime2.options), true);
    assert.deepEqual(calls2, [['ready']]);
});


test('script library, voiceSay', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.equal(markdownScriptFunctions.voiceSay(['Hello!'], runtime.options), undefined);
    assert.equal(markdownScriptFunctions.voiceSay(['Go!', 'james', 'shouting', 1.2], runtime.options), undefined);
    assert.deepEqual(calls, [
        ['say', 'Hello!', null, 'neutral', 1],
        ['say', 'Go!', 'james', 'shouting', 1.2]
    ]);
});


test('script library, voiceSay invalid', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.throws(
        () => {
            markdownScriptFunctions.voiceSay(['Hello!', null, 'neutral', 3], runtime.options);
        },
        {
            'name': 'ValueArgsError',
            'message': 'Invalid "rate" argument value, 3'
        }
    );
    assert.deepEqual(calls, []);
});


test('script library, voiceSetText', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.equal(markdownScriptFunctions.voiceSetText(['Hello!'], runtime.options), undefined);
    assert.equal(markdownScriptFunctions.voiceSetText(['Hello! Bye', false], runtime.options), undefined);
    assert.deepEqual(calls, [
        ['setText', 'Hello!', true],
        ['setText', 'Hello! Bye', false]
    ]);
});


test('script library, voiceSetText invalid', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.throws(
        () => {
            markdownScriptFunctions.voiceSetText([null], runtime.options);
        },
        {
            'name': 'ValueArgsError',
            'message': 'Invalid "text" argument value, null'
        }
    );
    assert.deepEqual(calls, []);
});


test('script library, voiceSpeak', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.equal(markdownScriptFunctions.voiceSpeak(['Hello!'], runtime.options), undefined);
    assert.equal(markdownScriptFunctions.voiceSpeak(['Hello! Bye', false, {'id': 1}], runtime.options), undefined);
    assert.deepEqual(calls, [
        ['speak', 'Hello!', true, null],
        ['speak', 'Hello! Bye', false, {'id': 1}]
    ]);
});


test('script library, voiceSpeak invalid', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.throws(
        () => {
            markdownScriptFunctions.voiceSpeak([7], runtime.options);
        },
        {
            'name': 'ValueArgsError',
            'message': 'Invalid "text" argument value, 7'
        }
    );
    assert.deepEqual(calls, []);
});


test('script library, voiceState', () => {
    const [runtime, calls] = testVoiceRuntime();
    assert.equal(markdownScriptFunctions.voiceState([], runtime.options), null);
    assert.deepEqual(calls, [['state']]);

    const [runtime2, calls2] = testVoiceRuntime({'key': 'a', 'playing': true});
    assert.deepEqual(markdownScriptFunctions.voiceState([], runtime2.options), {'key': 'a', 'playing': true});
    assert.deepEqual(calls2, [['state']]);
});


//
// Window functions
//


test('script library, windowClipboardRead', async () => {
    const runtime = testRuntime();
    runtime.options.window.navigator.clipboard = {
        'readText': () => 'Hello!'
    };
    assert.equal(await markdownScriptFunctions.windowClipboardRead([], runtime.options), 'Hello!');
});


test('script library, windowClipboardWrite', async () => {
    const runtime = testRuntime();
    const writeCalls = [];
    runtime.options.window.navigator.clipboard = {
        'write': (clipboardItems) => {
            writeCalls.push(clipboardItems[0].types);
        }
    };

    class MockClipboardItem {
        constructor(data) {
            this.types = Object.keys(data);
        }
    };
    runtime.options.window.ClipboardItem = MockClipboardItem;

    assert.equal(await markdownScriptFunctions.windowClipboardWrite(['Hello!'], runtime.options), undefined);
    assert.deepEqual(writeCalls, [['text/plain']]);
});


test('script library, windowClipboardWrite SVG', async () => {
    const runtime = testRuntime();
    const writeCalls = [];
    runtime.options.window.navigator.clipboard = {
        'write': (clipboardItems) => {
            writeCalls.push(clipboardItems[0].types);
        }
    };

    class MockClipboardItem {
        constructor(data) {
            this.types = Object.keys(data);
        }
    };
    runtime.options.window.ClipboardItem = MockClipboardItem;

    assert.equal(await markdownScriptFunctions.windowClipboardWrite(['<svg>', 'image/svg+xml'], runtime.options), undefined);
    assert.deepEqual(writeCalls, [['image/svg+xml']]);
});


test('script library, windowClipboardWrite binary', async () => {
    const runtime = testRuntime();
    const writeCalls = [];
    runtime.options.window.navigator.clipboard = {
        'write': (clipboardItems) => {
            writeCalls.push(clipboardItems[0].data);
        }
    };

    class MockClipboardItem {
        constructor(data) {
            this.data = data;
        }
    };
    runtime.options.window.ClipboardItem = MockClipboardItem;

    // Byte value array
    assert.equal(await markdownScriptFunctions.windowClipboardWrite([[0, 128, 255], 'image/png'], runtime.options), undefined);
    assert.equal(writeCalls.length, 1);
    let blob = writeCalls[0]['image/png'];
    assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())], [0, 128, 255]);
    assert.equal(blob.type, 'image/png');

    // Text is written unchanged
    assert.equal(await markdownScriptFunctions.windowClipboardWrite(['Hello!'], runtime.options), undefined);
    blob = writeCalls[1]['text/plain'];
    assert.equal(await blob.text(), 'Hello!');

    // Invalid data
    for (const text of [null, 7, {}, [256], [-1], [1.5], ['x'], [null], [true]]) {
        await assert.rejects(
            async () => {
                await markdownScriptFunctions.windowClipboardWrite([text], runtime.options);
                /* c8 ignore next */
            },
            {
                'name': 'ValueArgsError',
                'message': `Invalid "text" argument value, ${JSON.stringify(text)}`
            }
        );
    }
    assert.equal(writeCalls.length, 2);
});


test('script library, windowHeight', () => {
    const runtime = testRuntime();
    assert.equal(markdownScriptFunctions.windowHeight([], runtime.options), 768);
});


test('script library, windowKeyState', () => {
    const runtime = testRuntime();
    const keyState = {};
    runtime.options.keyStateFn = () => keyState;
    const windowKeyState = (...args) => markdownScriptFunctions.windowKeyState(args, runtime.options);

    // No key is down
    assert.equal(windowKeyState('ArrowUp'), false);

    // The key is down with no modifiers held
    keyState.ArrowUp = true;
    assert.equal(windowKeyState('ArrowUp'), true);
    assert.equal(windowKeyState('ArrowDown'), false);

    // A modifier is held but not requested - the exact match fails
    keyState.ctrl = true;
    assert.equal(windowKeyState('ArrowUp'), false);
    assert.equal(windowKeyState('ArrowUp', true, false, false, false), true);

    // A modifier is requested but not held - the exact match fails
    keyState.ctrl = false;
    assert.equal(windowKeyState('ArrowUp', true, false, false, false), false);

    // All modifiers are requested and held
    keyState.ctrl = true;
    keyState.shift = true;
    keyState.alt = true;
    keyState.meta = true;
    assert.equal(windowKeyState('ArrowUp', true, true, true, true), true);

    // Each modifier in turn mismatches (the prior modifiers match so we reach it)
    keyState.shift = false;
    assert.equal(windowKeyState('ArrowUp', true, true, true, true), false);
    keyState.shift = true;
    keyState.alt = false;
    assert.equal(windowKeyState('ArrowUp', true, true, true, true), false);
    keyState.alt = true;
    keyState.meta = false;
    assert.equal(windowKeyState('ArrowUp', true, true, true, true), false);

    // A released key is no longer down
    keyState.meta = true;
    keyState.ArrowUp = false;
    assert.equal(windowKeyState('ArrowUp', true, true, true, true), false);
});


// Create a mock Web Audio context that records the scheduled tones, filters, and gains
const mockAudioContext = (state = 'running') => {
    const tones = [];
    const filters = [];
    const gains = [];
    const makeParam = () => {
        const param = {'sets': [], 'ramps': []};
        param.setValueAtTime = (value) => param.sets.push(value);
        param.exponentialRampToValueAtTime = (value) => param.ramps.push(value);
        return param;
    };
    const context = {
        state,
        'currentTime': 10,
        'destination': {'destination': true},
        'resumeCount': 0,
        'resume': () => {
            context.resumeCount += 1;
        },
        'createBufferSource': () => {
            const source = {'connect': () => null};
            source.start = (start) => {
                source.startTime = start;
            };
            source.stop = (stop) => {
                tones.push({'type': 'noise', 'start': source.startTime, 'stop': stop});
            };
            return source;
        },
        'createBiquadFilter': () => {
            const filter = {'frequency': {}, 'connect': () => null};
            filters.push(filter);
            return filter;
        },
        'createGain': () => {
            const gain = {'gain': makeParam(), 'connect': () => null};
            gains.push(gain);
            return gain;
        },
        'createOscillator': () => {
            const oscillator = {'frequency': makeParam(), 'connect': () => null};
            oscillator.start = (start) => {
                oscillator.startTime = start;
            };
            oscillator.stop = (stop) => {
                tones.push({
                    'type': oscillator.type,
                    'frequency': oscillator.frequency.sets[0],
                    'frequencyEnd': oscillator.frequency.ramps.length === 0 ? null : oscillator.frequency.ramps[0],
                    'start': oscillator.startTime,
                    'stop': stop
                });
            };
            return oscillator;
        }
    };
    return {context, tones, filters, gains};
};


test('script library, windowPlaySound', () => {
    const runtime = testRuntime();
    const {context, tones, filters} = mockAudioContext('suspended');
    runtime.options.audioContextFn = () => context;

    assert.equal(markdownScriptFunctions.windowPlaySound(['beep'], runtime.options), undefined);

    // The suspended context was resumed and the single, unfiltered "beep" tone was scheduled
    assert.equal(context.resumeCount, 1);
    assert.deepEqual(tones, [
        {'type': 'sine', 'frequency': 880, 'frequencyEnd': null, 'start': 10, 'stop': 10.18}
    ]);
    assert.deepEqual(filters, []);
});


test('script library, windowPlaySound volume', () => {
    const runtime = testRuntime();
    const {context, gains} = mockAudioContext();
    runtime.options.audioContextFn = () => context;

    // Full volume, half volume, and zero volume (a gain's exponential ramp can't reach zero)
    assert.equal(markdownScriptFunctions.windowPlaySound(['warning'], runtime.options), undefined);
    assert.equal(markdownScriptFunctions.windowPlaySound(['warning', 0.5], runtime.options), undefined);
    assert.equal(markdownScriptFunctions.windowPlaySound(['beep', 0], runtime.options), undefined);
    assert.deepEqual(gains.map((gain) => gain.gain.ramps), [
        [0.4, 0.0001], [0.4, 0.0001],
        [0.2, 0.0001], [0.2, 0.0001],
        [0.0001, 0.0001]
    ]);

    // Invalid volume
    for (const volume of [1.1, -0.1, '1']) {
        assert.throws(
            () => {
                markdownScriptFunctions.windowPlaySound(['beep', volume], runtime.options);
            },
            {
                'name': 'ValueArgsError',
                'message': `Invalid "volume" argument value, ${JSON.stringify(volume)}`
            }
        );
    }
});


test('script library, windowPlaySound sequence', () => {
    const runtime = testRuntime();
    const {context, tones} = mockAudioContext();
    runtime.options.audioContextFn = () => context;

    assert.equal(markdownScriptFunctions.windowPlaySound(['warning'], runtime.options), undefined);

    // The running context was not resumed; both tones scheduled with the second offset by its gap
    assert.equal(context.resumeCount, 0);
    assert.deepEqual(tones, [
        {'type': 'triangle', 'frequency': 440, 'frequencyEnd': null, 'start': 10, 'stop': 10.16},
        {'type': 'triangle', 'frequency': 440, 'frequencyEnd': null, 'start': 10.24, 'stop': 10.4}
    ]);
});


test('script library, windowPlaySound pitch sweep', () => {
    const runtime = testRuntime();
    const {context, tones, filters} = mockAudioContext();
    runtime.options.audioContextFn = () => context;

    assert.equal(markdownScriptFunctions.windowPlaySound(['drumKick'], runtime.options), undefined);

    // The "drumKick" is a single sine tone whose pitch ramps down
    assert.deepEqual(tones, [
        {'type': 'sine', 'frequency': 150, 'frequencyEnd': 50, 'start': 10, 'stop': 10.18}
    ]);
    assert.deepEqual(filters, []);
});


test('script library, windowPlaySound noise', () => {
    const runtime = testRuntime();
    const {context, tones, filters} = mockAudioContext();
    runtime.options.audioContextFn = () => context;
    let noiseBufferCount = 0;
    runtime.options.audioNoiseBufferFn = () => {
        noiseBufferCount += 1;
        return {'noiseBuffer': true};
    };

    assert.equal(markdownScriptFunctions.windowPlaySound(['drumHihat'], runtime.options), undefined);

    // "drumHihat" is a filtered noise burst sourced from the application's shared noise buffer
    assert.deepEqual(tones, [
        {'type': 'noise', 'start': 10, 'stop': 10.05}
    ]);
    assert.deepEqual(filters.map((filter) => ({'type': filter.type, 'frequency': filter.frequency.value})), [
        {'type': 'highpass', 'frequency': 7000}
    ]);
    assert.equal(noiseBufferCount, 1);
});


test('script library, windowPlaySound unknown', () => {
    const runtime = testRuntime();
    const logs = [];
    runtime.options.logFn = (message) => logs.push(message);

    // No audioContextFn is provided - reaching it would throw, proving the unknown sound was ignored
    assert.equal(markdownScriptFunctions.windowPlaySound(['unknown'], runtime.options), undefined);

    assert.deepEqual(logs, ['MarkdownUp: Unknown windowPlaySound sound "unknown"']);
});


test('script library, windowPlaySound unknown no debug', () => {
    const runtime = testRuntime();
    runtime.options.debug = false;

    // No logFn is provided - reaching it would throw, proving nothing was logged when debug is off
    assert.equal(markdownScriptFunctions.windowPlaySound(['unknown'], runtime.options), undefined);
});


test('script library, windowSetLocation', () => {
    const runtime = testRuntime();
    assert.equal(runtime.windowLocation, null);
    markdownScriptFunctions.windowSetLocation(['/other'], runtime.options);
    assert.equal(runtime.windowLocation, '/other');
    markdownScriptFunctions.windowSetLocation(['other'], runtime.options);
    assert.equal(runtime.windowLocation, '/foo/other');
});


test('script library, windowSetResize', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;

    assert.equal(runtime.windowResize, null);
    assert.equal(runtime.options.statementCount, undefined);

    let onsizeCount = 0;
    const onsize = () => ++onsizeCount;
    markdownScriptFunctions.windowSetResize([onsize], runtime.options);

    assert.equal(typeof runtime.windowResize, 'function');
    assert.equal(runtime.windowResize.constructor.name, 'AsyncFunction');
    assert.equal(runtime.options.statementCount, undefined);
    assert.equal(runtimeUpdateCount, 0);
    assert.equal(onsizeCount, 0);

    await runtime.windowResize();
    assert.equal(runtime.options.statementCount, 0);
    assert.equal(runtimeUpdateCount, 1);
    assert.equal(onsizeCount, 1);
});


test('script library, windowSetResize async', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;

    assert.equal(runtime.windowResize, null);
    assert.equal(runtime.options.statementCount, undefined);

    let onsizeCount = 0;
    // eslint-disable-next-line require-await
    const onsize = async () => ++onsizeCount;
    markdownScriptFunctions.windowSetResize([onsize], runtime.options);

    assert.equal(typeof runtime.windowResize, 'function');
    assert.equal(runtime.windowResize.constructor.name, 'AsyncFunction');
    assert.equal(runtime.options.statementCount, undefined);
    assert.equal(runtimeUpdateCount, 0);
    assert.equal(onsizeCount, 0);

    await runtime.windowResize();
    assert.equal(runtime.options.statementCount, 0);
    assert.equal(runtimeUpdateCount, 1);
    assert.equal(onsizeCount, 1);
});


test('script library, windowSetResize callback error', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;
    const logs = [];
    runtime.options.logFn = (message) => logs.push(message);

    assert.equal(runtime.windowResize, null);
    assert.equal(runtime.options.statementCount, undefined);

    let onsizeCount = 0;
    const onsize = () => {
        ++onsizeCount;
        throw new Error('BOOM!');
    };
    markdownScriptFunctions.windowSetResize([onsize], runtime.options);

    assert.equal(typeof runtime.windowResize, 'function');
    assert.equal(runtime.windowResize.constructor.name, 'AsyncFunction');
    assert.equal(runtime.options.statementCount, undefined);
    assert.equal(runtimeUpdateCount, 0);
    assert.deepEqual(logs, []);
    assert.equal(onsizeCount, 0);

    await runtime.windowResize();
    assert.equal(runtime.options.statementCount, 0);
    assert.equal(runtimeUpdateCount, 1);
    assert.deepEqual(logs, ['MarkdownUp: Error executing windowSetResize callback: BOOM!']);
    assert.equal(onsizeCount, 1);
});


test('script library, windowSetTimeout', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;

    assert.equal(runtime.windowTimeout, null);
    assert.equal(runtime.options.statementCount, undefined);

    let ontimeCount = 0;
    const ontime = () => ++ontimeCount;
    markdownScriptFunctions.windowSetTimeout([ontime, 1000], runtime.options);

    assert.equal(typeof runtime.windowTimeout[0], 'function');
    assert.equal(runtime.windowTimeout[0].constructor.name, 'AsyncFunction');
    assert.equal(runtime.windowTimeout[1], 1000);
    assert.equal(runtime.options.statementCount, undefined);
    assert.equal(runtimeUpdateCount, 0);
    assert.equal(ontimeCount, 0);

    await runtime.windowTimeout[0]();
    assert.equal(runtime.options.statementCount, 0);
    assert.equal(runtimeUpdateCount, 1);
    assert.equal(ontimeCount, 1);
});


test('script library, windowSetTimeout async', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;

    assert.equal(runtime.windowTimeout, null);
    assert.equal(runtime.options.statementCount, undefined);

    let ontimeCount = 0;
    // eslint-disable-next-line require-await
    const ontime = async () => ++ontimeCount;
    markdownScriptFunctions.windowSetTimeout([ontime, 1000], runtime.options);

    assert.equal(typeof runtime.windowTimeout[0], 'function');
    assert.equal(runtime.windowTimeout[0].constructor.name, 'AsyncFunction');
    assert.equal(runtime.windowTimeout[1], 1000);
    assert.equal(runtime.options.statementCount, undefined);
    assert.equal(runtimeUpdateCount, 0);
    assert.equal(ontimeCount, 0);

    await runtime.windowTimeout[0]();
    assert.equal(runtime.options.statementCount, 0);
    assert.equal(runtimeUpdateCount, 1);
    assert.equal(ontimeCount, 1);
});


test('script library, windowSetTimeout callback error', async () => {
    const runtime = testRuntime();
    let runtimeUpdateCount = 0;
    runtime.options.runtimeUpdateFn = () => ++runtimeUpdateCount;
    const logs = [];
    runtime.options.logFn = (message) => logs.push(message);

    assert.equal(runtime.windowTimeout, null);
    assert.equal(runtime.options.statementCount, undefined);

    let ontimeCount = 0;
    const ontime = () => {
        ++ontimeCount;
        throw new Error('BOOM!');
    };
    markdownScriptFunctions.windowSetTimeout([ontime, 1000], runtime.options);

    assert.equal(typeof runtime.windowTimeout[0], 'function');
    assert.equal(runtime.windowTimeout[0].constructor.name, 'AsyncFunction');
    assert.equal(runtime.windowTimeout[1], 1000);
    assert.equal(runtime.options.statementCount, undefined);
    assert.equal(runtimeUpdateCount, 0);
    assert.deepEqual(logs, []);
    assert.equal(ontimeCount, 0);

    await runtime.windowTimeout[0]();
    assert.equal(runtime.options.statementCount, 0);
    assert.equal(runtimeUpdateCount, 1);
    assert.deepEqual(logs, ['MarkdownUp: Error executing windowSetTimeout callback: BOOM!']);
    assert.equal(ontimeCount, 1);
});


test('script library, windowURLObject', async () => {
    const runtime = testRuntime();

    runtime.options.window.URL.createObjectURL = (blob) => {
        createObjectURLCalls.unshift(blob);
        return `<obj>`;
    };
    const createObjectURLCalls = [];

    // Default content type
    assert.equal(markdownScriptFunctions.windowURLObject(['The file text'], runtime.options), '<obj>');
    let [blob] = createObjectURLCalls;
    assert.equal(await blob.text(), 'The file text');
    assert.equal(await blob.type, 'text/plain');

    // With content type
    assert.equal(markdownScriptFunctions.windowURLObject(['The file text', 'text/markdown'], runtime.options), '<obj>');
    [blob] = createObjectURLCalls;
    assert.equal(await blob.text(), 'The file text');
    assert.equal(await blob.type, 'text/markdown');

    // Byte value array
    assert.equal(markdownScriptFunctions.windowURLObject([[0, 128, 255], 'application/octet-stream'], runtime.options), '<obj>');
    [blob] = createObjectURLCalls;
    assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())], [0, 128, 255]);
    assert.equal(await blob.type, 'application/octet-stream');

    // Empty byte value array
    assert.equal(markdownScriptFunctions.windowURLObject([[]], runtime.options), '<obj>');
    [blob] = createObjectURLCalls;
    assert.equal(blob.size, 0);

    // Invalid data
    for (const data of [null, 7, {}, [256], [-1], [1.5], ['x'], [null], [true]]) {
        assert.throws(
            () => {
                markdownScriptFunctions.windowURLObject([data], runtime.options);
            },
            {
                'name': 'ValueArgsError',
                'message': `Invalid "data" argument value, ${JSON.stringify(data)}`
            }
        );
    }
});


test('script library, windowWidth', () => {
    const runtime = testRuntime();
    assert.equal(markdownScriptFunctions.windowWidth([], runtime.options), 1024);
});
