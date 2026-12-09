// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

import {MockAudioContext, flushTasks} from './voiceMock.js';
import {MarkdownUpSong} from '../lib/song.js';
import {strict as assert} from 'node:assert';
import {mockPicosong} from './songMock.js';
import test from 'node:test';


// Helper to create a test song playback - with a mock audio context and a mock picosong. The "ended" array is the
// arguments of the playbacks' "onEnded" calls.
function testSong() {
    const listeners = {};
    const window = {
        'AudioContext': MockAudioContext,
        'addEventListener': (type, listener) => {
            listeners[type] = listener;
        }
    };
    const song = new MarkdownUpSong(window);
    const picosong = mockPicosong();
    song.loadFn = () => Promise.resolve(picosong);
    const ended = [];
    const onEnded = (error) => {
        ended.push(error);
    };
    return {song, picosong, ended, onEnded, listeners};
}


// A song's Song Markdown text
const songText = `\
# Song: Test
genre: Rock
bpm: 120
beatsPerBar: 4
stepsPerBeat: 2

A test song.

## Voices
piano: piano 0.8

## verse
chords: C | G
piano @C4: root - - - root - - -

## Form
verse
`;


test('MarkdownUpSong, play', async () => {
    const {song, picosong, ended, onEnded} = testSong();
    assert.equal(song.state(), null);
    assert.equal(song.audioContext, null);

    // Play a song - its audio context is picosong's sample rate, and it's resumed at once
    const songModel = {'title': 'Test'};
    song.play(songModel, 'a', onEnded);
    const {audioContext} = song;
    assert.deepEqual(audioContext.options, {'sampleRate': 44100});
    assert.deepEqual(audioContext.calls, ['resume']);
    assert.deepEqual(song.state(), {'key': 'a', 'playing': true, 'time': 0, 'seconds': null});
    assert.deepEqual(picosong.audios, []);

    // picosong loads - the song is rendered and played in the audio context
    await flushTasks();
    assert.equal(picosong.audios.length, 1);
    assert.equal(picosong.audios[0].song, songModel);
    assert.equal(picosong.audios[0].window, song.window);
    assert.equal(picosong.playbacks.length, 1);
    assert.equal(picosong.playbacks[0].audio, picosong.audios[0]);
    assert.equal(picosong.playbacks[0].options.context, audioContext);
    assert.deepEqual(song.state(), {'key': 'a', 'playing': true, 'time': 0, 'seconds': 90});
    picosong.playbacks[0].time = 12.5;
    assert.deepEqual(song.state(), {'key': 'a', 'playing': true, 'time': 12.5, 'seconds': 90});
    assert.deepEqual(ended, []);

    // The song plays to its end - the playback is closed
    picosong.playbacks[0].options.onEnded(null);
    assert.deepEqual(ended, [null]);
    assert.equal(song.state(), null);
    assert.deepEqual(audioContext.calls, ['resume', 'suspend']);

    // A playback that has ended doesn't end again
    picosong.playbacks[0].options.onEnded(null);
    assert.deepEqual(ended, [null]);

    // Play Song Markdown text, in the same audio context
    song.play('# Song: Test 2', null, onEnded);
    assert.equal(song.audioContext, audioContext);
    assert.deepEqual(audioContext.calls, ['resume', 'suspend', 'resume']);
    await flushTasks();
    assert.deepEqual(picosong.audios[1].song, {'title': 'Test 2'});
    assert.deepEqual(song.state(), {'key': null, 'playing': true, 'time': 0, 'seconds': 90});
    song.close();
    assert.deepEqual(ended, [null]);
});


test('MarkdownUpSong, play invalid', async () => {
    const {song, picosong, ended, onEnded} = testSong();

    // A song model that isn't valid
    song.play({}, null, onEnded);
    assert.deepEqual(song.state(), {'key': null, 'playing': true, 'time': 0, 'seconds': null});
    await flushTasks();
    assert.deepEqual(ended, ['Required member "title" missing']);
    assert.equal(song.state(), null);
    assert.deepEqual(song.audioContext.calls, ['resume', 'suspend']);

    // Song Markdown text that isn't valid - the error message has a line for each of its errors
    song.play('Hello', null, onEnded);
    await flushTasks();
    assert.deepEqual(ended.slice(1), ['Line 1: No heading\nLine 2: No voices']);
    assert.equal(song.state(), null);

    // Song Markdown text that's an album
    song.play('# Album: Test', null, onEnded);
    await flushTasks();
    assert.deepEqual(ended.slice(2), ['The Song Markdown text is an album, not a song']);
    assert.equal(song.state(), null);
    assert.deepEqual(picosong.audios, []);
});


test('MarkdownUpSong, play error', async () => {
    const {song, picosong, ended, onEnded} = testSong();

    // A song that can't be rendered - its audio's rendering is stopped
    song.play({'title': 'Test'}, null, onEnded);
    await flushTasks();
    picosong.playbacks[0].options.onEnded(new Error('The song is not rendered'));
    assert.deepEqual(ended, ['The song is not rendered']);
    assert.equal(song.state(), null);
    assert.equal(picosong.playbacks[0].stopped, true);
    assert.equal(picosong.audios[0].stopped, true);

    // A song whose playback can't be created
    picosong.playback = () => {
        throw new Error('No playback');
    };
    song.play({'title': 'Test'}, null, onEnded);
    await flushTasks();
    assert.deepEqual(ended, ['The song is not rendered', 'No playback']);
    assert.equal(song.state(), null);
    assert.equal(picosong.audios[1].stopped, true);
});


test('MarkdownUpSong, pause and resume', async () => {
    const {song, picosong, ended, onEnded} = testSong();

    // There is no playback to pause, resume, or close
    song.pause();
    song.resume();
    song.close();
    assert.equal(song.state(), null);
    assert.equal(song.audioContext, null);

    // Pause and resume the playback - its audio context is suspended and resumed
    song.play({'title': 'Test'}, 'a', onEnded);
    await flushTasks();
    const {audioContext} = song;
    song.resume();
    assert.deepEqual(audioContext.calls, ['resume']);
    song.pause();
    song.pause();
    assert.deepEqual(song.state(), {'key': 'a', 'playing': false, 'time': 0, 'seconds': 90});
    assert.deepEqual(audioContext.calls, ['resume', 'suspend']);
    song.resume();
    song.resume();
    assert.deepEqual(song.state(), {'key': 'a', 'playing': true, 'time': 0, 'seconds': 90});
    assert.deepEqual(audioContext.calls, ['resume', 'suspend', 'resume']);

    // Close the playback - the song stops, and its "onEnded" isn't called
    song.close();
    assert.equal(song.state(), null);
    assert.equal(picosong.playbacks[0].stopped, true);
    assert.equal(picosong.audios[0].stopped, true);
    assert.deepEqual(audioContext.calls, ['resume', 'suspend', 'resume', 'suspend']);
    assert.deepEqual(ended, []);
});


test('MarkdownUpSong, audio not started', async () => {
    // The browser hasn't let the audio start - the song waits
    const {song, picosong, ended, onEnded, listeners} = testSong();
    MockAudioContext.allowed = false;
    try {
        song.play({'title': 'Test'}, null, onEnded);
    } finally {
        MockAudioContext.allowed = true;
    }
    await flushTasks();
    const {audioContext} = song;
    assert.deepEqual(Object.keys(listeners), ['pointerdown', 'pointerup', 'keydown']);
    assert.equal(audioContext.state, 'suspended');
    assert.deepEqual(audioContext.calls, ['resume']);
    assert.equal(picosong.playbacks.length, 1);
    assert.deepEqual(song.state(), {'key': null, 'playing': true, 'time': 0, 'seconds': 90});

    // The user interacts with the page - the song starts
    audioContext.allowed = true;
    listeners.pointerdown();
    assert.equal(audioContext.state, 'running');
    assert.deepEqual(audioContext.calls, ['resume', 'resume']);

    // The audio is running, the playback is paused, or there's no playback - an interaction changes nothing
    listeners.pointerup();
    song.pause();
    listeners.keydown();
    song.close();
    listeners.keydown();
    assert.deepEqual(audioContext.calls, ['resume', 'resume', 'suspend', 'suspend']);
    assert.deepEqual(ended, []);
});


test('MarkdownUpSong, play closes the playback', async () => {
    const {song, picosong, ended, onEnded} = testSong();

    // A song that's played as another loads is the only one that's rendered
    song.play({'title': 'Test 1'}, 1, onEnded);
    song.play({'title': 'Test 2'}, 2, onEnded);
    await flushTasks();
    assert.deepEqual(picosong.audios.map((audio) => audio.song), [{'title': 'Test 2'}]);
    assert.deepEqual(song.state(), {'key': 2, 'playing': true, 'time': 0, 'seconds': 90});

    // A song that's played as another plays stops it
    song.play({'title': 'Test 3'}, 3, onEnded);
    assert.equal(picosong.playbacks[0].stopped, true);
    assert.equal(picosong.audios[0].stopped, true);
    await flushTasks();
    assert.deepEqual(picosong.audios.map((audio) => audio.song), [{'title': 'Test 2'}, {'title': 'Test 3'}]);
    assert.deepEqual(song.state(), {'key': 3, 'playing': true, 'time': 0, 'seconds': 90});
    assert.equal(picosong.playbacks[1].stopped, false);
    assert.deepEqual(ended, []);
    song.close();
});


test('MarkdownUpSong, load error', async () => {
    const {song, picosong, ended, onEnded} = testSong();
    let loadCount = 0;
    song.loadFn = () => {
        loadCount += 1;
        return loadCount === 1 ? Promise.reject(new Error('Load failed')) : Promise.resolve(picosong);
    };

    // picosong fails to load - the playback ends
    song.play({'title': 'Test'}, null, onEnded);
    await flushTasks();
    assert.deepEqual(ended, ['Load failed']);
    assert.equal(song.state(), null);

    // The load is retried
    song.play({'title': 'Test'}, null, onEnded);
    await flushTasks();
    assert.equal(loadCount, 2);
    assert.equal(picosong.playbacks.length, 1);
    song.close();

    // picosong is loaded once
    song.play({'title': 'Test'}, null, onEnded);
    await flushTasks();
    assert.equal(loadCount, 2);
    assert.equal(picosong.playbacks.length, 2);
    song.close();
    assert.deepEqual(ended, ['Load failed']);
});


test('MarkdownUpSong, load error after close', async () => {
    const {song, ended, onEnded} = testSong();
    song.loadFn = () => Promise.reject(new Error('Load failed'));
    song.play({'title': 'Test'}, null, onEnded);
    song.close();
    await flushTasks();
    assert.deepEqual(ended, []);
    assert.equal(song.state(), null);
});


test('MarkdownUpSong, prepare', async () => {
    const {song, picosong} = testSong();

    // Load picosong and all of the instruments, a song model's instruments, and a Song Markdown text's instruments
    song.prepare(null);
    song.prepare({'title': 'Test 1'});
    song.prepare('# Song: Test 2');
    await flushTasks();
    assert.deepEqual(picosong.calls, [
        ['load', null],
        ['load', {'title': 'Test 1'}],
        ['load', {'title': 'Test 2'}]
    ]);
    assert.equal(song.audioContext, null);

    // A song that isn't valid is ignored
    song.prepare({});
    await flushTasks();
    assert.equal(picosong.calls.length, 3);

    // A load failure is ignored
    const {'song': song2} = testSong();
    song2.loadFn = () => Promise.reject(new Error('Load failed'));
    song2.prepare(null);
    await flushTasks();
    assert.equal(song2.loading, null);
});


test('MarkdownUpSong, audio session', () => {
    // Where the browser has audio sessions, the page's audio is playback audio (an iPhone in silent mode plays it)
    const {song, onEnded} = testSong();
    const audioSession = {'type': 'auto'};
    song.window.navigator = {audioSession};
    song.play({'title': 'Test'}, null, onEnded);
    assert.equal(audioSession.type, 'playback');
    song.close();
});


test('MarkdownUpSong, picosong', async () => {
    const window = {'AudioContext': MockAudioContext, 'addEventListener': () => null};
    const song = new MarkdownUpSong(window);
    const ended = [];
    const onEnded = (error) => {
        ended.push(error);
    };

    // picosong loads - a song's instruments are loaded
    const picosong = await song.load();
    const {'song': songModel, errors} = picosong.parse(`Here is the song:\n\n\`\`\`\n${songText}\`\`\`\n`);
    assert.deepEqual(errors, []);
    assert.equal(songModel.title, 'Test');
    assert.deepEqual(picosong.validate(songModel), []);
    assert.deepEqual(picosong.validate({}), ['Required member "title" missing']);
    await picosong.load(songModel);

    // Song Markdown text that isn't valid
    song.play('Hello', null, onEnded);
    await flushTasks();
    assert.deepEqual(ended, ['Line 1: The text must start with a "# Song: <title>" or a "# Album: <title>" heading']);

    // The song is rendered and played - there's no Web Audio to render it with
    song.play(songText, 'a', onEnded);
    await flushTasks();
    assert.equal(ended.length, 2);
    assert.match(ended[1], /OfflineAudioContext/);
    assert.equal(song.state(), null);
});
