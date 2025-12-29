const { InMemoryCache, FileBasedCache } = require('../src/lib/cache');
const fs = require('fs');

describe('InMemoryCache', () => {
    test('sets and gets values', () => {
        const cache = new InMemoryCache(60);
        cache.set('key1', 'value1');
        expect(cache.get('key1')).toBe('value1');
    });

    test('returns null for missing key', () => {
        const cache = new InMemoryCache(60);
        expect(cache.get('missing')).toBeNull();
    });

    test('expires items', async () => {
        const cache = new InMemoryCache(0.1); // 100ms
        cache.set('key1', 'value1');

        await new Promise(r => setTimeout(r, 150));

        expect(cache.get('key1')).toBeNull();
    });
});

describe('FileBasedCache', () => {
    const testFile = 'test_cache.json';

    afterEach(() => {
        if (fs.existsSync(testFile)) fs.unlinkSync(testFile);
    });

    test('persists data to file', () => {
        const cache = new FileBasedCache(60, testFile);
        cache.set('fileKey', 'fileData');

        // Read file directly to verify
        const content = JSON.parse(fs.readFileSync(testFile, 'utf8'));
        expect(content['fileKey'].value).toBe('fileData');
    });

    test('retrieves data from file', () => {
        const cache = new FileBasedCache(60, testFile);
        cache.set('fileKey', 'readMe');

        const cache2 = new FileBasedCache(60, testFile); // New instance
        expect(cache2.get('fileKey')).toBe('readMe');
    });

    test('expires items from file', async () => {
        const cache = new FileBasedCache(0.1, testFile);
        cache.set('expireKey', 'gone');

        await new Promise(r => setTimeout(r, 150));

        expect(cache.get('expireKey')).toBeNull();
    });
});
