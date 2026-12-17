// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

/** @module lib/fileStore */


// The text of the files opened (and the Markdown pasted) in MarkdownUp, by file ID, in the browser's IndexedDB - local
// storage's few megabytes would hold only a handful of documents. IndexedDB may be unavailable (or fail), in which case
// a file's text isn't stored.


// The database's name and its object store's
const databaseName = 'MarkdownUp';
const storeName = 'files';


/**
 * Get a file's text
 *
 * @param {Object} window - The web browser window object
 * @param {string} id - The file ID
 * @returns {Promise<?string>} The file's text - null if it's not stored
 */
export function fileTextGet(window, id) {
    return fileStoreRequest(window, 'readonly', (store) => store.get(id));
}


/**
 * Store a file's text
 *
 * @param {Object} window - The web browser window object
 * @param {string} id - The file ID
 * @param {string} text - The file's text
 * @returns {Promise<boolean>} True if the file's text is stored
 */
export async function fileTextSet(window, id, text) {
    return (await fileStoreRequest(window, 'readwrite', (store) => store.put(text, id))) !== null;
}


/**
 * Delete a file's text
 *
 * @param {Object} window - The web browser window object
 * @param {string} id - The file ID
 * @returns {Promise<null>}
 */
export function fileTextDelete(window, id) {
    return fileStoreRequest(window, 'readwrite', (store) => store.delete(id));
}


// Make a request of the object store, in a transaction of the database - resolves to the request's result when the
// transaction completes, or to null if it fails (a failed request aborts its transaction) or the request's result is
// undefined. The database is opened for the request, so there's no connection to lose (Safari can lose its IndexedDB
// server).
function fileStoreRequest(window, mode, requestFn) {
    return new Promise((resolve) => {
        const fail = () => resolve(null);
        try {
            const opening = window.indexedDB.open(databaseName, 1);
            opening.onupgradeneeded = () => opening.result.createObjectStore(storeName);
            opening.onerror = fail;
            opening.onsuccess = () => {
                const database = opening.result;
                try {
                    const transaction = database.transaction(storeName, mode);
                    const request = requestFn(transaction.objectStore(storeName));
                    transaction.oncomplete = () => resolve(request.result ?? null);
                    transaction.onabort = fail;
                } catch {
                    fail();
                }
                database.close();
            };
        } catch {
            fail();
        }
    });
}
