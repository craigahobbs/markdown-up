// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

// The MarkdownUp voice playback - text read aloud with PicoVox speech synthesis and Web Audio. The playback's text may
// grow as it plays (e.g., a response that's still generating): the text's last sentence is held back until the text is
// final, and if playback reaches the end of the text before it's final, it pauses. The playback plays as the browser's
// media - a media element plays with its audio context - so it plays on in the background, and the operating system's
// media controls are the page's. Apart from the playback, there are the voice lines - text said aloud in a voice and a
// speaking style (e.g., a film's dialogue), each over any others.

import {speechText, splitSentences} from '../picovox/lib/sentences.js';
import {encodeWav} from '../picovox/lib/wav.js';


// The voice playback sample rate (Hz) - PicoVox's own. The audio context runs at it, so the blocks join exactly.
const voiceSampleRate = 24000;


// The playback timing (s) - how far ahead of the audio context's time a block starts, and how far ahead of playback
// synthesis runs
const playbackLead = 0.05;
const playbackAhead = 4;


// The silence that the playback's media element loops (s), and its sample rate (Hz) - a browser doesn't treat a few
// seconds of audio as media
const silenceSeconds = 6;
const silenceSampleRate = 8000;


// The default speaking rate (characters per second, at the normal speaking rate), and the speech (s) that it weighs as
// when it's blended with the measured speaking rate
const defaultCharsPerSecond = 14;
const defaultCharsSeconds = 60;


// The noise seed of the text's first sentence (sentence i is rendered with seed + i)
const playbackSeed = 1000;


// Skip back goes to the previous section (or sentence) within this many seconds of a section's (or sentence's) start -
// otherwise, to its start
const skipBackSeconds = 2;


// How long a voice line waits for its audio context to run (ms) - a line that can't be heard (the browser hasn't let the
// audio start) is dropped
const lineStartMs = 250;


// The voice playback speaking rates
export const voiceRates = [0.8, 1, 1.1, 1.2, 1.5];


// The default speaking style
const voiceDefaultStyle = 'neutral';


// The default male voice (the default voice) and the default female voice
const voiceDefaultMale = 'michael';
const voiceDefaultFemale = 'sarah';


// The voice label overrides - PicoVox's "male" and "female" voices are named
const voiceLabels = {'male': 'John', 'female': 'Mary'};


// The element model HTML tags that continue a paragraph's text
const inlineTags = new Set([
    'a', 'abbr', 'b', 'bdi', 'bdo', 'cite', 'code', 'del', 'dfn', 'em', 'font', 'i', 'ins', 'kbd', 'label', 'mark', 'q', 's',
    'samp', 'small', 'span', 'strong', 'sub', 'sup', 'u', 'var'
]);


// The element model HTML tags that aren't read aloud - code blocks, images, and controls
const skipTags = new Set([
    'audio', 'button', 'canvas', 'iframe', 'img', 'input', 'object', 'option', 'pre', 'script', 'select', 'style', 'textarea',
    'video'
]);


// The element model HTML tags whose headers don't start a section
const nestedTags = new Set(['blockquote', 'li', 'td', 'th']);


// Matches a header tag
const rHeaderTag = /^h[1-6]$/;


// Matches text with something to read aloud - PicoVox speaks English text
const rSpeakable = /[A-Za-z0-9]/;


// Matches text that ends with punctuation (closing quotes and parentheses allowed)
const rTextEnd = /[.!?:;,]["')”’]*$/;


// Matches the letters and digits of text (a sentence read aloud is found in a document's text by them)
const rWordChars = /[\p{L}\p{N}]+/gu;


// Matches the punctuation at the start of text (that ends a sentence)
const rEndPunctuation = /^[^\s\p{L}\p{N}]*/u;


/**
 * A paragraph of text to read aloud
 *
 * @typedef {Object} VoiceParagraph
 * @property {string} text - The paragraph's text
 * @property {boolean} section - If true, the paragraph starts a section (it's a top-level header)
 * @property {string} [id] - The section's header ID, if the paragraph starts a section and its header has an ID
 *
 * @ignore
 */


/**
 * A section of an element model - a header that's not within a list, a block quote, or a table
 *
 * @typedef {Object} VoiceSection
 * @property {number} level - The header's level, from 1 to 6
 * @property {string} text - The header's text
 * @property {?string} id - The header's ID, if any
 *
 * @ignore
 */


/**
 * Get an element model's paragraphs to read aloud. Code blocks, images, graphics, and controls are skipped. Each table
 * row is a paragraph of its cells' texts as sentences. A header that isn't within a list, a block quote, or a table
 * starts a section.
 *
 * @param {?(Object|Array)} elements - The element model
 * @param {boolean} [skipNavigation = false] - If true, skip the paragraphs above the first section whose text is all
 *     links (e.g., a page's navigation links)
 * @returns {Object[]} The array of [paragraphs]{@link module:lib/voice~VoiceParagraph}
 *
 * @ignore
 */
export function voiceElementsParagraphs(elements, skipNavigation = false) {
    const state = {'paragraphs': [], 'parts': [], 'linkOnly': true, 'section': false, 'id': null};
    elementsParagraphs(state, elements, false, false);
    paragraphEnd(state);

    // Skip the link-only paragraphs above the first section?
    const {paragraphs} = state;
    const ixSection = (skipNavigation ? paragraphs.findIndex((paragraph) => paragraph.section) : -1);
    return paragraphs.
        filter((paragraph, ixParagraph) => !(ixParagraph < ixSection && paragraph.linkOnly)).
        map(({text, section, id}) => (id !== null ? {text, section, id} : {text, section}));
}


/**
 * Get an element model's sections - the headers that start the sections that reading aloud skips back and forward
 * by. Headers with no text are skipped.
 *
 * @param {?(Object|Array)} elements - The element model
 * @returns {Object[]} The array of [sections]{@link module:lib/voice~VoiceSection}
 *
 * @ignore
 */
export function voiceElementsSections(elements) {
    const sections = [];
    elementsSections(sections, elements, false);
    return sections;
}


/**
 * Find a sentence read aloud in a document's text - the playback's sentences are found in the text in order, by their
 * letters and digits (the text read aloud is the document's, less its code blocks, images, graphics, and controls). The
 * range ends with the punctuation that ends the sentence.
 *
 * @param {Object} window - The web browser window object
 * @param {Object} root - The document element whose text was read aloud
 * @param {function} isExcluded - The function that tests whether an element's text wasn't read aloud
 * @param {Object[]} sentences - The playback's sentences
 * @param {number} ixSentence - The index of the sentence to find
 * @returns {?Object} The sentence's DOM range, or null if it isn't found
 *
 * @ignore
 */
export function voiceTextRange(window, root, isExcluded, sentences, ixSentence) {
    const {document, NodeFilter} = window;

    // The text's letters and digits - each run of them with its index in the letters and digits, its text node, and
    // its offset in the node
    let text = '';
    const runs = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        'acceptNode': (node) => {
            if (node.nodeType === node.TEXT_NODE) {
                return NodeFilter.FILTER_ACCEPT;
            }
            const tag = node.localName;
            if (!(node instanceof window.HTMLElement) || skipTags.has(tag) || (tag === 'a' && !node.hasAttribute('href')) ||
                isExcluded(node)) {
                return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_SKIP;
        }
    });
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        for (const match of node.data.matchAll(rWordChars)) {
            runs.push([text.length, node, match.index]);
            text += match[0];
        }
    }

    // Find the sentences in order, through the sentence - a sentence that isn't found is skipped
    let start = -1;
    let end = 0;
    for (let ix = 0; ix <= ixSentence; ix++) {
        const words = sentenceWords(sentences[ix]);
        start = text.indexOf(words, end);
        if (start !== -1) {
            end = start + words.length;
        }
    }
    if (start === -1) {
        return null;
    }

    // The sentence's range, through its ending punctuation
    const position = (ixText) => {
        const [runStart, node, offset] = runs.findLast(([ixRun]) => ixRun <= ixText);
        return [node, offset + ixText - runStart];
    };
    const range = document.createRange();
    range.setStart(...position(start));
    const [endNode, endOffset] = position(end - 1);
    const [endPunctuation] = endNode.data.slice(endOffset + 1).match(rEndPunctuation);
    range.setEnd(endNode, endOffset + 1 + endPunctuation.length);
    return range;
}


// Helper to add an element model's sections
function elementsSections(sections, elements, nested) {
    // Ignore non-objects
    if (elements === null || typeof elements !== 'object') {
        return;
    }

    // Array?
    if (Array.isArray(elements)) {
        for (const childElements of elements) {
            elementsSections(sections, childElements, nested);
        }
        return;
    }

    // Graphics (and anything else that isn't HTML), code blocks, images, and controls have no sections
    if (typeof elements.html !== 'string') {
        return;
    }
    const tag = elements.html.toLowerCase();
    if (skipTags.has(tag)) {
        return;
    }

    // A top-level header?
    if (!nested && rHeaderTag.test(tag)) {
        const text = elementsText(elements.elem ?? null).replace(/\s+/g, ' ').trim();
        if (text !== '') {
            const id = (elements.attr ?? null) !== null ? (elements.attr.id ?? null) : null;
            sections.push({'level': Number(tag.slice(1)), text, id});
        }
        return;
    }
    elementsSections(sections, elements.elem ?? null, nested || nestedTags.has(tag));
}


// Helper to get an element model's text - code blocks, images, controls, and graphics have none
function elementsText(elements) {
    if (elements === null || typeof elements !== 'object') {
        return '';
    } else if (Array.isArray(elements)) {
        return elements.map(elementsText).join('');
    } else if ('text' in elements) {
        return String(elements.text);
    } else if (typeof elements.html !== 'string' || skipTags.has(elements.html.toLowerCase())) {
        return '';
    }
    return elementsText(elements.elem ?? null);
}


// Helper to add an element model's text to its paragraphs
function elementsParagraphs(state, elements, inLink, nested) {
    // Ignore non-objects
    if (elements === null || typeof elements !== 'object') {
        return;
    }

    // Array?
    if (Array.isArray(elements)) {
        for (const childElements of elements) {
            elementsParagraphs(state, childElements, inLink, nested);
        }
        return;
    }

    // Text?
    if ('text' in elements) {
        const text = String(elements.text);
        state.parts.push(text);
        if (!inLink && rSpeakable.test(text)) {
            state.linkOnly = false;
        }
        return;
    }

    // Graphics (and anything else that isn't HTML) aren't read aloud
    if (typeof elements.html !== 'string') {
        return;
    }
    const tag = elements.html.toLowerCase();
    const elem = elements.elem ?? null;
    const href = (elements.attr ?? null) !== null ? (elements.attr.href ?? null) : null;

    // Code blocks, images, controls, and link buttons (links without a URL) aren't read aloud
    if (skipTags.has(tag) || (tag === 'a' && href === null)) {
        return;
    }

    // A line break is a space
    if (tag === 'br') {
        state.parts.push(' ');
        return;
    }

    // Inline elements continue the paragraph
    if (inlineTags.has(tag)) {
        elementsParagraphs(state, elem, inLink || tag === 'a', nested);
        return;
    }

    // A table cell is a sentence of its row's paragraph
    if (tag === 'td' || tag === 'th') {
        const ixCell = state.parts.length;
        elementsParagraphs(state, elem, inLink, true);
        const cellText = state.parts.slice(ixCell).join('').trim();
        if (cellText !== '') {
            state.parts.push(rTextEnd.test(cellText) ? ' ' : '. ');
        }
        return;
    }

    // Any other element is a paragraph (or contains paragraphs) - a top-level header starts a section
    paragraphEnd(state);
    elementsParagraphs(state, elem, inLink, nested || nestedTags.has(tag));
    state.section = !nested && rHeaderTag.test(tag);
    if (state.section && (elements.attr ?? null) !== null) {
        state.id = elements.attr.id ?? null;
    }
    paragraphEnd(state);
}


// Helper to end the paragraph being added, if any
function paragraphEnd(state) {
    const text = state.parts.join('').replace(/\s+/g, ' ').trim();
    if (rSpeakable.test(text)) {
        state.paragraphs.push({text, 'section': state.section, 'linkOnly': state.linkOnly, 'id': state.id});
    }
    state.parts = [];
    state.linkOnly = true;
    state.section = false;
    state.id = null;
}


// Load PicoVox - its synthesis module and its models - on first use
async function loadPicovox() {
    const synthesis = await import('../picovox/lib/synthesis.js');
    const loadModel = synthesis.modelLoader(
        () => import('../picovox/lib/models/g2pModel.js'),
        () => import('../picovox/lib/models/voiceModel.js')
    );
    const model = await loadModel();
    return {
        'voices': synthesis.voiceTable.map(({key, label, sex}) => ({key, label, sex})),
        'styles': synthesis.styleTable.map(({key}) => key),
        'paragraphPause': synthesis.paragraphPause,
        'sentencePause': synthesis.sentencePause,
        'sentenceBlocks': (text, options) => synthesis.sentenceBlocks(model, text, options)
    };
}


// Get the voices in the playback's order - male and female interleaved, the default male voice first (the default
// voice), then the default female voice
function voicesInterleaved(voices) {
    // Split the voices by sex, each with its default voice first
    const defaults = [voiceDefaultMale, voiceDefaultFemale];
    const ordered = [
        ...defaults.flatMap((voiceKey) => voices.filter(({key}) => key === voiceKey)),
        ...voices.filter(({key}) => !defaults.includes(key))
    ];
    const females = ordered.filter(({sex}) => sex === 'female');
    const males = ordered.filter(({sex}) => sex !== 'female');

    // Interleave the male and female voices
    const interleaved = [];
    for (let ixVoice = 0; ixVoice < males.length || ixVoice < females.length; ixVoice++) {
        interleaved.push(...males.slice(ixVoice, ixVoice + 1), ...females.slice(ixVoice, ixVoice + 1));
    }
    return interleaved;
}


// The paragraphs' sentences to speak - until the text is final, its last sentence may be incomplete, so it's held back.
// Each sentence has its section's header ID, if any.
function playbackSentences(paragraphs, final) {
    const sentences = [];
    let sectionId = null;
    for (const paragraph of paragraphs) {
        let sectionStart = paragraph.section;
        if (sectionStart) {
            sectionId = paragraph.id ?? null;
        }
        for (const {text, paragraphStart} of splitSentences(paragraph.text)) {
            sentences.push({text, paragraphStart, sectionStart, sectionId});
            sectionStart = false;
        }
    }
    return final ? sentences : sentences.slice(0, -1);
}


// The index of the sentence to start reading at - a place's sentence (the sentence with the place's words that's
// nearest the place's index), or else the start of the place's section, or else the first sentence
function placeIndex(sentences, place) {
    const words = place.words ?? null;
    const sectionId = place.sectionId ?? null;
    let ixPlace = -1;
    if (words !== null) {
        for (const [ixSentence, sentence] of sentences.entries()) {
            if (sentenceWords(sentence) === words &&
                (ixPlace === -1 || Math.abs(ixSentence - place.index) < Math.abs(ixPlace - place.index))) {
                ixPlace = ixSentence;
            }
        }
    }
    if (ixPlace === -1 && sectionId !== null) {
        ixPlace = sentences.findIndex((sentence) => sentence.sectionStart && sentence.sectionId === sectionId);
    }
    return Math.max(0, ixPlace);
}


// The pause before a sentence (s) - none before the first sentence played, so that speech starts at once
function sentencePause(picovox, sentence, isFirst) {
    if (isFirst) {
        return 0;
    }
    return sentence.paragraphStart ? picovox.paragraphPause : picovox.sentencePause;
}


// A sentence's words, for comparing sentences - a sentence's punctuation may change as its text grows (e.g., Markdown
// emphasis spanning sentences is literal until it's closed)
function sentenceWords(sentence) {
    return sentence.text.replace(/[^\p{L}\p{N}]+/gu, '');
}


// The sentence indexes that skip back and skip forward move to - the sections' first sentences (the text's first
// sentence starts one) or, if the text isn't in sections, the paragraphs' first sentences
function skipStarts(sentences) {
    const sectionStarts = sentences.flatMap(({sectionStart}, ixSentence) => (ixSentence === 0 || sectionStart ? [ixSentence] : []));
    if (sectionStarts.length > 1) {
        return sectionStarts;
    }
    return sentences.flatMap(({paragraphStart}, ixSentence) => (paragraphStart ? [ixSentence] : []));
}


// Create a voice audio context. Where the browser has audio sessions (Safari), the page's audio is first declared
// playback audio (like a podcast's) - Web Audio is otherwise ambient audio, which an iPhone in silent mode mutes on its
// speaker.
function createAudioContext(window) {
    const {audioSession = null} = window.navigator;
    if (audioSession !== null) {
        audioSession.type = 'playback';
    }
    return new window.AudioContext({'sampleRate': voiceSampleRate});
}


// Is a window's browser an iPhone's or an iPad's (an iPad says it's a Mac that has a touch screen)?
function isAppleMobile(window) {
    const {userAgent, platform, maxTouchPoints} = window.navigator;
    return /iPhone|iPad|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1);
}


// The number of trace events kept, and the media element's and its stream's events that are traced
const traceMax = 300;
const traceElementEvents = ['playing', 'pause', 'ended', 'waiting', 'stalled', 'suspend', 'emptied', 'error'];
const traceTrackEvents = ['ended', 'mute', 'unmute'];


// The next task - a promise resolved by a message to the page itself (a timer would be throttled in background tabs)
function nextTask() {
    return new Promise((resolve) => {
        const channel = new MessageChannel();
        channel.port1.onmessage = () => {
            channel.port1.close();
            resolve();
        };
        channel.port2.postMessage(null);
    });
}


// Wait for a run's event - a scheduled block ending, the text changing, or the run stopping
function runWait(run) {
    return new Promise((resolve) => {
        run.waiting.push(resolve);
    });
}


// Wake a run's waiters
function runWake(run) {
    for (const resolve of run.waiting.splice(0)) {
        resolve();
    }
}


/**
 * The MarkdownUp voice playback - at most one playback at a time
 *
 * @property {Object} window - The web browser window object
 * @property {function} onChange - The playback change callback, called when the playback's state changes - with true
 *     when the playback plays on into another sentence (its sentence changes as the sentence's audio starts)
 * @property {?string} voice - The preferred voice key (null is the default voice)
 * @property {number} rate - The speaking rate, from 0.5 to 2 (1 is normal)
 * @property {Object[]} traceEvents - The trace - the last events of the playback and its audio output, each
 *     {time (ms), event}, for diagnosing what a browser does with it (an iPhone's lock screen, say)
 *
 * @ignore
 */
export class MarkdownUpVoice {
    /**
     * @param {Object} window - The web browser window object
     * @param {function} onChange - The playback change callback, called when the playback's state changes - with
     *     true when the playback plays on into another sentence (its sentence changes as the sentence's audio starts)
     * @param {function} [onTrace] - The trace callback, called when the trace has another event
     */
    constructor(window, onChange, onTrace = () => null) {
        this.window = window;
        this.onChange = onChange;
        this.onTrace = onTrace;
        this.traceEvents = [];
        this.voice = null;
        this.rate = 1;

        // PicoVox, loaded on first use - {voices, styles, paragraphPause, sentencePause, sentenceBlocks}
        this.loadFn = loadPicovox;
        this.loading = null;
        this.picovox = null;
        this.voicesOrdered = null;

        // The playback's audio output, created on first playback (from a user gesture, so the browser lets the audio
        // start) - its audio context, the node that the playback plays into, and the media element that plays with it
        this.audioContext = null;
        this.audioOutput = null;
        this.mediaElement = null;

        // The speech that's been synthesized - its characters and its length (s, at the normal speaking rate) - the
        // playback's time is estimated from it
        this.measuredChars = 0;
        this.measuredSeconds = 0;

        // The playback, if any - {key, final, sentences, position (the sentence index to play from), playing,
        // run (the active synthesis run, or null)}
        this.playback = null;

        // The index of the playback's sentence being read - set when the playback is moved and as each sentence's
        // audio starts, and its changes call the change callback
        this.playbackIndex = null;

        // The voice lines that are playing - each {sources, done, stopped} - and their audio context (the playback's is
        // suspended when the playback is paused), created on first use
        this.lines = new Set();
        this.lineAudioContext = null;
    }


    // Add an event to the trace
    trace(event) {
        this.traceEvents.push({'time': Date.now(), event});
        if (this.traceEvents.length > traceMax) {
            this.traceEvents.shift();
        }
        this.onTrace();
    }


    // Restore the trace's earlier events (those of the page before it was reloaded, say) - they're before its events
    traceRestore(events) {
        this.traceEvents = [...events, ...this.traceEvents].slice(-traceMax);
    }


    // Clear the trace
    traceClear() {
        this.traceEvents = [];
        this.onTrace();
    }


    // Load PicoVox, once - a failed load is retried on the next call
    load() {
        if (this.loading === null) {
            this.loading = this.loadFn().then((picovox) => {
                this.picovox = picovox;
                this.voicesOrdered = voicesInterleaved(picovox.voices);
                this.onChange();
                return picovox;
            });
            this.loading.catch(() => {
                this.loading = null;
            });
        }
        return this.loading;
    }


    // Get the playback's voice key - the preferred voice, if it's a voice (it's unknown until PicoVox loads)
    voiceKey() {
        const {voice, voicesOrdered} = this;
        if (voicesOrdered === null) {
            return voice ?? voiceDefaultMale;
        }
        return (voicesOrdered.find(({key}) => key === voice) ?? voicesOrdered[0]).key;
    }


    // Get the playback's voice label
    voiceLabel() {
        const voiceKey = this.voiceKey();
        const voiceInfo = (this.voicesOrdered ?? []).find(({key}) => key === voiceKey) ?? null;
        const voiceLabel = (voiceInfo !== null ? voiceInfo.label : `${voiceKey.slice(0, 1).toUpperCase()}${voiceKey.slice(1)}`);
        return voiceLabels[voiceKey] ?? voiceLabel;
    }


    // Get the voice key after the playback's voice (wraps to the first voice) - null until PicoVox loads
    voiceNext() {
        const {voicesOrdered} = this;
        if (voicesOrdered === null) {
            return null;
        }
        const voiceKey = this.voiceKey();
        const ixVoice = voicesOrdered.findIndex(({key}) => key === voiceKey);
        return voicesOrdered[(ixVoice + 1) % voicesOrdered.length].key;
    }


    // Get the speaking rate after the playback's rate (wraps to the first rate)
    rateNext() {
        return voiceRates[(voiceRates.indexOf(this.rate) + 1) % voiceRates.length];
    }


    // Get the playback state - {key, playing} - or null if there's no playback
    state() {
        const {playback} = this;
        return playback !== null ? {'key': playback.key, 'playing': playback.playing} : null;
    }


    // Get the section ID (the header ID) of the sentence being read - null if there's no playback, or if the sentence's
    // section has no ID
    sectionId() {
        return this.playback !== null ? this.sentenceSectionId(this.playbackIndex) : null;
    }


    // Get the place of the sentence being read - {index, words (its letters and digits), sectionId (if its section has
    // an ID)} - or null if there's no playback (or it has no sentences). Reading can start at the place, even in text
    // that's changed since (see placeIndex).
    place() {
        const {playback} = this;
        const sentence = playback !== null ? (playback.sentences[this.playbackIndex] ?? null) : null;
        if (sentence === null) {
            return null;
        }
        const place = {'index': this.playbackIndex, 'words': sentenceWords(sentence)};
        if (sentence.sectionId !== null) {
            place.sectionId = sentence.sectionId;
        }
        return place;
    }


    // Get the playback's sentences - each {text, paragraphStart, sectionStart, sectionId} - and the index of the
    // sentence being read, or null if there's no playback
    sentences() {
        const {playback} = this;
        return playback !== null ? {'sentences': playback.sentences, 'index': this.playbackIndex} : null;
    }


    // Is the playback at its start - paused at its first sentence, with none of it played since it moved there (it
    // started paused, it was moved back to its start while paused, or it was read to its end)? False if there's no
    // playback.
    atStart() {
        const {playback} = this;
        return playback !== null && !playback.playing && playback.run === null && this.playbackIndex === 0;
    }


    // Get the playback's time (s) - {position, duration} - or null if there's no playback. It's an estimate: the text's
    // characters at the speaking rate. Until the text is final, its duration isn't known (it's infinite).
    time() {
        const {playback} = this;
        if (playback === null) {
            return null;
        }
        const {sentences, final, run} = playback;
        const charsPerSecond = this.charsPerSecond();
        const seconds = (ixEnd) => sentences.slice(0, ixEnd).reduce((chars, {text}) => chars + text.length, 0) / charsPerSecond;

        // The position is the time into the sentence that's playing, if its audio has started
        const ixSentence = this.playbackSentence();
        const startTime = run !== null ? (run.starts.find(([ixStarted]) => ixStarted === ixSentence) ?? [])[1] : undefined;
        const elapsed = startTime !== undefined ? Math.max(0, this.audioContext.currentTime - startTime) : 0;
        return {
            'position': Math.min(seconds(ixSentence) + elapsed, seconds(ixSentence + 1)),
            'duration': final ? seconds(sentences.length) : Infinity
        };
    }


    // The speaking rate (characters per second) - the default, blended with the measured speaking rate, so that the
    // estimate settles smoothly
    charsPerSecond() {
        return this.rate * (this.measuredChars + defaultCharsPerSecond * defaultCharsSeconds) /
            (this.measuredSeconds + defaultCharsSeconds);
    }


    // Start the playback's audio output (from a user gesture or a media control, so the browser lets the audio start).
    // The audio context plays as the browser's media: a media element plays with it - silence that loops or, on an
    // iPhone, the audio context's output itself (an iPhone mutes Web Audio that plays beside a media element) - so that
    // the playback plays on while the page is in the background or the screen is locked, and the operating system's
    // media controls are the page's.
    outputStart() {
        const {window} = this;

        // An output that the browser broke is created again - an iPhone may close or interrupt the audio context, or
        // end the media element (or the stream that it plays), while the playback is paused for long. The playback
        // continues in the new audio context, from the sentence that was playing.
        if (this.audioContext !== null) {
            const {audioContext, mediaElement, playback} = this;
            const track = mediaElement.srcObject !== null ? mediaElement.srcObject.getAudioTracks()[0] : null;
            if (audioContext.state === 'closed' || audioContext.state === 'interrupted' || mediaElement.ended ||
                (track !== null && track.readyState === 'ended')) {
                this.trace(`output broken (context ${audioContext.state}${mediaElement.ended ? ', element ended' : ''}` +
                    `${track !== null && track.readyState === 'ended' ? ', stream ended' : ''})`);
                if (playback !== null) {
                    playback.position = this.playbackSentence();
                    this.runStop();
                }
                audioContext.onstatechange = null;
                audioContext.close().catch(() => null);
                mediaElement.pause();
                if (mediaElement.srcObject === null) {
                    window.URL.revokeObjectURL(mediaElement.src);
                }
                this.audioContext = null;
            }
        }

        // Create the audio context and the media element
        if (this.audioContext === null) {
            const audioContext = createAudioContext(window);
            this.audioContext = audioContext;

            // An iPhone interrupts the audio context (when the media element takes the audio session, say) - it's
            // resumed while the playback plays
            audioContext.onstatechange = () => {
                this.trace(`context ${audioContext.state}`);
                const {playback} = this;
                if (playback !== null && playback.playing && audioContext.state !== 'running' && audioContext.state !== 'closed') {
                    audioContext.resume();
                }
            };
            const mediaElement = new window.Audio();
            this.mediaElement = mediaElement;
            for (const type of traceElementEvents) {
                mediaElement.addEventListener(type, () => this.trace(`element ${type}`));
            }
            const isStream = isAppleMobile(window);
            this.trace(`output created (context ${audioContext.state}, ${isStream ? 'stream' : 'silent loop'})`);
            if (isStream) {
                this.audioOutput = audioContext.createMediaStreamDestination();
                this.mediaElement.srcObject = this.audioOutput.stream;
                const [track] = this.audioOutput.stream.getAudioTracks();
                for (const type of traceTrackEvents) {
                    track.addEventListener(type, () => this.trace(`stream ${type}`));
                }
            } else {
                this.audioOutput = audioContext.destination;
                this.mediaElement.loop = true;
                const silence = encodeWav(new Float32Array(silenceSeconds * silenceSampleRate), silenceSampleRate);
                this.mediaElement.src = window.URL.createObjectURL(new window.Blob([silence], {'type': 'audio/wav'}));
            }
        }

        // Play - a browser that doesn't let the media element play still plays the audio context
        this.trace('output start');
        this.audioContext.resume();
        this.mediaElement.play().then(
            () => this.trace('element play started'),
            (error) => this.trace(`element play refused (${error.name})`)
        );
    }


    // Pause the playback's audio output, if any - the media controls show it paused, and it uses no power (an audio
    // context that the browser closed can't be suspended)
    outputPause() {
        if (this.audioContext !== null) {
            this.trace('output pause');
            this.mediaElement.pause();
            this.audioContext.suspend().catch(() => null);
        }
    }


    // Start the timer of a run's pending sentence change - the playback's sentence changes when the sentence's audio
    // starts, and the change callback is called with true (the playback played on into the sentence). The timers run
    // only while the playback plays (the audio's time stops when it's paused).
    sentenceTimerStart(run, change) {
        change.timerId = this.window.setTimeout(() => {
            run.changes.splice(run.changes.indexOf(change), 1);
            this.playbackIndex = change.index;
            this.trace(`sentence ${change.index}`);
            this.onChange(true);
        }, Math.max(0, change.time - this.audioContext.currentTime) * 1000);
    }


    // Stop the timers of a run's pending sentence changes
    sentenceTimersStop(run) {
        for (const change of run.changes) {
            this.window.clearTimeout(change.timerId);
        }
    }


    // Get the section ID of a playback sentence - null if there's no such sentence
    sentenceSectionId(ixSentence) {
        const sentence = this.playback.sentences[ixSentence] ?? null;
        return sentence !== null ? sentence.sectionId : null;
    }


    // Start reading paragraphs aloud (from a user gesture, so the browser lets the audio start), closing any playback.
    // If place isn't null, reading starts at the place - {index, words, sectionId}, each optional (see placeIndex). If
    // paused is true, the playback starts paused - it needs no user gesture, and its audio starts when it's played.
    speak(paragraphs, final, key, place = null, paused = false) {
        this.runStop();
        if (paused) {
            this.outputPause();
        } else {
            this.outputStart();
        }
        const sentences = playbackSentences(paragraphs, final);
        const position = place !== null ? placeIndex(sentences, place) : 0;
        this.playback = {key, final, sentences, position, 'playing': !paused, 'run': null};
        this.playbackIndex = position;
        this.trace(`speak (${sentences.length} sentences, from ${position}${paused ? ', paused' : ''})`);
        if (!paused) {
            this.runStart();
        }
        this.onChange();
    }


    // Set the playback's paragraphs - its text grows as it plays (if the words that have already played change, the
    // playback starts again from the beginning)
    setText(paragraphs, final) {
        const {playback} = this;
        if (playback === null) {
            return;
        }

        // Has the text that's already played changed? Has the text that's scheduled to play?
        const {run} = playback;
        const sentences = playbackSentences(paragraphs, final);
        const ixSentence = this.playbackSentence();
        const isChanged = (ix) => ix >= sentences.length || sentenceWords(sentences[ix]) !== sentenceWords(playback.sentences[ix]);
        let playedChanged = false;
        for (let ix = 0; ix < ixSentence && !playedChanged; ix++) {
            playedChanged = isChanged(ix);
        }
        const scheduledChanged = run !== null && run.starts.some(([ixStarted]) => ixStarted >= ixSentence && isChanged(ixStarted));

        // Update the text - if the text that's already played changed, start again from the beginning; if the text
        // that's scheduled to play changed, continue from the sentence that's playing
        playback.final = final;
        playback.sentences = sentences;
        if (playedChanged) {
            this.playbackSeek(0);
        } else if (scheduledChanged) {
            this.playbackSeek(ixSentence);
        } else if (run !== null) {
            runWake(run);
        }
    }


    // Close the playback, if any
    close() {
        if (this.playback !== null) {
            this.trace('close');
            this.runStop();
            this.playback = null;
            this.playbackIndex = null;
            this.outputPause();
            this.onChange();
        }
    }


    // Play (resume) the playback. If it's playing but the browser paused its audio output (an iPhone, for a call or
    // another app's audio - with no word to the page), the output is started again.
    play() {
        const {playback} = this;
        if (playback !== null && !playback.playing) {
            this.trace('play');
            playback.playing = true;
            this.outputStart();
            if (playback.run === null) {
                this.runStart();
            } else {
                for (const change of playback.run.changes) {
                    this.sentenceTimerStart(playback.run, change);
                }
            }
            this.onChange();
        } else if (playback !== null && this.mediaElement.paused) {
            this.trace('play (output paused)');
            this.outputStart();
            if (playback.run === null) {
                this.runStart();
            }
        }
    }


    // Pause the playback
    pause() {
        const {playback} = this;
        if (playback !== null && playback.playing) {
            this.trace('pause');
            playback.playing = false;
            this.outputPause();
            this.sentenceTimersStop(playback.run);
            this.onChange();
        }
    }


    // Move the playback back to the beginning - returns where the playback moved to, or null if there's no playback
    rewind() {
        return this.playback !== null ? this.playbackSeek(0) : null;
    }


    // Move the playback back to the start of the section - or, near the section's start, to the start of the previous
    // section. Returns where the playback moved to, or null if it didn't move.
    skipBack() {
        const {playback} = this;
        if (playback === null || playback.sentences.length === 0) {
            return null;
        }
        const {sentences, run} = playback;
        const starts = skipStarts(sentences);
        const ixSentence = this.playbackSentence();

        // Past the end of the text? Back to the start of the last section.
        if (ixSentence >= sentences.length) {
            return this.playbackSeek(starts[starts.length - 1]);
        }

        // Near the start of the section? Back to the start of the previous section.
        const ixStart = starts.findLastIndex((start) => start <= ixSentence);
        const start = starts[ixStart];
        const startTime = run !== null ? (run.starts.find(([ixStarted]) => ixStarted === start) ?? [])[1] : undefined;
        const isNearStart = ixSentence === start &&
            (startTime === undefined || this.audioContext.currentTime - startTime < skipBackSeconds);
        return this.playbackSeek(isNearStart && ixStart > 0 ? starts[ixStart - 1] : start);
    }


    // Move the playback forward to the start of the next section, if there is one - returns where the playback moved
    // to, or null if it didn't move
    skipForward() {
        const {playback} = this;
        if (playback === null) {
            return null;
        }
        const ixSentence = this.playbackSentence();
        const ixNext = skipStarts(playback.sentences).find((start) => start > ixSentence);
        return ixNext !== undefined ? this.playbackSeek(ixNext) : null;
    }


    // Move the playback back to the start of the sentence - or, near the sentence's start, to the start of the previous
    // sentence. Returns where the playback moved to, or null if there's no playback.
    sentenceBack() {
        const {playback} = this;
        if (playback === null || playback.sentences.length === 0) {
            return null;
        }
        const {run} = playback;
        const ixSentence = this.playbackSentence();
        const startTime = run !== null ? (run.starts.find(([ixStarted]) => ixStarted === ixSentence) ?? [])[1] : undefined;
        const isNearStart = startTime === undefined || this.audioContext.currentTime - startTime < skipBackSeconds;
        return this.playbackSeek(isNearStart ? Math.max(0, ixSentence - 1) : ixSentence);
    }


    // Move the playback forward to the start of the next sentence, if there is one - returns where the playback moved
    // to, or null if it didn't move
    sentenceForward() {
        const {playback} = this;
        if (playback === null) {
            return null;
        }
        const ixNext = this.playbackSentence() + 1;
        return ixNext < playback.sentences.length ? this.playbackSeek(ixNext) : null;
    }


    // Move the playback to a time (s) - to the sentence that's read then (the last sentence, past the text's end).
    // Returns where the playback moved to, or null if there's no playback.
    seek(seconds) {
        const {playback} = this;
        if (playback === null) {
            return null;
        }
        const {sentences} = playback;
        const chars = seconds * this.charsPerSecond();
        let sentenceEnd = 0;
        const ixSentence = sentences.findIndex(({text}) => {
            sentenceEnd += text.length;
            return sentenceEnd > chars;
        });
        return this.playbackSeek(ixSentence !== -1 ? ixSentence : Math.max(0, sentences.length - 1));
    }


    // Set the voice - the playback, if any, continues with it
    setVoice(voice) {
        if (voice !== this.voice) {
            this.voice = voice;
            if (this.playback !== null) {
                this.playbackSeek(this.playbackSentence());
            }
            this.onChange();
        }
    }


    // Set the speaking rate - the playback, if any, continues at it
    setRate(rate) {
        if (rate !== this.rate) {
            this.rate = rate;
            if (this.playback !== null) {
                this.playbackSeek(this.playbackSentence());
            }
            this.onChange();
        }
    }


    // Get the voice lines' audio context, creating (and starting) it on first use. A browser may not let audio start
    // until the user interacts with the page, so the context is resumed when they do.
    lineContext() {
        if (this.lineAudioContext === null) {
            const audioContext = createAudioContext(this.window);
            this.lineAudioContext = audioContext;
            const resume = () => {
                if (audioContext.state !== 'running') {
                    audioContext.resume();
                }
            };
            resume();
            for (const eventType of ['pointerdown', 'pointerup', 'keydown']) {
                this.window.addEventListener(eventType, resume);
            }
        }
        return this.lineAudioContext;
    }


    // Prepare for voice lines (and voice playback) - load PicoVox and start the voice lines' audio context - so that
    // the first line starts at once
    prepare() {
        this.lineContext();
        this.load().catch(() => null);
    }


    // Test whether voice lines can be heard - the browser has let their audio start
    ready() {
        return this.lineContext().state === 'running';
    }


    // Say a line of text aloud, over any other lines - in a voice (null is the default voice), a speaking style, and
    // at a speaking rate. An unknown voice is the default voice and an unknown style is the default style.
    say(text, voice, style, rate) {
        const line = {'sources': new Set(), 'done': false, 'stopped': false};
        this.lines.add(line);
        this.linePlay(line, this.lineContext(), text, voice, style, rate).catch((error) => {
            this.window.console.error(`MarkdownUp: Voice line failed: ${error}`);
        }).then(() => {
            // The line ends when its audio does
            line.done = true;
            if (line.sources.size === 0) {
                this.lines.delete(line);
            }
        });
    }


    // Stop the voice lines
    sayStop() {
        for (const line of this.lines) {
            line.stopped = true;
            for (const source of line.sources) {
                source.onended = null;
                source.stop();
            }
            line.sources.clear();
        }
        this.lines.clear();
    }


    // Synthesize and schedule a voice line's sentences, a block at a time (yielding to the page after each)
    async linePlay(line, audioContext, text, voice, style, rate) {
        // Wait for the audio context to run - a line that can't be heard is dropped
        const picovox = await this.load();
        await Promise.race([
            audioContext.resume(),
            new Promise((resolve) => {
                this.window.setTimeout(resolve, lineStartMs);
            })
        ]);
        if (line.stopped || audioContext.state !== 'running') {
            return;
        }

        // Synthesize and schedule the sentences' blocks
        const {voicesOrdered} = this;
        const blockOptions = {
            'voice': (voicesOrdered.find(({key}) => key === voice) ?? voicesOrdered[0]).key,
            'style': picovox.styles.includes(style) ? style : voiceDefaultStyle,
            rate,
            'sampleRate': voiceSampleRate
        };
        let time = 0;
        for (const [ixSentence, sentence] of splitSentences(text).entries()) {
            blockOptions.seed = playbackSeed + ixSentence;
            blockOptions.pause = sentencePause(picovox, sentence, ixSentence === 0);
            for (const block of picovox.sentenceBlocks(speechText(sentence.text), {...blockOptions})) {
                if (line.stopped) {
                    return;
                }
                const buffer = audioContext.createBuffer(1, block.length, voiceSampleRate);
                buffer.copyToChannel(block, 0);
                const source = audioContext.createBufferSource();
                source.buffer = buffer;
                source.connect(audioContext.destination);
                source.onended = () => {
                    line.sources.delete(source);
                    if (line.done && line.sources.size === 0) {
                        this.lines.delete(line);
                    }
                };
                time = Math.max(time, audioContext.currentTime + playbackLead);
                line.sources.add(source);
                source.start(time);
                time += block.length / voiceSampleRate;
                await nextTask();
            }
        }
    }


    // The index of the sentence that's playing (or that's next to play)
    playbackSentence() {
        const {run, position} = this.playback;
        if (run === null) {
            return position;
        }
        let sentence = run.position;
        for (const [ixSentence, startTime] of run.starts) {
            if (startTime <= this.audioContext.currentTime) {
                sentence = ixSentence;
            }
        }
        return sentence;
    }


    // Move the playback to a sentence - playing from there if it's playing, otherwise when it plays. Returns where the
    // playback moved to: {start (true if it's the start of the text), sectionId (the section's ID if it's the start
    // of a section with an ID, otherwise null)}.
    playbackSeek(position) {
        const {playback} = this;
        this.runStop();
        playback.position = position;

        // The sentence being read is the position's
        const sentenceChanged = position !== this.playbackIndex;
        this.playbackIndex = position;
        if (playback.playing) {
            this.runStart();
        }
        if (sentenceChanged) {
            this.onChange();
        }

        const sentence = playback.sentences[position] ?? null;
        return {'start': position === 0, 'sectionId': sentence !== null && sentence.sectionStart ? sentence.sectionId : null};
    }


    // Start a synthesis run at the playback's position
    runStart() {
        const {playback} = this;
        const run = {
            'position': playback.position,
            'starts': [],
            'sources': new Set(),
            'waiting': [],
            'stopped': false,

            // The index of the last sentence scheduled, and the pending sentence changes - each
            // {time (when the sentence's audio starts), index, timerId}
            'index': this.playbackIndex,
            'changes': []
        };
        playback.run = run;
        this.trace(`run start (sentence ${run.position})`);
        this.runPlay(playback, run).catch((error) => {
            // Synthesis failed - stop the playback
            if (!run.stopped) {
                this.trace(`run failed (${error})`);
                this.window.console.error(`MarkdownUp: Voice playback failed: ${error}`);
                this.runStop();
                playback.playing = false;
                this.outputPause();
                this.onChange();
            }
        });
    }


    // Stop the playback's synthesis run, if any
    runStop() {
        const run = this.playback !== null ? this.playback.run : null;
        if (run !== null) {
            run.stopped = true;
            for (const source of run.sources) {
                source.onended = null;
                source.stop();
            }
            run.sources.clear();
            this.sentenceTimersStop(run);
            runWake(run);
            this.playback.run = null;
        }
    }


    // Synthesize and schedule the playback's sentences, a block at a time (yielding to the page after each), staying at
    // most a few seconds ahead of playback
    async runPlay(playback, run) {
        const {audioContext, audioOutput} = this;
        const picovox = await this.load();
        let time = 0;
        let ixSentence = run.position;
        while (!run.stopped) {
            // Wait for the sentence's text - while its earlier audio plays, or for the first sentence of the run
            while (!run.stopped && ixSentence >= playback.sentences.length && !playback.final &&
                   (run.sources.size > 0 || run.starts.length === 0)) {
                await runWait(run);
            }
            if (run.stopped || ixSentence >= playback.sentences.length) {
                break;
            }

            // Synthesize and schedule the sentence's blocks
            const sentence = playback.sentences[ixSentence];
            const blockOptions = {
                'voice': this.voiceKey(),
                'rate': this.rate,
                'seed': playbackSeed + ixSentence,
                'pause': sentencePause(picovox, sentence, ixSentence === run.position),
                'sampleRate': voiceSampleRate
            };
            let isFirstBlock = true;
            let sentenceSeconds = 0;
            for (const block of picovox.sentenceBlocks(speechText(sentence.text), blockOptions)) {
                if (run.stopped) {
                    return;
                }
                const buffer = audioContext.createBuffer(1, block.length, voiceSampleRate);
                buffer.copyToChannel(block, 0);
                const source = audioContext.createBufferSource();
                source.buffer = buffer;
                source.connect(audioOutput);
                source.onended = () => {
                    run.sources.delete(source);
                    runWake(run);
                };
                time = Math.max(time, audioContext.currentTime + playbackLead);
                if (isFirstBlock) {
                    run.starts.push([ixSentence, time]);
                    isFirstBlock = false;
                    this.trace(`scheduled sentence ${ixSentence} at ${time.toFixed(1)}s (context ${audioContext.currentTime.toFixed(1)}s)`);

                    // Another sentence? The playback's sentence changes when its audio starts.
                    if (ixSentence !== run.index) {
                        run.index = ixSentence;
                        const change = {time, 'index': ixSentence, 'timerId': null};
                        run.changes.push(change);
                        if (playback.playing) {
                            this.sentenceTimerStart(run, change);
                        }
                    }
                }
                run.sources.add(source);
                source.start(time);
                time += block.length / voiceSampleRate;
                sentenceSeconds += block.length / voiceSampleRate;
                await nextTask();
                while (!run.stopped && time - audioContext.currentTime > playbackAhead) {
                    await runWait(run);
                }
            }
            this.measuredChars += sentence.text.length;
            this.measuredSeconds += sentenceSeconds * blockOptions.rate;
            ixSentence += 1;
        }

        // Wait for the scheduled audio to end
        while (!run.stopped && run.sources.size > 0) {
            await runWait(run);
        }
        if (run.stopped) {
            return;
        }

        // The end of the text - if it's final, the playback ends (back at the start); otherwise, it pauses
        this.trace('run end');
        this.sentenceTimersStop(run);
        playback.run = null;
        playback.position = (playback.final ? 0 : ixSentence);
        if (playback.final) {
            this.playbackIndex = 0;
        }
        playback.playing = false;
        this.outputPause();
        this.onChange();
    }
}
