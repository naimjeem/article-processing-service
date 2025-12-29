const { analyzeArticle } = require('../src/lib/analyzer');

describe('Text Analyzer', () => {
    test('correctly counts words', () => {
        const text = "Hello world this is a test";
        const result = analyzeArticle(text);
        expect(result.wordCount).toBe(6);
    });

    test('correctly counts unique words', () => {
        const text = "hello World hello test";
        const result = analyzeArticle(text);
        expect(result.distinctWordCount).toBe(3); // distinct: hello, world, test
    });

    test('correctly counts paragraphs', () => {
        const text = "Para 1\n\nPara 2\n\nPara 3";
        const result = analyzeArticle(text);
        expect(result.paragraphCount).toBe(3);
    });

    test('finds longest word', () => {
        const text = "The quick brown elephant jumped";
        const result = analyzeArticle(text);
        expect(result.longestWord).toBe('elephant');
    });

    test('handles empty input', () => {
        const result = analyzeArticle("");
        expect(result.wordCount).toBe(0);
        expect(result.distinctWordCount).toBe(0);
    });
});
