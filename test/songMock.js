// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

// Song playback test mocks - a mock picosong (the mock Web Audio context is the voice playback's)


// Create a mock picosong. A valid song model has a "title", and a Song Markdown text is a "# Song: <title>" (or an
// "# Album: <title>") line. Its "calls" are its load calls, its "audios" are the audios it has rendered (each ninety
// seconds long), and its "playbacks" are the audios' playbacks - a test ends a playback by calling its "onEnded" option.
export function mockPicosong() {
    const picosong = {
        'calls': [],
        'audios': [],
        'playbacks': [],
        'load': (song) => {
            picosong.calls.push(['load', song]);
            return Promise.resolve();
        },
        'parse': (text) => {
            if (text.startsWith('# Song: ')) {
                return {'song': {'title': text.slice(8)}, 'album': null, 'errors': []};
            } else if (text.startsWith('# Album: ')) {
                return {'song': null, 'album': {'title': text.slice(9)}, 'errors': []};
            }
            return {'song': null, 'album': null, 'errors': ['Line 1: No heading', 'Line 2: No voices']};
        },
        'validate': (song) => ('title' in song ? [] : ['Required member "title" missing']),
        'audio': (song, window) => {
            const audio = {
                song,
                window,
                'seconds': 90,
                'stopped': false,
                stop() {
                    this.stopped = true;
                }
            };
            picosong.audios.push(audio);
            return audio;
        },
        'playback': (audio, options) => {
            const playback = {
                audio,
                options,
                'time': 0,
                'stopped': false,
                stop() {
                    this.stopped = true;
                }
            };
            picosong.playbacks.push(playback);
            return playback;
        }
    };
    return picosong;
}
