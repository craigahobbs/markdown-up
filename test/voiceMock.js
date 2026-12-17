// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

// Voice playback test mocks - a mock Web Audio context, a mock media element, a mock Media Session, and a mock PicoVox


// A mock Web Audio context - its time is set by the test, and a test ends a source's audio by calling its "onended".
// Unless it's "allowed", it doesn't run (as when the browser hasn't let the audio start) - a new context is allowed
// if the class is. A test breaks it (as an iPhone does) by setting its state.
export class MockAudioContext {
    static allowed = true;

    constructor(options) {
        this.options = options;
        this.allowed = MockAudioContext.allowed;
        this.state = 'suspended';
        this.currentTime = 0;
        this.destination = {};
        this.onstatechange = null;
        this.streamDestination = null;
        this.calls = [];
        this.buffers = [];
        this.sources = [];
    }

    resume() {
        this.calls.push('resume');
        if (!this.allowed) {
            return new Promise(() => {
                // Never resolved
            });
        }
        this.state = 'running';
        return Promise.resolve();
    }

    suspend() {
        this.calls.push('suspend');
        if (this.state === 'closed') {
            return Promise.reject(new Error('The audio context is closed'));
        }
        this.state = 'suspended';
        return Promise.resolve();
    }

    close() {
        this.calls.push('close');
        if (this.state === 'closed') {
            return Promise.reject(new Error('The audio context is closed'));
        }
        this.state = 'closed';
        return Promise.resolve();
    }

    createMediaStreamDestination() {
        const track = {
            'readyState': 'live',
            'listeners': {},
            addEventListener(type, listener) {
                this.listeners[type] = listener;
            }
        };
        this.streamDestination = {'stream': {'getAudioTracks': () => [track]}};
        return this.streamDestination;
    }

    createBuffer(channels, length, sampleRate) {
        const buffer = {
            channels,
            length,
            sampleRate,
            'block': null,
            copyToChannel(block) {
                this.block = block;
            }
        };
        this.buffers.push(buffer);
        return buffer;
    }

    createBufferSource() {
        const source = {
            'buffer': null,
            'onended': null,
            'startTime': null,
            'stopped': false,
            'output': null,
            connect(output) {
                this.output = output;
            },
            start(time) {
                this.startTime = time;
            },
            stop() {
                this.stopped = true;
            }
        };
        this.sources.push(source);
        return source;
    }
}


// A mock media element - its "calls" are its play and pause calls, and its "listeners" are its event listeners. Unless
// the class is "allowed", it doesn't play (as when the browser hasn't let the audio start).
export class MockAudio {
    static allowed = true;

    constructor() {
        this.src = '';
        this.srcObject = null;
        this.loop = false;
        this.ended = false;
        this.paused = true;
        this.calls = [];
        this.listeners = {};
    }

    addEventListener(type, listener) {
        this.listeners[type] = listener;
    }

    play() {
        this.calls.push('play');
        this.paused = !MockAudio.allowed;
        return MockAudio.allowed ? Promise.resolve() : Promise.reject(new Error('The media element is not allowed to play'));
    }

    pause() {
        this.calls.push('pause');
        this.paused = true;
    }
}


// Set a window's mock voice playback classes - its audio context, its media element, and its object URLs (the
// returned object's "urls" are the object URLs created, as [URL, blob], and its "revoked" are those revoked)
export function mockVoiceWindow(window) {
    const objectURLs = {'urls': [], 'revoked': []};
    window.AudioContext = MockAudioContext;
    window.Audio = MockAudio;
    window.URL.createObjectURL = (blob) => {
        const url = `blob:voice-${objectURLs.urls.length}`;
        objectURLs.urls.push([url, blob]);
        return url;
    };
    window.URL.revokeObjectURL = (url) => {
        objectURLs.revoked.push(url);
    };
    return objectURLs;
}


// A mock Media Session - its "handlers" are its action handlers, and its "positions" are the position states set. It
// has no action in "unsupported".
export class MockMediaSession {
    constructor(unsupported = []) {
        this.unsupported = unsupported;
        this.metadata = null;
        this.playbackState = 'none';
        this.handlers = {};
        this.positions = [];
    }

    setActionHandler(action, handler) {
        if (this.unsupported.includes(action)) {
            throw new TypeError(`Unsupported action "${action}"`);
        }
        this.handlers[action] = handler;
    }

    setPositionState(position) {
        this.positions.push(position);
    }
}


// A mock Media Session metadata
export class MockMediaMetadata {
    constructor(metadata) {
        Object.assign(this, metadata);
    }
}


// The mock PicoVox voices
export const mockVoices = [
    {'key': 'male', 'label': 'Male', 'sex': 'male'},
    {'key': 'female', 'label': 'Female', 'sex': 'female'},
    {'key': 'sarah', 'label': 'Sarah', 'sex': 'female'},
    {'key': 'james', 'label': 'James', 'sex': 'male'},
    {'key': 'michael', 'label': 'Michael', 'sex': 'male'}
];


// Create a mock PicoVox - each sentence is a number of one-second blocks, and its "calls" are its sentenceBlocks calls
export function mockPicovox(blocks = 1) {
    const picovox = {
        'voices': mockVoices,
        'styles': ['neutral', 'angry', 'shouting'],
        'paragraphPause': 0.4,
        'sentencePause': 0.24,
        'calls': [],
        'sentenceBlocks': (text, options) => {
            picovox.calls.push([text, options]);
            return Array.from({'length': blocks}, () => new Float32Array(24000));
        }
    };
    return picovox;
}


// Drain the event loop (macrotasks and microtasks) so the voice playback's synthesis has time to run
export async function flushTasks() {
    for (let ix = 0; ix < 20; ix++) {
        // simple-lint-disable-next-line no-promise-executor-return
        await new Promise((resolve) => setTimeout(resolve, 0));
        await Promise.resolve();
    }
}
