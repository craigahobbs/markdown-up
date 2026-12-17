// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE


// A mock IndexedDB (window.indexedDB) - its database's object stores are maps, and its transactions complete
// asynchronously. Set "error" to make it fail: "open" (open throws), "openError" (the open request fails),
// "transaction" (transaction throws), or "abort" (the transaction aborts).
export class MockIndexedDB {
    constructor() {
        this.stores = null;
        this.error = null;
        this.closed = 0;
    }

    open(name, version) {
        if (this.error === 'open') {
            throw new Error(`Could not open ${name} ${version}`);
        }
        const opening = {'result': null};
        setTimeout(() => {
            if (this.error === 'openError') {
                opening.onerror();
                return;
            }
            opening.result = this.database();
            if (this.stores === null) {
                this.stores = {};
                opening.onupgradeneeded();
            }
            opening.onsuccess();
        });
        return opening;
    }

    database() {
        return {
            'createObjectStore': (storeName) => {
                this.stores[storeName] = new Map();
            },
            'transaction': (storeName) => {
                if (this.error === 'transaction') {
                    throw new Error('Could not create transaction');
                }
                const transaction = {};
                const store = this.stores[storeName];
                const request = {'result': undefined};
                const writes = [];
                transaction.objectStore = () => ({
                    'get': (key) => {
                        request.result = store.get(key);
                        return request;
                    },
                    'put': (value, key) => {
                        writes.push(() => store.set(key, value));
                        request.result = key;
                        return request;
                    },
                    'delete': (key) => {
                        writes.push(() => store.delete(key));
                        return request;
                    }
                });

                // An aborted transaction's writes are rolled back
                setTimeout(() => {
                    if (this.error === 'abort') {
                        transaction.onabort();
                    } else {
                        for (const write of writes) {
                            write();
                        }
                        transaction.oncomplete();
                    }
                });
                return transaction;
            },
            'close': () => {
                this.closed += 1;
            }
        };
    }
}
