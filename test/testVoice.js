// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

import {MarkdownUpVoice, voiceElementsParagraphs, voiceElementsSections, voiceRates, voiceTextRange} from '../lib/voice.js';
import {MockAudio, MockAudioContext, flushTasks, mockPicovox, mockVoiceWindow} from './voiceMock.js';
import {markdownElements, markdownParse} from 'bare-script/lib/include.js';
import {JSDOM} from 'jsdom/lib/api.js';
import {strict as assert} from 'node:assert';
import test from 'node:test';


// Helper to create a test voice playback - with a mock audio context and a mock PicoVox
function testVoice(blocks = 1) {
    const errors = [];
    const listeners = {};
    const window = {
        'Blob': Blob,
        'URL': {},
        'navigator': {},
        'addEventListener': (type, listener) => {
            listeners[type] = listener;
        },
        'console': {
            'error': (message) => {
                errors.push(message);
            }
        },
        'setTimeout': (callback) => setTimeout(callback, 0),
        clearTimeout
    };
    const objectURLs = mockVoiceWindow(window);
    const changes = [];
    const sentencesPlayed = [];
    const voice = new MarkdownUpVoice(window, (sentencePlayed) => {
        changes.push(voice.state());
        if (sentencePlayed) {
            sentencesPlayed.push(voice.sentences().index);
        }
    });
    const picovox = mockPicovox(blocks);
    voice.loadFn = () => Promise.resolve(picovox);
    return {voice, changes, sentencesPlayed, errors, listeners, picovox, objectURLs};
}


// Helper to end the audio of an audio context's sources that are playing
function endSources(audioContext, currentTime) {
    audioContext.currentTime = currentTime;
    for (const source of audioContext.sources) {
        if (source.onended !== null && !source.stopped && source.startTime < currentTime) {
            const {onended} = source;
            source.onended = null;
            onended();
        }
    }
}


// The test text in sections - the sentence indexes 0 and 1, 2 (a section), 3 and 4, 5 (a section), and 6
const sectionParagraphs = [
    {'text': 'Intro one. Intro two.', 'section': false},
    {'text': 'First Section', 'section': true},
    {'text': 'Body one. Body two.', 'section': false},
    {'text': 'Second Section', 'section': true},
    {'text': 'Body three.', 'section': false}
];


//
// voiceElementsParagraphs
//


test('voiceElementsParagraphs, markdown', () => {
    const elements = markdownElements(markdownParse(`\
[Home](#home) | [Docs](#docs)

# The Title

Some *text* with a [link](#link) and \`code\`.

## The Sub-Title

- item one
- item two

  ### Not a section

> A quote

| A | B |
|---|---|
| 1 | two. |
|   | three |

~~~
code block
~~~

![alt text](image.png)

Line one\\
line two
`));
    assert.deepEqual(voiceElementsParagraphs(elements), [
        {'text': 'Home | Docs', 'section': false},
        {'text': 'The Title', 'section': true},
        {'text': 'Some text with a link and code.', 'section': false},
        {'text': 'The Sub-Title', 'section': true},
        {'text': 'item one', 'section': false},
        {'text': 'item two', 'section': false},
        {'text': 'Not a section', 'section': false},
        {'text': 'A quote', 'section': false},
        {'text': 'A. B.', 'section': false},
        {'text': '1. two.', 'section': false},
        {'text': 'three.', 'section': false},
        {'text': 'Line one line two', 'section': false}
    ]);
    assert.deepEqual(voiceElementsParagraphs(elements, true).slice(0, 2), [
        {'text': 'The Title', 'section': true},
        {'text': 'Some text with a link and code.', 'section': false}
    ]);
});


test('voiceElementsParagraphs, element model', () => {
    const elements = [
        null,
        'ignored',
        {'text': 7},
        {'text': ' days'},
        {'html': 'div', 'elem': [
            {'html': 'a', 'attr': {'href': '#next'}, 'elem': {'text': 'Next'}},
            {'text': ' - '},
            {'html': 'A', 'attr': {'href': '#prev'}, 'elem': {'html': 'b', 'elem': {'text': 'Previous'}}}
        ]},
        {'html': 'p', 'elem': [
            {'html': 'a', 'attr': {'href': '#more'}, 'elem': {'text': 'More'}},
            {'text': ' text'}
        ]},
        {'html': 'p', 'elem': [
            {'text': 'Click '},
            {'html': 'a', 'elem': {'text': 'the link button'}},
            {'html': 'a', 'attr': {'style': 'cursor: pointer;'}, 'elem': {'text': 'the other link button'}},
            {'html': 'button', 'elem': {'text': 'the button'}},
            {'html': 'input', 'attr': {'value': 'the input'}},
            {'text': 'here'},
            {'svg': 'svg', 'elem': {'svg': 'text', 'elem': {'text': 'the drawing'}}},
            {'html': 'br'},
            {'text': 'now'}
        ]},
        {'html': 'p', 'elem': {'text': ' ... '}},
        {'html': 'p', 'elem': {'text': '\u041f\u0440\u0438\u0432\u0435\u0442, \u043c\u0438\u0440'}},
        {'html': 'p'},
        {'html': 'h2', 'attr': null, 'elem': {'text': 'Header'}},
        {'html': 'p', 'elem': {'html': 'a', 'attr': {'href': '#after'}, 'elem': {'text': 'After'}}}
    ];
    assert.deepEqual(voiceElementsParagraphs(elements), [
        {'text': '7 days', 'section': false},
        {'text': 'Next - Previous', 'section': false},
        {'text': 'More text', 'section': false},
        {'text': 'Click here now', 'section': false},
        {'text': 'Header', 'section': true},
        {'text': 'After', 'section': false}
    ]);
    assert.deepEqual(voiceElementsParagraphs(elements, true), [
        {'text': '7 days', 'section': false},
        {'text': 'More text', 'section': false},
        {'text': 'Click here now', 'section': false},
        {'text': 'Header', 'section': true},
        {'text': 'After', 'section': false}
    ]);
});


test('voiceElementsParagraphs, no sections', () => {
    const elements = [
        {'html': 'p', 'elem': {'html': 'a', 'attr': {'href': '#next'}, 'elem': {'text': 'Next'}}},
        {'html': 'p', 'elem': {'text': 'Hello!'}}
    ];
    assert.deepEqual(voiceElementsParagraphs(elements, true), [
        {'text': 'Next', 'section': false},
        {'text': 'Hello!', 'section': false}
    ]);
    assert.deepEqual(voiceElementsParagraphs(null, true), []);
});


//
// MarkdownUpVoice
//


test('MarkdownUpVoice, speak', async () => {
    const {voice, changes, sentencesPlayed, errors, picovox} = testVoice();
    assert.equal(voice.state(), null);
    assert.equal(voice.sentences(), null);
    assert.equal(voice.audioContext, null);

    // Start reading aloud
    voice.speak([{'text': 'Hello there. How are you?', 'section': false}, {'text': 'Good.', 'section': false}], true, 'key1');
    const {audioContext} = voice;
    assert.deepEqual(audioContext.options, {'sampleRate': 24000});
    assert.deepEqual(audioContext.calls, ['resume']);
    assert.deepEqual(voice.state(), {'key': 'key1', 'playing': true});
    assert.deepEqual(changes, [{'key': 'key1', 'playing': true}]);
    assert.deepEqual(voice.sentences(), {
        'sentences': [
            {'text': 'Hello there.', 'paragraphStart': true, 'sectionStart': false, 'sectionId': null},
            {'text': 'How are you?', 'paragraphStart': false, 'sectionStart': false, 'sectionId': null},
            {'text': 'Good.', 'paragraphStart': true, 'sectionStart': false, 'sectionId': null}
        ],
        'index': 0
    });

    // The sentences are synthesized and scheduled - the sentence being read changes as each sentence's audio starts
    // (the test's timers run at once)
    await flushTasks();
    assert.deepEqual(changes, [
        {'key': 'key1', 'playing': true},
        {'key': 'key1', 'playing': true},
        {'key': 'key1', 'playing': true},
        {'key': 'key1', 'playing': true}
    ]);
    assert.deepEqual(sentencesPlayed, [1, 2]);
    assert.equal(voice.sentences().index, 2);
    assert.deepEqual(picovox.calls, [
        ['Hello there.', {'voice': 'michael', 'rate': 1, 'seed': 1000, 'pause': 0, 'sampleRate': 24000}],
        ['How are you?', {'voice': 'michael', 'rate': 1, 'seed': 1001, 'pause': 0.24, 'sampleRate': 24000}],
        ['Good.', {'voice': 'michael', 'rate': 1, 'seed': 1002, 'pause': 0.4, 'sampleRate': 24000}]
    ]);
    assert.deepEqual(audioContext.sources.map((source) => source.startTime), [0.05, 1.05, 2.05]);
    assert.deepEqual(audioContext.sources.map((source) => source.buffer.block.length), [24000, 24000, 24000]);
    assert.deepEqual(voice.playback.run.starts, [[0, 0.05], [1, 1.05], [2, 2.05]]);
    assert.equal(voice.playbackSentence(), 0);
    audioContext.currentTime = 1.5;
    assert.equal(voice.playbackSentence(), 1);

    // The audio ends - the playback ends, back at the start
    endSources(audioContext, 3.5);
    await flushTasks();
    assert.deepEqual(voice.state(), {'key': 'key1', 'playing': false});
    assert.deepEqual(audioContext.calls, ['resume', 'suspend']);
    assert.equal(voice.playback.run, null);
    assert.equal(voice.playback.position, 0);
    assert.equal(voice.playbackSentence(), 0);
    assert.equal(voice.sentences().index, 0);
    assert.equal(changes.length, 5);

    // Play again
    voice.play();
    assert.deepEqual(voice.state(), {'key': 'key1', 'playing': true});
    assert.deepEqual(audioContext.calls, ['resume', 'suspend', 'resume']);
    assert.equal(changes.length, 6);
    await flushTasks();
    assert.equal(audioContext.sources.length, 6);
    assert.equal(picovox.calls.length, 6);

    // Speak again - the playback is replaced
    voice.speak([{'text': 'Bye.', 'section': false}], true, null);
    assert.equal(voice.audioContext, audioContext);
    assert.deepEqual(audioContext.sources.map((source) => source.stopped), [false, false, false, true, true, true]);
    assert.deepEqual(voice.state(), {'key': null, 'playing': true});
    await flushTasks();
    assert.equal(picovox.calls.length, 7);
    assert.equal(picovox.calls[6][0], 'Bye.');

    // Close the playback
    voice.close();
    assert.equal(voice.state(), null);
    assert.equal(audioContext.sources[6].stopped, true);
    assert.equal(audioContext.calls[audioContext.calls.length - 1], 'suspend');
    assert.equal(changes[changes.length - 1], null);
    await flushTasks();
    assert.deepEqual(errors, []);
});


test('MarkdownUpVoice, speak paused', async () => {
    const {voice, changes, picovox} = testVoice();

    // Speak paused - there's no audio until the playback is played
    voice.speak([{'text': 'Hello there.', 'section': false}], true, 'key1', null, true);
    assert.deepEqual(voice.state(), {'key': 'key1', 'playing': false});
    assert.equal(voice.sentences().index, 0);
    assert.equal(voice.audioContext, null);
    assert.equal(changes.length, 1);
    await flushTasks();
    assert.deepEqual(picovox.calls, []);

    // Close - there's no audio to pause
    voice.close();
    assert.equal(voice.state(), null);
    assert.equal(voice.audioContext, null);

    // Play - the audio starts
    voice.speak([{'text': 'Hello there.', 'section': false}], true, 'key1', null, true);
    voice.play();
    assert.deepEqual(voice.state(), {'key': 'key1', 'playing': true});
    const {audioContext, mediaElement} = voice;
    assert.deepEqual(audioContext.calls, ['resume']);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['Hello there.']);

    // Speak paused while playing - the audio is paused
    voice.speak([{'text': 'Goodbye.', 'section': false}], true, 'key2', null, true);
    assert.deepEqual(voice.state(), {'key': 'key2', 'playing': false});
    assert.deepEqual(audioContext.calls, ['resume', 'suspend']);
    assert.deepEqual(mediaElement.calls, ['play', 'pause']);
    assert.equal(audioContext.sources[0].stopped, true);
    voice.close();
});


test('MarkdownUpVoice, at start', async () => {
    const {voice} = testVoice();

    // No playback
    assert.equal(voice.atStart(), false);

    // Speak paused - the playback is at its start until it's played
    voice.speak([{'text': 'Hello there. How are you?', 'section': false}], true, null, null, true);
    assert.equal(voice.atStart(), true);
    voice.play();
    assert.equal(voice.atStart(), false);

    // Paused at the first sentence after it was played - not at the start
    voice.pause();
    assert.equal(voice.sentences().index, 0);
    assert.equal(voice.atStart(), false);

    // Moved to the next sentence while paused - not at the start - and back to the start
    voice.sentenceForward();
    assert.equal(voice.atStart(), false);
    voice.rewind();
    assert.equal(voice.atStart(), true);

    // Read to its end - back at the start
    voice.play();
    await flushTasks();
    endSources(voice.audioContext, 3.5);
    await flushTasks();
    assert.deepEqual(voice.state(), {'key': null, 'playing': false});
    assert.equal(voice.atStart(), true);
    voice.close();
    assert.equal(voice.atStart(), false);
});


test('MarkdownUpVoice, no playback', () => {
    const {voice, changes} = testVoice();
    voice.setText([{'text': 'Hello.', 'section': false}], true);
    voice.close();
    voice.play();
    voice.pause();
    voice.rewind();
    voice.skipBack();
    voice.skipForward();
    assert.equal(voice.state(), null);
    assert.equal(voice.audioContext, null);
    assert.deepEqual(changes, []);

    // Setting the voice and the speaking rate
    voice.setVoice(null);
    voice.setRate(1);
    assert.deepEqual(changes, []);
    voice.setVoice('sarah');
    voice.setRate(1.5);
    assert.equal(voice.voice, 'sarah');
    assert.equal(voice.rate, 1.5);
    assert.deepEqual(changes, [null, null]);
});


test('MarkdownUpVoice, voices', async () => {
    const {voice} = testVoice();

    // Before PicoVox loads
    assert.equal(voice.voiceKey(), 'michael');
    assert.equal(voice.voiceLabel(), 'Michael');
    assert.equal(voice.voiceNext(), null);
    voice.voice = 'female';
    assert.equal(voice.voiceKey(), 'female');
    assert.equal(voice.voiceLabel(), 'Mary');

    // After PicoVox loads - the voices are male and female interleaved, the default voices first
    await voice.load();
    assert.deepEqual(voice.voicesOrdered.map(({key}) => key), ['michael', 'sarah', 'male', 'female', 'james']);
    assert.equal(voice.voiceKey(), 'female');
    assert.equal(voice.voiceLabel(), 'Mary');
    assert.equal(voice.voiceNext(), 'james');
    voice.voice = 'james';
    assert.equal(voice.voiceLabel(), 'James');
    assert.equal(voice.voiceNext(), 'michael');
    voice.voice = 'male';
    assert.equal(voice.voiceLabel(), 'John');
    assert.equal(voice.voiceNext(), 'female');

    // An unknown voice is the default voice
    voice.voice = 'unknown';
    assert.equal(voice.voiceKey(), 'michael');
    assert.equal(voice.voiceLabel(), 'Michael');
    assert.equal(voice.voiceNext(), 'sarah');
    voice.voice = null;
    assert.equal(voice.voiceKey(), 'michael');

    // The speaking rates
    assert.deepEqual(voiceRates, [0.8, 1, 1.1, 1.2, 1.5]);
    assert.equal(voice.rateNext(), 1.1);
    voice.rate = 1.5;
    assert.equal(voice.rateNext(), 0.8);
    voice.rate = 0.9;
    assert.equal(voice.rateNext(), 0.8);
});


test('MarkdownUpVoice, synthesis ahead of playback', async () => {
    const {voice, picovox} = testVoice();
    const paragraphs = [{'text': 'One. Two. Three. Four. Five. Six. Seven.', 'section': false}];
    voice.speak(paragraphs, true, null);
    const {audioContext} = voice;

    // Synthesis runs at most a few seconds ahead of playback
    await flushTasks();
    assert.equal(picovox.calls.length, 4);
    assert.deepEqual(audioContext.sources.map((source) => source.startTime), [0.05, 1.05, 2.05, 3.05]);

    // As the audio plays, more is synthesized
    endSources(audioContext, 1.1);
    await flushTasks();
    assert.equal(picovox.calls.length, 6);
    endSources(audioContext, 3.1);
    await flushTasks();
    assert.equal(picovox.calls.length, 7);
    assert.equal(voice.playbackSentence(), 3);

    // Pause and play
    voice.pause();
    assert.deepEqual(voice.state(), {'key': null, 'playing': false});
    assert.deepEqual(audioContext.calls, ['resume', 'suspend']);
    voice.pause();
    assert.deepEqual(audioContext.calls, ['resume', 'suspend']);
    voice.play();
    assert.deepEqual(voice.state(), {'key': null, 'playing': true});
    assert.deepEqual(audioContext.calls, ['resume', 'suspend', 'resume']);
    voice.play();
    assert.deepEqual(audioContext.calls, ['resume', 'suspend', 'resume']);
    assert.equal(picovox.calls.length, 7);

    // Set the speaking rate - the playback continues at it
    voice.setRate(1.5);
    await flushTasks();
    assert.equal(voice.playback.run.position, 3);
    assert.deepEqual(picovox.calls[7], ['Four.', {'voice': 'michael', 'rate': 1.5, 'seed': 1003, 'pause': 0, 'sampleRate': 24000}]);

    // Set the voice - the playback continues with it
    voice.setVoice('sarah');
    await flushTasks();
    assert.equal(voice.playback.run.position, 3);
    const {calls} = picovox;
    assert.deepEqual(calls[calls.length - 1][1], {'voice': 'sarah', 'rate': 1.5, 'seed': 1006, 'pause': 0.24, 'sampleRate': 24000});

    // Rewind
    voice.rewind();
    assert.equal(voice.playback.run.position, 0);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, skip by section', async () => {
    const {voice, picovox} = testVoice();
    voice.speak(sectionParagraphs, true, null);
    const {audioContext} = voice;
    await flushTasks();
    assert.equal(picovox.calls.length, 4);
    assert.deepEqual(voice.playback.sentences, [
        {'text': 'Intro one.', 'paragraphStart': true, 'sectionStart': false, 'sectionId': null},
        {'text': 'Intro two.', 'paragraphStart': false, 'sectionStart': false, 'sectionId': null},
        {'text': 'First Section', 'paragraphStart': true, 'sectionStart': true, 'sectionId': null},
        {'text': 'Body one.', 'paragraphStart': true, 'sectionStart': false, 'sectionId': null},
        {'text': 'Body two.', 'paragraphStart': false, 'sectionStart': false, 'sectionId': null},
        {'text': 'Second Section', 'paragraphStart': true, 'sectionStart': true, 'sectionId': null},
        {'text': 'Body three.', 'paragraphStart': true, 'sectionStart': false, 'sectionId': null}
    ]);

    // Skip forward to the first section
    voice.skipForward();
    assert.equal(voice.playback.run.position, 2);
    assert.deepEqual(audioContext.sources.map((source) => source.stopped), [true, true, true, true]);

    // Skip back before the section's audio is scheduled - back to the previous section
    voice.skipBack();
    assert.equal(voice.playback.run.position, 0);
    voice.skipForward();
    await flushTasks();
    assert.equal(voice.playback.run.position, 2);
    assert.equal(picovox.calls[picovox.calls.length - 4][0], 'First Section');

    // Skip back near the section's start - back to the previous section
    assert.deepEqual(voice.playback.run.starts[0], [2, 0.05]);
    audioContext.currentTime = 0.5;
    voice.skipBack();
    assert.equal(voice.playback.run.position, 0);

    // Skip back at the text's start - back to the text's start
    voice.skipBack();
    assert.equal(voice.playback.run.position, 0);

    // Skip back within a section - back to the section's start
    voice.skipForward();
    await flushTasks();
    assert.deepEqual(voice.playback.run.starts, [[2, 0.55], [3, 1.55], [4, 2.55], [5, 3.55]]);
    audioContext.currentTime = 2;
    assert.equal(voice.playbackSentence(), 3);
    voice.skipBack();
    assert.equal(voice.playback.run.position, 2);

    // Skip forward to the last section - there's no section to skip forward to
    voice.skipForward();
    assert.equal(voice.playback.run.position, 5);
    voice.skipForward();
    assert.equal(voice.playback.run.position, 5);

    // Skip while paused
    voice.pause();
    voice.skipBack();
    assert.equal(voice.playback.run, null);
    assert.equal(voice.playback.position, 2);
    voice.skipBack();
    assert.equal(voice.playback.position, 0);
    voice.skipForward();
    assert.equal(voice.playback.position, 2);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, skip back long after the section start', async () => {
    const {voice} = testVoice(3);
    voice.speak(sectionParagraphs, true, null);
    const {audioContext} = voice;
    voice.skipForward();
    await flushTasks();
    assert.deepEqual(voice.playback.run.starts, [[2, 0.05], [3, 3.05]]);

    // Skip back long after the section's start - back to the section's start
    audioContext.currentTime = 2.5;
    assert.equal(voice.playbackSentence(), 2);
    voice.skipBack();
    assert.equal(voice.playback.run.position, 2);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, skip by paragraph', async () => {
    const {voice} = testVoice();
    const paragraphs = [
        {'text': 'The Title', 'section': true},
        {'text': 'One one. One two.', 'section': false},
        {'text': 'Two one. Two two.', 'section': false}
    ];
    voice.speak(paragraphs, true, null);
    await flushTasks();

    // Text with fewer than two sections is skipped by paragraph
    voice.skipForward();
    assert.equal(voice.playback.run.position, 1);
    voice.skipForward();
    assert.equal(voice.playback.run.position, 3);
    voice.skipForward();
    assert.equal(voice.playback.run.position, 3);
    voice.skipBack();
    assert.equal(voice.playback.run.position, 1);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, growing text', async () => {
    const {voice, changes, picovox} = testVoice();

    // The text's last sentence is held back until the text is final
    voice.speak([{'text': 'One. Tw', 'section': false}], false, 'key');
    const {audioContext} = voice;
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.']);

    // The text grows as it plays
    voice.setText([{'text': 'One. Two. Thr', 'section': false}], false);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.']);

    // Playback reaches the end of the text before it's final - it pauses
    endSources(audioContext, 2.5);
    await flushTasks();
    assert.deepEqual(voice.state(), {'key': 'key', 'playing': false});
    assert.equal(voice.playback.run, null);
    assert.equal(voice.playback.position, 2);
    assert.deepEqual(audioContext.calls, ['resume', 'suspend']);
    assert.deepEqual(changes[changes.length - 1], {'key': 'key', 'playing': false});

    // Skip back past the end of the text - back to the start of the last paragraph
    voice.setText([{'text': 'One. Two.', 'section': false}, {'text': 'Three. Fo', 'section': false}], false);
    assert.equal(voice.playbackSentence(), 2);
    voice.setText([{'text': 'One. Two.', 'section': false}, {'text': 'Thr', 'section': false}], false);
    voice.skipBack();
    assert.equal(voice.playback.position, 0);
    voice.setText([{'text': 'One. Two.', 'section': false}, {'text': 'Three. Fo', 'section': false}], false);
    voice.skipForward();
    assert.equal(voice.playback.position, 2);

    // Play - the playback waits for more text
    voice.setText([{'text': 'One. Two.', 'section': false}, {'text': 'Thr', 'section': false}], false);
    voice.play();
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.']);
    assert.deepEqual(voice.state(), {'key': 'key', 'playing': true});
    voice.setText([{'text': 'One. Two.', 'section': false}, {'text': 'Three. Four.', 'section': false}], true);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.', 'Three.', 'Four.']);

    // The final text ends
    endSources(audioContext, 10);
    await flushTasks();
    assert.deepEqual(voice.state(), {'key': 'key', 'playing': false});
    assert.equal(voice.playback.position, 0);
});


test('MarkdownUpVoice, growing text changed', async () => {
    const {voice, picovox} = testVoice();
    voice.speak([{'text': 'One. Two. Three. Fo', 'section': false}], false, null);
    const {audioContext} = voice;
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.', 'Three.']);

    // The punctuation of the text that's already played changes - the playback continues
    audioContext.currentTime = 2.5;
    assert.equal(voice.playbackSentence(), 2);
    voice.setText([{'text': 'One! Two. Three. Four. Fi', 'section': false}], false);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.', 'Three.', 'Four.']);

    // The words of the text that's already played change - the playback starts again from the beginning
    voice.setText([{'text': 'One. Too. Three. Four. Fi', 'section': false}], false);
    assert.equal(voice.playback.run.position, 0);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.', 'Three.', 'Four.', 'One.', 'Too.', 'Three.', 'Four.']);

    // The text that's already played is removed - the playback starts again from the beginning (when it's played)
    audioContext.currentTime = 5;
    assert.equal(voice.playbackSentence(), 2);
    voice.pause();
    voice.setText([{'text': 'One.', 'section': false}], true);
    assert.equal(voice.playback.run, null);
    assert.equal(voice.playback.position, 0);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, scheduled text changed', async () => {
    const {voice, picovox} = testVoice();
    voice.speak([{'text': 'One. Two. Three. Four. Five. Six. Se', 'section': false}], false, null);
    const {audioContext} = voice;
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.', 'Three.', 'Four.']);
    audioContext.currentTime = 1.5;
    assert.equal(voice.playbackSentence(), 1);

    // The words of a sentence that's scheduled to play change - the playback continues from the sentence that's playing
    voice.setText([{'text': 'One. Two. Three. Fore. Five. Six. Se', 'section': false}], false);
    assert.equal(voice.playback.run.position, 1);
    assert.deepEqual(audioContext.sources.map((source) => source.stopped), [true, true, true, true]);
    await flushTasks();
    assert.deepEqual(picovox.calls.slice(4).map(([text]) => text), ['Two.', 'Three.', 'Fore.', 'Five.']);
    assert.deepEqual(voice.playback.run.starts, [[1, 1.55], [2, 2.55], [3, 3.55], [4, 4.55]]);

    // The sentences that are scheduled to play are removed - their audio is stopped
    audioContext.currentTime = 3;
    assert.equal(voice.playbackSentence(), 2);
    voice.setText([{'text': 'One. Two. Three. Fo', 'section': false}], false);
    assert.equal(voice.playback.run.position, 2);
    assert.deepEqual(audioContext.sources.map((source) => source.stopped), [true, true, true, true, true, true, true, true]);
    await flushTasks();
    assert.deepEqual(picovox.calls.slice(8).map(([text]) => text), ['Three.']);

    // The text grows again
    voice.setText([{'text': 'One. Two. Three. Four. Five. Si', 'section': false}], false);
    await flushTasks();
    assert.deepEqual(picovox.calls.slice(8).map(([text]) => text), ['Three.', 'Four.', 'Five.']);

    // The sentence that's playing is removed - the playback waits for more text
    audioContext.currentTime = 3.5;
    assert.equal(voice.playbackSentence(), 2);
    voice.setText([{'text': 'One. Two. Th', 'section': false}], false);
    assert.equal(voice.playback.run.position, 2);
    await flushTasks();
    assert.deepEqual(voice.state(), {'key': null, 'playing': true});
    assert.equal(picovox.calls.length, 11);

    // The text is final - the playback ends
    voice.setText([{'text': 'One. Two.', 'section': false}], true);
    await flushTasks();
    assert.deepEqual(voice.state(), {'key': null, 'playing': false});
    assert.equal(voice.playback.position, 0);
});


test('MarkdownUpVoice, synthesis error', async () => {
    const {voice, changes, errors, picovox} = testVoice();
    picovox.sentenceBlocks = () => {
        throw new Error('Synthesis failed');
    };
    voice.speak([{'text': 'One.', 'section': false}], true, null);
    await flushTasks();
    assert.deepEqual(errors, ['MarkdownUp: Voice playback failed: Error: Synthesis failed']);
    assert.deepEqual(voice.state(), {'key': null, 'playing': false});
    assert.equal(voice.playback.run, null);
    assert.deepEqual(voice.audioContext.calls, ['resume', 'suspend']);
    assert.deepEqual(changes[changes.length - 1], {'key': null, 'playing': false});
});


test('MarkdownUpVoice, load error', async () => {
    const {voice, errors, picovox} = testVoice();
    let loadCount = 0;
    voice.loadFn = () => {
        loadCount += 1;
        return loadCount === 1 ? Promise.reject(new Error('Load failed')) : Promise.resolve(picovox);
    };
    voice.speak([{'text': 'One.', 'section': false}], true, null);
    await flushTasks();
    assert.deepEqual(errors, ['MarkdownUp: Voice playback failed: Error: Load failed']);
    assert.deepEqual(voice.state(), {'key': null, 'playing': false});
    assert.equal(voice.voicesOrdered, null);

    // A failed load is retried
    voice.play();
    await flushTasks();
    assert.equal(loadCount, 2);
    assert.deepEqual(errors, ['MarkdownUp: Voice playback failed: Error: Load failed']);
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.']);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, load error after close', async () => {
    const {voice, errors} = testVoice();
    voice.loadFn = () => Promise.reject(new Error('Load failed'));
    voice.speak([{'text': 'One.', 'section': false}], true, null);
    voice.close();
    await flushTasks();
    assert.deepEqual(errors, []);
    assert.equal(voice.state(), null);
});


test('MarkdownUpVoice, close while synthesizing', async () => {
    const {voice, errors, picovox} = testVoice(3);
    voice.speak([{'text': 'One. Two.', 'section': false}], true, null);
    await voice.load();

    // Close after the first sentence's first block is scheduled
    assert.equal(voice.audioContext.sources.length, 1);
    voice.close();
    await flushTasks();
    assert.equal(picovox.calls.length, 1);
    assert.equal(voice.audioContext.sources.length, 1);
    assert.deepEqual(errors, []);
});


test('MarkdownUpVoice, close while the audio ends', async () => {
    const {voice, changes} = testVoice();
    voice.speak([{'text': 'One.', 'section': false}], true, null);
    await flushTasks();
    const changeCount = changes.length;
    voice.close();
    await flushTasks();
    assert.equal(changes.length, changeCount + 1);
    assert.equal(voice.state(), null);
});


test('MarkdownUpVoice, PicoVox', async () => {
    const window = {'Blob': Blob, 'URL': {}, 'navigator': {}, 'console': {}};
    mockVoiceWindow(window);
    const voice = new MarkdownUpVoice(window, () => null);
    voice.speak([{'text': 'Hi.', 'section': false}], true, null);

    // PicoVox loads - its voices are male and female interleaved, the default voices first
    await voice.load();
    assert.deepEqual(voice.voicesOrdered.slice(0, 4).map(({key}) => key), ['michael', 'sarah', 'male', 'female']);
    assert.equal(voice.voicesOrdered.length, 12);
    assert.equal(voice.voiceLabel(), 'Michael');

    // The sentence is synthesized - its speech starts at once
    await flushTasks();
    const {sources} = voice.audioContext;
    const isSpeech = (source) => source.buffer.block.some((sample) => sample !== 0);
    assert(sources.some(isSpeech));
    assert(sources.every((source) => source.buffer.block instanceof Float32Array && source.buffer.block.length > 0));
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, audio session', async () => {
    // Where the browser has audio sessions, the page's audio is playback audio (an iPhone in silent mode plays it)
    const {voice} = testVoice();
    const audioSession = {'type': 'auto'};
    voice.window.navigator = {audioSession};
    voice.speak([{'text': 'One.', 'section': false}], true, null);
    assert.equal(audioSession.type, 'playback');
    assert.deepEqual(voice.audioContext.options, {'sampleRate': 24000});
    voice.close();

    // The voice lines' audio is too
    const {voice: voice2} = testVoice();
    const audioSession2 = {'type': 'auto'};
    voice2.window.navigator = {'audioSession': audioSession2};
    voice2.prepare();
    assert.equal(audioSession2.type, 'playback');
    assert.deepEqual(voice2.lineAudioContext.options, {'sampleRate': 24000});

    // A browser without audio sessions
    const {voice: voice3} = testVoice();
    voice3.window.navigator = {};
    voice3.prepare();
    assert.deepEqual(voice3.lineAudioContext.options, {'sampleRate': 24000});
    await flushTasks();
});


//
// MarkdownUpVoice audio output
//


test('MarkdownUpVoice, media element', async () => {
    const {voice, objectURLs, errors} = testVoice();
    assert.equal(voice.mediaElement, null);

    // A media element plays with the audio context - it loops silence, and the playback plays in the audio context
    voice.speak([{'text': 'One. Two.', 'section': false}], true, null);
    const {audioContext, mediaElement} = voice;
    assert(mediaElement instanceof MockAudio);
    assert.equal(mediaElement.loop, true);
    assert.equal(mediaElement.src, 'blob:voice-0');
    assert.equal(mediaElement.srcObject, null);
    assert.deepEqual(mediaElement.calls, ['play']);
    assert.equal(objectURLs.urls.length, 1);
    const [[, silence]] = objectURLs.urls;
    assert.equal(silence.type, 'audio/wav');
    assert.equal(silence.size, 44 + 2 * 6 * 8000);
    const silenceBytes = new Uint8Array(await silence.arrayBuffer());
    assert.equal(String.fromCharCode(...silenceBytes.subarray(0, 4)), 'RIFF');
    assert(silenceBytes.subarray(44).every((byte) => byte === 0));
    await flushTasks();
    assert.deepEqual(audioContext.sources.map((source) => source.output), [audioContext.destination, audioContext.destination]);

    // Pause and play - the media element does too
    voice.pause();
    assert.deepEqual(mediaElement.calls, ['play', 'pause']);
    voice.play();
    assert.deepEqual(mediaElement.calls, ['play', 'pause', 'play']);

    // The audio ends - the media element is paused
    endSources(audioContext, 2.5);
    await flushTasks();
    assert.deepEqual(voice.state(), {'key': null, 'playing': false});
    assert.deepEqual(mediaElement.calls, ['play', 'pause', 'play', 'pause']);

    // Speak again - the media element plays again
    voice.speak([{'text': 'Three.', 'section': false}], true, null);
    assert.equal(voice.audioContext, audioContext);
    assert.equal(voice.mediaElement, mediaElement);
    assert.deepEqual(mediaElement.calls, ['play', 'pause', 'play', 'pause', 'play']);

    // Close - the media element is paused
    voice.close();
    assert.deepEqual(mediaElement.calls, ['play', 'pause', 'play', 'pause', 'play', 'pause']);
    assert.equal(objectURLs.urls.length, 1);
    assert.deepEqual(objectURLs.revoked, []);
    await flushTasks();
    assert.deepEqual(errors, []);
});


test('MarkdownUpVoice, trace', async () => {
    const {voice} = testVoice();
    const events = () => voice.traceEvents.map(({event}) => event);
    const timers = testVoiceTimers(voice);
    let traceCount = 0;
    voice.onTrace = () => {
        traceCount += 1;
    };

    // The trace has the playback's and its audio output's events, each with its time
    voice.speak([{'text': 'One. Two.', 'section': false}], true, null);
    await flushTasks();
    assert.deepEqual(events(), [
        'output created (context suspended, silent loop)',
        'output start',
        'speak (2 sentences, from 0)',
        'run start (sentence 0)',
        'element play started',
        'scheduled sentence 0 at 0.1s (context 0.0s)',
        'scheduled sentence 1 at 1.1s (context 0.0s)'
    ]);
    assert(voice.traceEvents.every(({time}) => Number.isInteger(time)));
    assert.equal(traceCount, 7);

    // The playback plays on into the second sentence
    timers[0].callback();
    assert.equal(events().at(-1), 'sentence 1');

    // The media element's events and the audio context's states are traced
    voice.mediaElement.listeners.stalled();
    voice.audioContext.onstatechange();
    assert.deepEqual(events().slice(-2), ['element stalled', 'context running']);

    // Pause, play, and close
    const eventCount = events().length;
    voice.pause();
    voice.play();
    voice.close();
    assert.deepEqual(events().slice(eventCount), ['pause', 'output pause', 'play', 'output start', 'close', 'output pause']);

    // The trace keeps the last 300 events
    for (let ix = 0; ix < 300; ix++) {
        voice.trace(`event ${ix}`);
    }
    assert.equal(voice.traceEvents.length, 300);
    assert.deepEqual(events().slice(0, 2), ['event 0', 'event 1']);

    // Restored events are before the trace's events
    voice.traceRestore([{'time': 1, 'event': 'restored 0'}, {'time': 2, 'event': 'restored 1'}]);
    assert.equal(voice.traceEvents.length, 300);
    assert.deepEqual(events().slice(0, 2), ['event 0', 'event 1']);
    voice.traceEvents = voice.traceEvents.slice(-2);
    voice.traceRestore([{'time': 1, 'event': 'restored 0'}, {'time': 2, 'event': 'restored 1'}]);
    assert.deepEqual(events(), ['restored 0', 'restored 1', 'event 298', 'event 299']);

    // Clear the trace
    traceCount = 0;
    voice.traceClear();
    assert.deepEqual(events(), []);
    assert.equal(traceCount, 1);
    await flushTasks();
});


test('MarkdownUpVoice, media element not allowed', async () => {
    const {voice, errors} = testVoice();

    // A browser that doesn't let the media element play still plays the audio context
    MockAudio.allowed = false;
    try {
        voice.speak([{'text': 'One.', 'section': false}], true, null);
        await flushTasks();
    } finally {
        MockAudio.allowed = true;
    }
    assert.deepEqual(voice.mediaElement.calls, ['play']);
    assert.deepEqual(voice.state(), {'key': null, 'playing': true});
    assert.equal(voice.audioContext.sources.length, 1);
    voice.close();
    assert.deepEqual(errors, []);
});


test('MarkdownUpVoice, media element, iPhone', async () => {
    // An iPhone plays the audio context's output through the media element
    const iPhone = {'userAgent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'};
    const iPad = {'userAgent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'platform': 'MacIntel', 'maxTouchPoints': 5};
    for (const navigator of [iPhone, iPad]) {
        const {voice, objectURLs} = testVoice();
        voice.window.navigator = navigator;
        voice.speak([{'text': 'One.', 'section': false}], true, null);
        const {audioContext, audioOutput, mediaElement} = voice;
        assert.equal(audioOutput, audioContext.streamDestination);
        assert.equal(mediaElement.srcObject, audioOutput.stream);
        assert.equal(mediaElement.loop, false);
        assert.equal(mediaElement.src, '');
        assert.deepEqual(mediaElement.calls, ['play']);
        assert.deepEqual(objectURLs.urls, []);
        await flushTasks();
        assert.deepEqual(audioContext.sources.map((source) => source.output), [audioOutput]);
        voice.close();
    }

    // A Mac doesn't
    const {voice, objectURLs} = testVoice();
    voice.window.navigator = {'userAgent': iPad.userAgent, 'platform': 'MacIntel', 'maxTouchPoints': 0};
    voice.speak([{'text': 'One.', 'section': false}], true, null);
    assert.equal(voice.audioOutput, voice.audioContext.destination);
    assert.equal(voice.mediaElement.srcObject, null);
    assert.equal(objectURLs.urls.length, 1);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, audio output broken', async () => {
    const {voice, picovox, objectURLs, errors} = testVoice();
    voice.speak([{'text': 'One. Two. Three.', 'section': false}], true, null);
    await flushTasks();
    const audioContext1 = voice.audioContext;
    const mediaElement1 = voice.mediaElement;
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.', 'Three.']);

    // The browser closes the audio context while the playback is paused (the second sentence is playing)
    audioContext1.currentTime = 1.5;
    voice.pause();
    audioContext1.state = 'closed';

    // Play - the audio output is created again, and the playback continues from the sentence that was playing
    voice.play();
    const audioContext2 = voice.audioContext;
    const mediaElement2 = voice.mediaElement;
    assert.notEqual(audioContext2, audioContext1);
    assert.notEqual(mediaElement2, mediaElement1);
    assert.equal(audioContext1.onstatechange, null);
    assert.deepEqual(audioContext1.calls, ['resume', 'suspend', 'close']);
    assert.deepEqual(audioContext1.sources.map((source) => source.stopped), [true, true, true]);
    assert.deepEqual(mediaElement1.calls, ['play', 'pause', 'pause']);
    assert.deepEqual(objectURLs.revoked, ['blob:voice-0']);
    assert.equal(mediaElement2.src, 'blob:voice-1');
    assert.deepEqual(mediaElement2.calls, ['play']);
    assert.deepEqual(audioContext2.calls, ['resume']);
    assert.deepEqual(voice.state(), {'key': null, 'playing': true});
    assert.equal(voice.playback.run.position, 1);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.', 'Three.', 'Two.', 'Three.']);
    assert.deepEqual(audioContext2.sources.map((source) => source.output), [audioContext2.destination, audioContext2.destination]);

    // The browser closes the audio context while the playback plays - it can't be suspended
    audioContext2.state = 'closed';
    voice.pause();
    assert.deepEqual(audioContext2.calls, ['resume', 'suspend']);
    await flushTasks();

    // The browser interrupts the audio context
    voice.play();
    const audioContext3 = voice.audioContext;
    assert.notEqual(audioContext3, audioContext2);
    voice.pause();
    audioContext3.state = 'interrupted';
    voice.play();
    const audioContext4 = voice.audioContext;
    assert.notEqual(audioContext4, audioContext3);
    assert.equal(audioContext3.state, 'closed');

    // The browser ends the media element
    const mediaElement4 = voice.mediaElement;
    mediaElement4.ended = true;
    voice.pause();
    voice.play();
    const audioContext5 = voice.audioContext;
    assert.notEqual(audioContext5, audioContext4);
    assert.notEqual(voice.mediaElement, mediaElement4);
    assert.deepEqual(objectURLs.revoked, ['blob:voice-0', 'blob:voice-1', 'blob:voice-2', 'blob:voice-3']);

    // The browser closes the audio context after the playback is closed - the next playback's is created again
    voice.close();
    audioContext5.state = 'closed';
    voice.speak([{'text': 'Four.', 'section': false}], true, null);
    assert.notEqual(voice.audioContext, audioContext5);
    assert.deepEqual(voice.state(), {'key': null, 'playing': true});
    await flushTasks();
    assert.equal(picovox.calls[picovox.calls.length - 1][0], 'Four.');
    voice.close();
    await flushTasks();
    assert.deepEqual(errors, []);
});


test('MarkdownUpVoice, audio output broken, iPhone', async () => {
    const {voice, objectURLs} = testVoice();
    voice.window.navigator = {'userAgent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'};
    voice.speak([{'text': 'One.', 'section': false}], true, null);
    await flushTasks();
    const {audioContext, mediaElement} = voice;
    assert.equal(voice.traceEvents[0].event, 'output created (context suspended, stream)');

    // The stream's events are traced
    mediaElement.srcObject.getAudioTracks()[0].listeners.mute();
    assert.equal(voice.traceEvents.at(-1).event, 'stream mute');

    // The stream that the media element plays is live - the audio output plays on
    voice.pause();
    voice.play();
    assert.equal(voice.audioContext, audioContext);
    assert.deepEqual(mediaElement.calls, ['play', 'pause', 'play']);

    // The browser ends the stream - the audio output is created again
    voice.pause();
    mediaElement.srcObject.getAudioTracks()[0].readyState = 'ended';
    voice.play();
    assert.notEqual(voice.audioContext, audioContext);
    assert.notEqual(voice.mediaElement, mediaElement);
    assert.equal(voice.mediaElement.srcObject, voice.audioOutput.stream);
    assert.deepEqual(audioContext.calls, ['resume', 'suspend', 'resume', 'suspend', 'close']);
    assert.deepEqual(mediaElement.calls, ['play', 'pause', 'play', 'pause', 'pause']);
    assert.deepEqual(objectURLs.revoked, []);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, play while the audio output is paused', async () => {
    const {voice, picovox, changes} = testVoice();
    voice.speak([{'text': 'One. Two.', 'section': false}], true, null);
    await flushTasks();
    const {audioContext, mediaElement} = voice;
    const changeCount = changes.length;

    // Play while the playback plays does nothing
    voice.play();
    assert.deepEqual(mediaElement.calls, ['play']);

    // The browser pauses the media element, with no word to the page - play (the media controls') starts it again
    mediaElement.paused = true;
    voice.play();
    assert.equal(voice.audioContext, audioContext);
    assert.deepEqual(mediaElement.calls, ['play', 'play']);
    assert.deepEqual(audioContext.calls, ['resume', 'resume']);
    assert.equal(voice.traceEvents.at(-2).event, 'play (output paused)');
    assert.deepEqual(voice.state(), {'key': null, 'playing': true});

    // The browser interrupts the audio context too - the audio output is created again, from the sentence playing
    mediaElement.paused = true;
    audioContext.state = 'interrupted';
    audioContext.currentTime = 1.5;
    voice.play();
    assert.notEqual(voice.audioContext, audioContext);
    assert.equal(voice.playback.run.position, 1);
    assert.equal(changes.length, changeCount);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['One.', 'Two.', 'Two.']);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, audio context interrupted', async () => {
    const {voice} = testVoice();
    voice.speak([{'text': 'One.', 'section': false}], true, null);
    await flushTasks();
    const {audioContext} = voice;
    assert.deepEqual(audioContext.calls, ['resume']);

    // The audio context's state changes to running - nothing to do
    audioContext.onstatechange();
    assert.deepEqual(audioContext.calls, ['resume']);

    // The browser interrupts the audio context while the playback plays - it's resumed
    audioContext.state = 'interrupted';
    audioContext.onstatechange();
    assert.deepEqual(audioContext.calls, ['resume', 'resume']);
    assert.equal(audioContext.state, 'running');

    // The browser closes the audio context - it can't be resumed
    audioContext.state = 'closed';
    audioContext.onstatechange();
    assert.deepEqual(audioContext.calls, ['resume', 'resume']);
    audioContext.state = 'running';

    // The playback is paused - its audio context stays suspended
    voice.pause();
    audioContext.onstatechange();
    assert.deepEqual(audioContext.calls, ['resume', 'resume', 'suspend']);

    // The playback is closed
    voice.close();
    audioContext.onstatechange();
    assert.deepEqual(audioContext.calls, ['resume', 'resume', 'suspend', 'suspend']);
    await flushTasks();
});


//
// MarkdownUpVoice time
//


test('MarkdownUpVoice, time', async () => {
    const {voice} = testVoice();
    const paragraphs = [
        {'text': 'Intro one. Intro two.', 'section': false},
        {'text': 'First Section', 'section': true, 'id': 'first'},
        {'text': 'Body one. Body two.', 'section': false},
        {'text': 'Second Section', 'section': true},
        {'text': 'Body three.', 'section': false}
    ];

    // No playback
    assert.equal(voice.time(), null);
    assert.equal(voice.seek(1), null);

    // The time is an estimate - the text's characters (76) at the default speaking rate
    voice.speak(paragraphs, true, null);
    assert.equal(voice.charsPerSecond(), 14);
    assert.deepEqual(voice.time(), {'position': 0, 'duration': 76 / 14});

    // The speaking rate is measured - three sentences (33 characters) of a second each are synthesized, and a
    // fourth is being synthesized
    await flushTasks();
    const {audioContext} = voice;
    assert.deepEqual(voice.playback.run.starts, [[0, 0.05], [1, 1.05], [2, 2.05], [3, 3.05]]);
    assert.equal(voice.measuredChars, 33);
    assert.equal(voice.measuredSeconds, 3);
    const charsPerSecond = (33 + 14 * 60) / (3 + 60);
    assert.equal(voice.charsPerSecond(), charsPerSecond);
    assert.deepEqual(voice.time(), {'position': 0, 'duration': 76 / charsPerSecond});

    // The position is the time into the sentence that's playing - at most the sentence's time
    audioContext.currentTime = 0.55;
    assert.deepEqual(voice.time(), {'position': 0.5, 'duration': 76 / charsPerSecond});
    audioContext.currentTime = 1;
    assert.deepEqual(voice.time(), {'position': 10 / charsPerSecond, 'duration': 76 / charsPerSecond});
    audioContext.currentTime = 1.55;
    assert.deepEqual(voice.time(), {'position': 10 / charsPerSecond + 0.5, 'duration': 76 / charsPerSecond});

    // Seek - the playback moves to the sentence that's read at the time
    assert.deepEqual(voice.seek(21 / charsPerSecond), {'start': false, 'sectionId': 'first'});
    assert.equal(voice.playback.run.position, 2);
    assert.deepEqual(voice.time(), {'position': 20 / charsPerSecond, 'duration': 76 / charsPerSecond});
    assert.deepEqual(voice.seek(40 / charsPerSecond), {'start': false, 'sectionId': null});
    assert.equal(voice.playback.run.position, 3);
    assert.deepEqual(voice.seek(0), {'start': true, 'sectionId': null});
    assert.equal(voice.playback.run.position, 0);

    // Seek past the text's end - the playback moves to the last sentence
    assert.deepEqual(voice.seek(1000), {'start': false, 'sectionId': null});
    assert.equal(voice.playback.run.position, 6);
    assert.deepEqual(voice.time(), {'position': 65 / charsPerSecond, 'duration': 76 / charsPerSecond});

    // A paused playback that's moved has no audio
    voice.pause();
    voice.seek(21 / charsPerSecond);
    assert.equal(voice.playback.run, null);
    assert.deepEqual(voice.time(), {'position': 20 / charsPerSecond, 'duration': 76 / charsPerSecond});

    // The time is at the speaking rate - the measured speech is at the normal speaking rate (the sentence that was
    // being synthesized when the playback first moved is measured too)
    voice.setRate(2);
    assert.equal(voice.charsPerSecond(), 2 * charsPerSecond);
    assert.deepEqual(voice.time(), {'position': 20 / (2 * charsPerSecond), 'duration': 76 / (2 * charsPerSecond)});
    voice.play();
    await flushTasks();
    assert.equal(voice.measuredChars, 33 + 9 + 13 + 9 + 9);
    assert.equal(voice.measuredSeconds, 3 + 1 + 2 * 3);
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, time of growing text', async () => {
    const {voice} = testVoice();

    // No text yet - the text's end isn't known
    voice.speak([], false, null);
    assert.deepEqual(voice.time(), {'position': 0, 'duration': Infinity});
    assert.deepEqual(voice.seek(5), {'start': true, 'sectionId': null});

    // The text grows - its second sentence is playing
    voice.setText([{'text': 'One. Two. Thr', 'section': false}], false);
    await flushTasks();
    voice.audioContext.currentTime = 1.15;
    assert.deepEqual(voice.time(), {'position': 4 / voice.charsPerSecond() + (1.15 - 1.05), 'duration': Infinity});

    // The text is final
    voice.setText([{'text': 'One. Two. Three.', 'section': false}], true);
    assert.deepEqual(voice.time(), {'position': 4 / voice.charsPerSecond() + (1.15 - 1.05), 'duration': 14 / voice.charsPerSecond()});
    voice.close();

    // Final text that's empty
    voice.speak([], true, null);
    assert.deepEqual(voice.time(), {'position': 0, 'duration': 0});
    voice.close();
    await flushTasks();
});


//
// MarkdownUpVoice voice lines
//


test('MarkdownUpVoice, say', async () => {
    const {voice, changes, errors, listeners, picovox} = testVoice();
    assert.equal(voice.lineAudioContext, null);

    // Say a line
    voice.say('Hello there. How are you?', 'sarah', 'angry', 1.2);
    const audioContext = voice.lineAudioContext;
    assert.deepEqual(audioContext.options, {'sampleRate': 24000});
    assert.deepEqual(Object.keys(listeners), ['pointerdown', 'pointerup', 'keydown']);
    assert.equal(voice.lines.size, 1);
    await flushTasks();
    assert.deepEqual(picovox.calls, [
        ['Hello there.', {'voice': 'sarah', 'style': 'angry', 'rate': 1.2, 'seed': 1000, 'pause': 0, 'sampleRate': 24000}],
        ['How are you?', {'voice': 'sarah', 'style': 'angry', 'rate': 1.2, 'seed': 1001, 'pause': 0.24, 'sampleRate': 24000}]
    ]);
    assert.deepEqual(audioContext.calls, ['resume', 'resume']);
    assert.deepEqual(audioContext.sources.map((source) => source.startTime), [0.05, 1.05]);
    assert.equal(voice.lines.size, 1);
    assert.equal(voice.ready(), true);

    // The lines aren't the voice playback
    assert.equal(voice.state(), null);
    assert.equal(voice.audioContext, null);
    assert.deepEqual(changes, [null]);

    // Say another line, over the first - an unknown voice and an unknown style are the defaults
    audioContext.currentTime = 0.5;
    voice.say('Go.\n\nGo again.', 'unknown', 'unknown', 1);
    assert.equal(voice.lineAudioContext, audioContext);
    await flushTasks();
    assert.deepEqual(picovox.calls.slice(2), [
        ['Go.', {'voice': 'michael', 'style': 'neutral', 'rate': 1, 'seed': 1000, 'pause': 0, 'sampleRate': 24000}],
        ['Go again.', {'voice': 'michael', 'style': 'neutral', 'rate': 1, 'seed': 1001, 'pause': 0.4, 'sampleRate': 24000}]
    ]);
    assert.deepEqual(audioContext.sources.map((source) => source.startTime), [0.05, 1.05, 0.55, 1.55]);
    assert.equal(voice.lines.size, 2);

    // Say a line in the default voice
    voice.say('Three.', null, 'shouting', 1);
    await flushTasks();
    assert.deepEqual(
        picovox.calls[4],
        ['Three.', {'voice': 'michael', 'style': 'shouting', 'rate': 1, 'seed': 1000, 'pause': 0, 'sampleRate': 24000}]
    );
    assert.equal(voice.lines.size, 3);

    // The lines end as their audio ends - the second line's second sentence is still playing
    endSources(audioContext, 1.2);
    assert.equal(voice.lines.size, 1);
    endSources(audioContext, 3);
    assert.equal(voice.lines.size, 0);
    assert.deepEqual(errors, []);
});


test('MarkdownUpVoice, say audio ends while synthesizing', async () => {
    const {voice} = testVoice(2);
    voice.say('One.', null, 'neutral', 1);
    await voice.load();

    // The first block's audio ends before the line is done
    for (let ix = 0; ix < 10 && voice.lineAudioContext.sources.length === 0; ix++) {
        await Promise.resolve();
    }
    assert.equal(voice.lineAudioContext.sources.length, 1);
    endSources(voice.lineAudioContext, 2);
    assert.equal(voice.lines.size, 1);
    await flushTasks();
    assert.equal(voice.lineAudioContext.sources.length, 2);
    assert.equal(voice.lines.size, 1);
    endSources(voice.lineAudioContext, 4);
    assert.equal(voice.lines.size, 0);
});


test('MarkdownUpVoice, sayStop', async () => {
    const {voice, errors, picovox} = testVoice(3);

    // Stop with no lines
    voice.sayStop();
    assert.equal(voice.lineAudioContext, null);

    // Stop the lines that are playing
    voice.say('One.', null, 'neutral', 1);
    voice.say('Two.', null, 'neutral', 1);
    await flushTasks();
    const audioContext = voice.lineAudioContext;
    assert.equal(audioContext.sources.length, 6);
    assert.equal(voice.lines.size, 2);
    voice.sayStop();
    assert.equal(voice.lines.size, 0);
    assert.deepEqual(audioContext.sources.map((source) => source.stopped), [true, true, true, true, true, true]);

    // Stop a line before it's synthesized
    voice.say('Three.', null, 'neutral', 1);
    voice.sayStop();
    await flushTasks();
    assert.equal(picovox.calls.length, 2);
    assert.equal(voice.lines.size, 0);

    // Stop a line while it's synthesized
    voice.say('Four.', null, 'neutral', 1);
    for (let ix = 0; ix < 10 && audioContext.sources.length === 6; ix++) {
        await Promise.resolve();
    }
    assert.equal(audioContext.sources.length, 7);
    voice.sayStop();
    await flushTasks();
    assert.equal(audioContext.sources.length, 7);
    assert.equal(voice.lines.size, 0);
    assert.deepEqual(errors, []);
});


test('MarkdownUpVoice, say audio not started', async () => {
    const {voice, errors, listeners, picovox} = testVoice();

    // The browser hasn't let the audio start - the line is dropped
    MockAudioContext.allowed = false;
    assert.equal(voice.ready(), false);
    MockAudioContext.allowed = true;
    const audioContext = voice.lineAudioContext;
    assert.deepEqual(audioContext.calls, ['resume']);
    assert.equal(audioContext.state, 'suspended');
    audioContext.allowed = false;
    voice.say('One.', null, 'neutral', 1);
    await flushTasks();
    assert.deepEqual(audioContext.calls, ['resume', 'resume']);
    assert.deepEqual(picovox.calls, []);
    assert.equal(voice.lines.size, 0);
    assert.equal(voice.ready(), false);

    // The user interacts with the page - the audio starts
    audioContext.allowed = true;
    listeners.pointerup();
    assert.deepEqual(audioContext.calls, ['resume', 'resume', 'resume']);
    assert.equal(audioContext.state, 'running');
    assert.equal(voice.ready(), true);
    listeners.keydown();
    listeners.pointerdown();
    assert.deepEqual(audioContext.calls, ['resume', 'resume', 'resume']);

    // The lines are heard
    voice.say('Two.', null, 'neutral', 1);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['Two.']);
    assert.deepEqual(errors, []);
    voice.sayStop();
});


test('MarkdownUpVoice, say error', async () => {
    const {voice, errors, picovox} = testVoice();
    picovox.sentenceBlocks = () => {
        throw new Error('Synthesis failed');
    };
    voice.say('One.', null, 'neutral', 1);
    await flushTasks();
    assert.deepEqual(errors, ['MarkdownUp: Voice line failed: Error: Synthesis failed']);
    assert.equal(voice.lines.size, 0);
});


test('MarkdownUpVoice, prepare', async () => {
    const {voice, picovox} = testVoice();
    voice.prepare();
    assert.deepEqual(voice.lineAudioContext.calls, ['resume']);
    assert.equal(voice.lineAudioContext.state, 'running');
    await flushTasks();
    assert.equal(voice.picovox, picovox);

    // A failed load is retried
    const {voice: voice2, errors} = testVoice();
    voice2.loadFn = () => Promise.reject(new Error('Load failed'));
    voice2.prepare();
    await flushTasks();
    assert.equal(voice2.picovox, null);
    assert.equal(voice2.loading, null);
    assert.deepEqual(errors, []);
});


//
// Sections
//


test('voiceElementsParagraphs, section IDs', () => {
    const elements = markdownElements(markdownParse(`\
# The Title

Hello.

- item

  ### Nested
`), {'headerIds': true, 'usedHeaderIds': {}});
    assert.deepEqual(voiceElementsParagraphs([elements, {'html': 'h2', 'attr': {'class': 'other'}, 'elem': {'text': 'No ID'}}]), [
        {'text': 'The Title', 'section': true, 'id': 'the-title'},
        {'text': 'Hello.', 'section': false},
        {'text': 'item', 'section': false},
        {'text': 'Nested', 'section': false},
        {'text': 'No ID', 'section': true}
    ]);
});


test('voiceTextRange', () => {
    const {window} = new JSDOM(`\
<div id="app">Hello there.</div>
<p><a>Hello there.</a> Hello <b>there</b>. How are you?</p>
<pre>Good.</pre><button>Good.</button><svg><text>Good.</text></svg>
<table><tr><td>Good</td><td>bye!)</td></tr></table>
`);
    const {body} = window.document;
    const isExcluded = (element) => element.id === 'app';
    const textRange = (texts, ixSentence) => {
        const range = voiceTextRange(window, body, isExcluded, texts.map((text) => ({text})), ixSentence);
        if (range === null) {
            return null;
        }
        return [range.toString(), range.startContainer.parentNode.localName, range.endContainer.parentNode.localName];
    };

    // A sentence that spans elements - the excluded element's, the link button's, and the code block's text isn't read
    // aloud, and punctuation outside the sentence's last text node isn't in its range
    const sentences = ['Hello there.', 'How are you?', 'Good.', 'bye!)'];
    assert.deepEqual(textRange(sentences, 0), ['Hello there', 'p', 'b']);

    // A sentence's range ends with its punctuation
    assert.deepEqual(textRange(sentences, 1), ['How are you?', 'p', 'p']);

    // The sentences are found in order - the controls' and graphics' text isn't read aloud
    assert.deepEqual(textRange(sentences, 2), ['Good', 'td', 'td']);
    assert.deepEqual(textRange(sentences, 3), ['bye!)', 'td', 'td']);

    // A sentence that isn't found has no range - and an earlier sentence that isn't found is skipped
    assert.equal(textRange(['Missing.'], 0), null);
    assert.equal(textRange(['How are you?', 'Hello there.'], 1), null);
    assert.deepEqual(textRange(['Missing.', 'How are you?'], 1), ['How are you?', 'p', 'p']);
});


test('voiceElementsSections', () => {
    const elements = [
        {'html': 'h1', 'attr': {'id': 'the-title'}, 'elem': {'text': 'The  Title '}},
        {'html': 'p', 'elem': {'text': 'Hello.'}},
        {'html': 'hr'},
        {
            'html': 'h2',
            'elem': [{'text': 'No '}, {'html': 'em', 'elem': {'text': 'ID'}}, {'html': 'img'}, {'svg': 'svg'}, {'html': 'span'}, null]
        },
        {'html': 'h3', 'attr': {'id': 'image'}, 'elem': {'html': 'img'}},
        {'html': 'h3'},
        {'html': 'ul', 'elem': {'html': 'li', 'elem': {'html': 'h4', 'attr': {'id': 'nested'}, 'elem': {'text': 'Nested'}}}},
        {'html': 'pre', 'elem': {'html': 'h5', 'elem': {'text': 'Code'}}},
        {'svg': 'svg', 'elem': {'html': 'h5', 'elem': {'text': 'Graphics'}}},
        {'html': 'div', 'elem': [{'html': 'H6', 'attr': {'class': 'other'}, 'elem': {'text': 42}}]},
        'text',
        null
    ];
    assert.deepEqual(voiceElementsSections(elements), [
        {'level': 1, 'text': 'The Title', 'id': 'the-title'},
        {'level': 2, 'text': 'No ID', 'id': null},
        {'level': 6, 'text': '42', 'id': null}
    ]);
    assert.deepEqual(voiceElementsSections(null), []);
});


// The test text in sections with IDs - the sentence indexes 0, 1 (a section), 2, 3 (a section), and 4
const sectionIdParagraphs = [
    {'text': 'Intro one.', 'section': false},
    {'text': 'First Section', 'section': true, 'id': 'first'},
    {'text': 'Body one.', 'section': false},
    {'text': 'Second Section', 'section': true, 'id': 'second'},
    {'text': 'Body two.', 'section': false}
];


// Helper to record a test voice playback's timers - each {callback, delay, cleared} - rather than run them
function testVoiceTimers(voice) {
    const timers = [];
    voice.window.setTimeout = (callback, delay) => {
        const timer = {callback, 'delay': Math.round(delay), 'cleared': false};
        timers.push(timer);
        return timer;
    };
    voice.window.clearTimeout = (timer) => {
        if (timer !== null) {
            timer.cleared = true;
        }
    };
    return timers;
}


test('MarkdownUpVoice, speak from a section', async () => {
    const {voice, changes, sentencesPlayed, picovox} = testVoice();
    const timers = testVoiceTimers(voice);
    assert.equal(voice.sectionId(), null);

    // Speak from the second section
    voice.speak(sectionIdParagraphs, true, null, {'sectionId': 'second'});
    assert.equal(voice.playback.position, 3);
    assert.deepEqual(voice.playback.sentences.map(({sectionId}) => sectionId), [null, 'first', 'first', 'second', 'second']);
    assert.equal(voice.sentences().index, 3);
    assert.equal(voice.sectionId(), 'second');
    assert.deepEqual(changes, [{'key': null, 'playing': true}]);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['Second Section', 'Body two.']);
    assert.deepEqual(timers.map(({delay, cleared}) => [delay, cleared]), [[1050, false]]);
    assert.equal(changes.length, 2);

    // Skip back to the first section - the sentence changes at once, and again as each later sentence's audio starts
    const {audioContext} = voice;
    audioContext.currentTime = 0.5;
    assert.deepEqual(voice.skipBack(), {'start': false, 'sectionId': 'first'});
    assert.equal(voice.playback.run.position, 1);
    assert.equal(voice.sentences().index, 1);
    assert.equal(voice.sectionId(), 'first');
    assert.equal(changes.length, 3);
    await flushTasks();
    assert.deepEqual(picovox.calls.slice(2).map(([text]) => text), ['First Section', 'Body one.', 'Second Section', 'Body two.']);
    assert.deepEqual(
        timers.map(({delay, cleared}) => [delay, cleared]),
        [[1050, true], [1050, false], [2050, false], [3050, false]]
    );

    // Pause - the sentence doesn't change while the playback is paused
    voice.pause();
    assert.deepEqual(
        timers.map(({delay, cleared}) => [delay, cleared]),
        [[1050, true], [1050, true], [2050, true], [3050, true]]
    );
    assert.equal(voice.sentences().index, 1);
    assert.equal(changes.length, 4);

    // Play - the sentences change when their audio starts (the playback played on into them)
    audioContext.currentTime = 1.5;
    voice.play();
    assert.deepEqual(timers.slice(4).map(({delay, cleared}) => [delay, cleared]), [[50, false], [1050, false], [2050, false]]);
    assert.equal(changes.length, 5);
    assert.deepEqual(sentencesPlayed, []);
    timers[4].callback();
    assert.equal(voice.sentences().index, 2);
    assert.equal(voice.sectionId(), 'first');
    timers[5].callback();
    assert.equal(voice.sentences().index, 3);
    assert.equal(voice.sectionId(), 'second');
    assert.deepEqual(voice.playback.run.changes.map(({time, index}) => [time, index]), [[3.55, 4]]);
    assert.equal(changes.length, 7);
    assert.deepEqual(sentencesPlayed, [2, 3]);

    // Rewind - before the first section; the stopped run's timers are cleared
    timers.length = 0;
    assert.deepEqual(voice.rewind(), {'start': true, 'sectionId': null});
    assert.equal(voice.sectionId(), null);
    assert.equal(changes.length, 8);
    await flushTasks();
    assert.deepEqual(timers.map(({delay, cleared}) => [delay, cleared]), [[1050, false], [2050, false], [3050, false]]);
    voice.rewind();
    assert.deepEqual(timers.map(({delay, cleared}) => [delay, cleared]), [[1050, true], [2050, true], [3050, true]]);
    assert.equal(changes.length, 8);
    await flushTasks();

    // Skip forward while paused - the sentence changes at once
    voice.pause();
    assert.equal(changes.length, 9);
    assert.deepEqual(voice.skipForward(), {'start': false, 'sectionId': 'first'});
    assert.equal(voice.playback.position, 1);
    assert.equal(voice.sectionId(), 'first');
    assert.equal(changes.length, 10);

    // Skip back while paused - back to before the first section
    assert.deepEqual(voice.skipBack(), {'start': true, 'sectionId': null});
    assert.equal(voice.playback.position, 0);
    assert.equal(voice.sectionId(), null);
    assert.equal(changes.length, 11);

    // Rewind while paused - no change
    voice.rewind();
    assert.equal(changes.length, 11);

    // Close
    voice.close();
    assert.equal(voice.sectionId(), null);
    assert.equal(changes.length, 12);
    assert.deepEqual(sentencesPlayed, [2, 3]);
});


test('MarkdownUpVoice, sentences scheduled while paused', async () => {
    const {voice, changes} = testVoice();
    const timers = testVoiceTimers(voice);

    // Pause before the sentences' audio is scheduled - their sentence changes wait for the playback to play
    voice.speak(sectionIdParagraphs, true, null);
    voice.pause();
    await flushTasks();
    assert.deepEqual(timers, []);
    assert.deepEqual(voice.playback.run.changes.map(({time, index}) => [time, index]), [[1.05, 1], [2.05, 2], [3.05, 3]]);
    assert.equal(voice.sentences().index, 0);
    assert.equal(voice.sectionId(), null);

    // Play
    voice.play();
    assert.deepEqual(timers.map(({delay, cleared}) => [delay, cleared]), [[1050, false], [2050, false], [3050, false]]);
    timers[0].callback();
    assert.equal(voice.sectionId(), 'first');
    timers[1].callback();
    assert.equal(voice.sectionId(), 'first');
    timers[2].callback();
    assert.equal(voice.sectionId(), 'second');
    assert.equal(voice.sentences().index, 3);

    // The playback ends - it's back at the start, before the first section
    const changeCount = changes.length;
    for (const currentTime of [10, 20]) {
        endSources(voice.audioContext, currentTime);
        await flushTasks();
    }
    assert.deepEqual(voice.state(), {'key': null, 'playing': false});
    assert.equal(voice.sentences().index, 0);
    assert.equal(voice.sectionId(), null);
    assert.equal(changes.length, changeCount + 1);
    voice.close();
});


test('MarkdownUpVoice, sentence change before its audio starts', async () => {
    // A sentence whose audio has already started (the timer is late) changes at once
    const {voice} = testVoice();
    const timers = testVoiceTimers(voice);
    voice.speak(sectionIdParagraphs, true, null);
    voice.pause();
    await flushTasks();
    voice.audioContext.currentTime = 2;
    voice.play();
    assert.deepEqual(timers.map(({delay}) => delay), [0, 50, 1050]);
    voice.close();
    assert.deepEqual(timers.map(({cleared}) => cleared), [true, true, true]);
});


test('MarkdownUpVoice, sentence back and forward', async () => {
    const {voice} = testVoice(3);
    testVoiceTimers(voice);

    // No playback
    assert.equal(voice.sentenceBack(), null);
    assert.equal(voice.sentenceForward(), null);

    // No text
    voice.speak([], true, null);
    assert.equal(voice.sentenceBack(), null);
    assert.equal(voice.sentenceForward(), null);

    // Next sentence - into a section, then within it
    voice.speak(sectionIdParagraphs, true, null);
    await flushTasks();
    const {audioContext} = voice;
    assert.deepEqual(voice.sentenceForward(), {'start': false, 'sectionId': 'first'});
    assert.equal(voice.playback.position, 1);
    assert.deepEqual(voice.sentenceForward(), {'start': false, 'sectionId': null});
    assert.equal(voice.playback.position, 2);
    assert.equal(voice.sentences().index, 2);
    await flushTasks();

    // Previous sentence, near the sentence's start - the previous sentence
    assert.deepEqual(voice.sentenceBack(), {'start': false, 'sectionId': 'first'});
    assert.equal(voice.playback.position, 1);
    await flushTasks();

    // Previous sentence, more than two seconds into the sentence - the sentence's start
    audioContext.currentTime = 2.5;
    assert.equal(voice.playbackSentence(), 1);
    assert.deepEqual(voice.sentenceBack(), {'start': false, 'sectionId': 'first'});
    assert.equal(voice.playback.run.position, 1);
    await flushTasks();

    // Previous sentence from the first sentence - its start
    voice.rewind();
    assert.deepEqual(voice.sentenceBack(), {'start': true, 'sectionId': null});
    assert.equal(voice.playback.position, 0);

    // Next sentence from the last sentence - the playback doesn't move
    voice.seek(1000);
    assert.equal(voice.playback.position, 4);
    assert.equal(voice.sentenceForward(), null);
    assert.equal(voice.playback.position, 4);
    await flushTasks();

    // The playback ends - previous sentence from the start
    for (const currentTime of [10, 20]) {
        endSources(audioContext, currentTime);
        await flushTasks();
    }
    assert.equal(voice.playback.run, null);
    assert.deepEqual(voice.sentenceBack(), {'start': true, 'sectionId': null});

    // Previous sentence past the end of text that isn't final - the last sentence
    voice.speak([{'text': 'One. Two. Thr', 'section': false}], false, null);
    for (const currentTime of [30, 40]) {
        await flushTasks();
        endSources(audioContext, currentTime);
    }
    await flushTasks();
    assert.equal(voice.playback.position, 2);
    assert.deepEqual(voice.sentenceBack(), {'start': false, 'sectionId': null});
    assert.equal(voice.playback.position, 1);
    voice.close();
});


test('MarkdownUpVoice, moved', async () => {
    const {voice} = testVoice();

    // No playback
    assert.equal(voice.rewind(), null);
    assert.equal(voice.skipBack(), null);
    assert.equal(voice.skipForward(), null);

    // No text yet
    voice.speak([], false, null);
    assert.equal(voice.skipBack(), null);
    assert.equal(voice.skipForward(), null);
    assert.deepEqual(voice.rewind(), {'start': true, 'sectionId': null});

    // Skip forward, skip back, and rewind return where the playback moved to
    voice.speak(sectionIdParagraphs, true, null);
    assert.deepEqual(voice.skipForward(), {'start': false, 'sectionId': 'first'});
    assert.deepEqual(voice.skipForward(), {'start': false, 'sectionId': 'second'});
    assert.equal(voice.skipForward(), null);
    assert.deepEqual(voice.skipBack(), {'start': false, 'sectionId': 'first'});
    assert.deepEqual(voice.skipBack(), {'start': true, 'sectionId': null});
    assert.deepEqual(voice.skipBack(), {'start': true, 'sectionId': null});
    voice.skipForward();
    assert.deepEqual(voice.rewind(), {'start': true, 'sectionId': null});

    // Past the end of the text - back to the start of the last section
    voice.pause();
    voice.runStop();
    voice.playback.position = 5;
    assert.deepEqual(voice.skipBack(), {'start': false, 'sectionId': 'second'});

    // Skip by paragraph (the text has one section) - a paragraph isn't the start of a section
    voice.speak([
        {'text': 'The Title', 'section': true, 'id': 'the-title'},
        {'text': 'One.', 'section': false},
        {'text': 'Two.', 'section': false}
    ], true, null);
    assert.deepEqual(voice.skipForward(), {'start': false, 'sectionId': null});
    assert.equal(voice.sectionId(), 'the-title');
    assert.deepEqual(voice.skipForward(), {'start': false, 'sectionId': null});
    assert.deepEqual(voice.skipBack(), {'start': false, 'sectionId': null});
    assert.deepEqual(voice.skipBack(), {'start': true, 'sectionId': 'the-title'});
    voice.close();
    await flushTasks();
});


test('MarkdownUpVoice, place', () => {
    const {voice} = testVoice();

    // No playback, or no sentences
    assert.equal(voice.place(), null);
    voice.speak([], true, null);
    assert.equal(voice.place(), null);

    // A sentence before any section, and a sentence in a section with an ID
    voice.speak(sectionIdParagraphs, true, null);
    assert.deepEqual(voice.place(), {'index': 0, 'words': 'Introone'});
    voice.sentenceForward();
    voice.sentenceForward();
    assert.deepEqual(voice.place(), {'index': 2, 'words': 'Bodyone', 'sectionId': 'first'});
    voice.close();
    assert.equal(voice.place(), null);
});


test('MarkdownUpVoice, speak from a place', () => {
    const {voice} = testVoice();
    const paragraphs = [
        {'text': 'Yes. Intro.', 'section': false},
        {'text': 'First', 'section': true, 'id': 'first'},
        {'text': 'Yes. Body one.', 'section': false},
        {'text': 'Second', 'section': true, 'id': 'second'},
        {'text': 'Yes. Body two.', 'section': false}
    ];

    // The place's sentence - the one with its words nearest its index
    voice.speak(paragraphs, true, null, {'index': 3, 'words': 'Bodyone'});
    assert.equal(voice.playback.position, 4);
    voice.speak(paragraphs, true, null, {'index': 4, 'words': 'Yes'});
    assert.equal(voice.playback.position, 3);
    voice.speak(paragraphs, true, null, {'index': 6, 'words': 'Yes'});
    assert.equal(voice.playback.position, 6);
    voice.speak(paragraphs, true, null, {'index': 0, 'words': 'Yes'});
    assert.equal(voice.playback.position, 0);

    // The place's sentence isn't found - its section's start, or else the start
    voice.speak(paragraphs, true, null, {'index': 3, 'words': 'Bodythree', 'sectionId': 'second'});
    assert.equal(voice.playback.position, 5);
    voice.speak(paragraphs, true, null, {'index': 3, 'words': 'Bodythree', 'sectionId': 'third'});
    assert.equal(voice.playback.position, 0);
    voice.speak(paragraphs, true, null, {'index': 3, 'words': 'Bodythree'});
    assert.equal(voice.playback.position, 0);
    voice.close();
});


test('MarkdownUpVoice, speak from an unknown section', async () => {
    const {voice, picovox} = testVoice();
    voice.speak(sectionIdParagraphs, true, null, {'sectionId': 'unknown'});
    assert.equal(voice.playback.position, 0);
    assert.equal(voice.sectionId(), null);
    await flushTasks();
    assert.deepEqual(picovox.calls.map(([text]) => text), ['Intro one.', 'First Section', 'Body one.', 'Second Section']);
    assert.equal(voice.sectionId(), 'second');
    voice.close();
});


test('MarkdownUpVoice, speak from a section, no text', () => {
    const {voice} = testVoice();
    voice.speak([], true, null, {'sectionId': 'first'});
    assert.equal(voice.playback.position, 0);
    assert.equal(voice.sectionId(), null);
    voice.close();
});
