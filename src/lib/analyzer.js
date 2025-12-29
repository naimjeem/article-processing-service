/**
 * Article Text Analyzer
 */

function countWords(text) {
    if (!text) return 0;
    // Split by whitespace and filter out empty strings
    return text.trim().split(/\s+/).length;
}

function countParagraphs(text) {
    if (!text) return 0;
    // Split by double newline to identify paragraphs, ignoring empty ones
    return text.split(/\n\s*\n/).filter(p => p.trim().length > 0).length;
}

function extractUniqueWords(text) {
    if (!text) return 0;
    // Normalize text: lowercase, remove punctuation (basic regex), split
    const words = text.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 0);
    return new Set(words).size;
}

function findLongestWord(text) {
    if (!text) return '';
    const words = text.replace(/[^\w\s-]/g, '').split(/\s+/).filter(w => w.length > 0);
    let longest = '';
    for (const word of words) {
        if (word.length > longest.length) {
            longest = word;
        }
    }
    return longest;
}

function analyzeArticle(text) {
    return {
        wordCount: countWords(text),
        distinctWordCount: extractUniqueWords(text),
        paragraphCount: countParagraphs(text),
        longestWord: findLongestWord(text)
    };
}

module.exports = {
    analyzeArticle
};
