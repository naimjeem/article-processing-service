const fs = require('fs');
const path = require('path');

class Cache {
    constructor(ttlSeconds = 300) { // Default 5 mins TTL
        this.ttlSeconds = ttlSeconds;
    }

    set(key, value) {
        throw new Error('Method not implemented');
    }

    get(key) {
        throw new Error('Method not implemented');
    }

    getAll() {
        throw new Error('Method not implemented');
    }

    getExpiry() {
        return Date.now() + (this.ttlSeconds * 1000);
    }
}

class InMemoryCache extends Cache {
    constructor(ttlSeconds) {
        super(ttlSeconds);
        this.store = new Map();
    }

    set(key, value) {
        this.store.set(key, {
            value,
            expiry: this.getExpiry()
        });
    }

    getAll() {
        const results = {};
        for (const [key, item] of this.store.entries()) {
            if (Date.now() <= item.expiry) {
                results[key] = item.value;
            } else {
                this.store.delete(key);
            }
        }
        return results;
    }

    get(key) {
        const item = this.store.get(key);
        if (!item) return null;

        if (Date.now() > item.expiry) {
            this.store.delete(key);
            return null;
        }

        return item.value;
    }
}

class FileBasedCache extends Cache {
    constructor(ttlSeconds, filePath = 'cache_store.json') {
        super(ttlSeconds);
        this.filePath = path.resolve(process.cwd(), filePath);
        this.ensureFile();
    }

    ensureFile() {
        if (!fs.existsSync(this.filePath)) {
            fs.writeFileSync(this.filePath, JSON.stringify({}));
        }
    }

    readStore() {
        try {
            const data = fs.readFileSync(this.filePath, 'utf8');
            return JSON.parse(data);
        } catch (err) {
            console.error('Error reading cache file:', err);
            return {};
        }
    }

    writeStore(store) {
        try {
            fs.writeFileSync(this.filePath, JSON.stringify(store, null, 2));
        } catch (err) {
            console.error('Error writing to cache file:', err);
        }
    }

    set(key, value) {
        const store = this.readStore();
        store[key] = {
            value,
            expiry: this.getExpiry()
        };
        this.writeStore(store);
    }

    getAll() {
        const store = this.readStore();
        const results = {};
        let changed = false;

        for (const key in store) {
            const item = store[key];
            if (Date.now() <= item.expiry) {
                results[key] = item.value;
            } else {
                delete store[key];
                changed = true;
            }
        }

        if (changed) {
            this.writeStore(store);
        }

        return results;
    }

    get(key) {
        const store = this.readStore();
        const item = store[key];

        if (!item) return null;

        if (Date.now() > item.expiry) {
            delete store[key];
            this.writeStore(store);
            return null;
        }

        return item.value;
    }
}

module.exports = {
    InMemoryCache,
    FileBasedCache
};
