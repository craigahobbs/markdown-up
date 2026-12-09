// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

// The MarkdownUp song playback - a song played with picosong's synthesizer and Web Audio. A song is a picosong song
// model or its Song Markdown text. The song is rendered as it plays, so it starts with its first block.

import {createAudioContext} from './voice.js';


// The song playback sample rate (Hz) - picosong's own. The audio context runs at it, so the song's blocks join exactly.
const songSampleRate = 44100;


// Load picosong on first use
async function loadPicosong() {
    const picosong = await import('picosong/lib/index.js');
    return {
        'load': (song) => picosong.load(song),
        'parse': (text) => picosong.parseSongMarkdown(picosong.findSongMarkdown(text) ?? text),
        'validate': (song) => picosong.validateSong(song),
        'audio': (song, window) => picosong.renderAudio(song, {window}),
        'playback': (audio, options) => new picosong.SongPlayback(audio, options)
    };
}


// Get a song's song model - the song is a song model or Song Markdown text. Throws an error, a line for each of the
// song's errors, if the song isn't valid.
function songModel(picosong, song) {
    let model = song;
    let errors;
    if (typeof song === 'string') {
        const result = picosong.parse(song);
        model = result.song;
        errors = (model === null && result.errors.length === 0 ? ['The Song Markdown text is an album, not a song'] : result.errors);
    } else {
        errors = picosong.validate(song);
    }
    if (errors.length !== 0) {
        throw new Error(errors.join('\n'));
    }
    return model;
}


/**
 * The MarkdownUp song playback - at most one playback at a time
 *
 * @property {Object} window - The web browser window object
 *
 * @ignore
 */
export class MarkdownUpSong {
    /**
     * @param {Object} window - The web browser window object
     */
    constructor(window) {
        this.window = window;

        // picosong, loaded on first use - {load, parse, validate, audio, playback}
        this.loadFn = loadPicosong;
        this.loading = null;

        // The audio context, created on first playback
        this.audioContext = null;

        // The playback, if any - {key, onEnded, playing, audio (the song's audio as it's rendered - null until
        // picosong loads), songPlayback (the audio's playback - null until picosong loads)}
        this.playback = null;
    }


    // Load picosong, once - a failed load is retried on the next call
    load() {
        if (this.loading === null) {
            this.loading = this.loadFn();
            this.loading.catch(() => {
                this.loading = null;
            });
        }
        return this.loading;
    }


    // Prepare to play a song - load picosong and the song's instruments (all of the instruments, if the song is null) -
    // so that the song starts at once
    prepare(song) {
        this.load().then((picosong) => picosong.load(song !== null ? songModel(picosong, song) : null)).catch(() => null);
    }


    // Get the playback state - {key, playing, time, seconds} - or null if there's no playback
    state() {
        const {playback} = this;
        if (playback === null) {
            return null;
        }
        const {key, playing, audio, songPlayback} = playback;
        return {
            key,
            playing,
            'time': songPlayback !== null ? songPlayback.time : 0,
            'seconds': audio !== null ? audio.seconds : null
        };
    }


    // Start playing a song, closing any playback. A browser may not let audio start until the user interacts with the
    // page - a song that's played before then starts when they do. When the playback ends by itself, "onEnded" is
    // called - with null if the song played to its end, or with the error message if the song can't be played. It
    // isn't called for a playback that's closed.
    play(song, key, onEnded) {
        this.close();
        if (this.audioContext === null) {
            const audioContext = createAudioContext(this.window, songSampleRate);
            this.audioContext = audioContext;
            const resume = () => {
                if (this.playback !== null && this.playback.playing && audioContext.state !== 'running') {
                    audioContext.resume();
                }
            };
            for (const eventType of ['pointerdown', 'pointerup', 'keydown']) {
                this.window.addEventListener(eventType, resume);
            }
        }
        this.audioContext.resume();
        const playback = {key, onEnded, 'playing': true, 'audio': null, 'songPlayback': null};
        this.playback = playback;

        // Render and play the song, once picosong is loaded - unless the playback was closed as it loaded
        this.load().then((picosong) => {
            if (this.playback === playback) {
                playback.audio = picosong.audio(songModel(picosong, song), this.window);
                playback.songPlayback = picosong.playback(playback.audio, {
                    'context': this.audioContext,
                    'onEnded': (error) => this.end(playback, error)
                });
            }
        }).catch((error) => this.end(playback, error));
    }


    // End a playback - the song played to its end (the error is null), or it can't be played
    end(playback, error) {
        if (this.playback === playback) {
            this.close();
            playback.onEnded(error !== null ? error.message : null);
        }
    }


    // Close the playback, if any
    close() {
        const {playback} = this;
        if (playback !== null) {
            this.playback = null;
            if (playback.songPlayback !== null) {
                playback.songPlayback.stop();
            }
            if (playback.audio !== null) {
                playback.audio.stop();
            }
            this.audioContext.suspend();
        }
    }


    // Pause the playback
    pause() {
        const {playback} = this;
        if (playback !== null && playback.playing) {
            playback.playing = false;
            this.audioContext.suspend();
        }
    }


    // Resume the playback
    resume() {
        const {playback} = this;
        if (playback !== null && !playback.playing) {
            playback.playing = true;
            this.audioContext.resume();
        }
    }
}
