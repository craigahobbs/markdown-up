// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

import {fileTextDelete, fileTextGet, fileTextSet} from '../lib/fileStore.js';
import {MockIndexedDB} from './fileStoreMock.js';
import {strict as assert} from 'node:assert';
import test from 'node:test';


test('fileStore', async () => {
    const indexedDB = new MockIndexedDB();
    const window = {indexedDB};
    assert.equal(await fileTextGet(window, 'a'), null);
    assert.deepEqual(Object.keys(indexedDB.stores), ['files']);
    assert.equal(await fileTextSet(window, 'a', '# A'), true);
    assert.equal(await fileTextSet(window, 'b', '# B'), true);
    assert.equal(await fileTextGet(window, 'a'), '# A');
    assert.equal(await fileTextDelete(window, 'a'), null);
    assert.equal(await fileTextGet(window, 'a'), null);
    assert.equal(await fileTextGet(window, 'b'), '# B');
    assert.equal(indexedDB.closed, 7);
});


test('fileStore, errors', async () => {
    const indexedDB = new MockIndexedDB();
    const window = {indexedDB};
    assert.equal(await fileTextSet(window, 'a', '# A'), true);
    for (const error of ['open', 'openError', 'transaction', 'abort']) {
        indexedDB.error = error;
        assert.equal(await fileTextGet(window, 'a'), null);
        assert.equal(await fileTextSet(window, 'a', '# A2'), false);
    }
    indexedDB.error = null;
    assert.equal(await fileTextGet(window, 'a'), '# A');
    assert.equal(indexedDB.closed, 6);
});


test('fileStore, no IndexedDB', async () => {
    const window = {};
    assert.equal(await fileTextGet(window, 'a'), null);
    assert.equal(await fileTextSet(window, 'a', '# A'), false);
});
