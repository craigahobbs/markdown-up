// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE

/** @module lib/app */

import {MarkdownScriptRuntime, markdownScriptCodeBlock} from './script.js';
import {MarkdownUpVoice, voiceElementsParagraphs, voiceElementsSections, voiceTextRange} from './voice.js';
import {barescriptParseExpression, evaluateExpression} from '../bare-script/lib/runtime.js';
import {elementModelWrapCallbacks, markdownScriptFunctions} from './scriptLibrary.js';
import {fileTextDelete, fileTextGet, fileTextSet} from './fileStore.js';
import {
    markdownElements, markdownElementsAsync, markdownParse, markdownTitle, schemaParse, schemaValidate, urlDecodeQueryString,
    urlEncodeQueryString
} from '../bare-script/lib/include.js';
import {offlineRegister} from './offline.js';
import {renderElements} from '../element-model/lib/elementModel.js';
import {valueJSON} from '../bare-script/lib/value.js';


// The number of pages whose voice playback places are kept, and the places' local storage key
const voicePlacesMax = 50;
const voicePlacesKey = 'MarkdownUpVoice';


// The voice trace's local storage key
const voiceTraceKey = 'MarkdownUpVoiceTrace';


// The number of page directories whose states are kept, and the states' local storage key
const dirStatesMax = 50;
const dirStatesKey = 'MarkdownUpDirs';


// The number of files kept (the files opened and the Markdown pasted), and their list's local storage key - their text is
// stored in IndexedDB (see fileStore.js)
const filesMax = 50;
const filesKey = 'MarkdownUpFiles';


// The application's hash parameter type model
const markdownUpTypes = schemaParse(`\
# The MarkdownUp hash parameters
struct MarkdownUp

    # The resource URL
    optional string url

    # The file ID - a file opened or Markdown pasted (the "files" option)
    optional string(len > 0) doc

    # Variable expressions
    optional string{} var

    # Optional command
    optional MarkdownUpView view


# The MarkdownUp local storage JSON schema
struct MarkdownUpLocal

    # If set, dark mode is enabled
    optional bool darkMode

    # The font size
    optional int(>= 2, <= 100) fontSize

    # The line height
    optional float(>= 1, <= 10) lineHeight

    # The voice playback voice
    optional string(len > 0) voice

    # The voice playback speaking rate
    optional float(>= 0.5, <= 2) voiceRate


# The MarkdownUp voice playback places local storage JSON schema - the places of the pages last read aloud, most
# recent first
typedef MarkdownUpVoicePlace[len <= ${voicePlacesMax}] MarkdownUpVoicePlaces


# A page's voice playback place - the sentence being read aloud
struct MarkdownUpVoicePlace

    # The page's key - its resource URL (absolute) or its file ID, and its variables, if any
    string page

    # The sentence's index
    int(>= 0) index

    # The sentence's letters and digits
    string words

    # The sentence's section ID, if any
    optional string sectionId


# The MarkdownUp page directory states local storage JSON schema - the states of the page directories last viewed, most
# recent first
typedef MarkdownUpDirState[len <= ${dirStatesMax}] MarkdownUpDirStates


# A page directory's state - the pages of a directory (e.g., a site's) share it
struct MarkdownUpDirState

    # The directory's URL - the HTML page's directory
    string dir

    # If set, the contents drawer is open (true) or closed (false) - otherwise, it's the "contents" option's
    optional bool contents

    # If set, the voice playback bar of the page read aloud is shown (true) or closed (false) - otherwise, it's the
    # "readAloud" option's
    optional bool readAloud


# The MarkdownUp files local storage JSON schema - the files opened and the Markdown pasted (the "files" option), most
# recent first
typedef MarkdownUpFile[len <= ${filesMax}] MarkdownUpFiles


# A file opened or Markdown pasted
struct MarkdownUpFile

    # The file ID
    string(len > 0) id

    # The file's name - Markdown pasted has none
    optional string name

    # The file's title, if any
    optional string title


# The MarkdownUp voice trace local storage JSON schema - the voice trace's events, kept while it's shown (a page that's
# reloaded has its earlier events)
typedef MarkdownUpVoiceTraceEvent[] MarkdownUpVoiceTrace


# A voice trace event
struct MarkdownUpVoiceTraceEvent

    # The event's time, in milliseconds since the epoch
    int time

    # The event
    string event


# The MarkdownUp session storage JSON schema
struct MarkdownUpSession

    # If set, the menu is expanded (default is collapsed)
    optional int(== 1) menu

    # If set, enable debug behavior
    optional int(== 1) debug


# A MarkdownUp application view
enum MarkdownUpView

    # Show the resource's Markdown text
    markdown

    # Show the files opened and the Markdown pasted (the "files" option)
    files
`);


/**
 * The MarkdownUp application options
 *
 * @typedef {Object} MarkdownUpOptions
 * @property {?Object.<string, function>} [codeBlocks = null] - The
 *     [code block](https://craigahobbs.github.io/bare-script/library/model.html#var.vName='MarkdownElementsOptions')
 *     render function map
 * @property {?boolean} [contents = false] - If true, open the contents drawer by default (in a wide window, where it's
 *     pinned beside the page). The user's opening and closing the drawer is kept for the page's directory.
 * @property {?boolean} [darkMode = false] - If true, use dark mode by default
 * @property {?boolean} [files = false] - If true, the menu can open a Markdown file (as can dropping one on the
 *     window), paste Markdown from the clipboard, and show the files opened before (to open again or delete). The files'
 *     text is stored in the browser. A file's scripts run with the page's origin access, as a resource's do.
 * @property {?number} [fontSize = 12] - The font size, in points
 * @property {?Object} [globals = null] - Global script runtime variables
 * @property {?string} [hashURL = 'sameOrigin'] - The "url" hash parameter policy. A resource's scripts run with the
 *     page's origin access (e.g., fetch, local storage), so by default only same-origin resource URLs are allowed
 *     ("sameOrigin"). Use "any" to allow any resource URL or "none" to disallow the "url" hash parameter.
 * @property {?string} [helpURL] - The help URL
 * @property {?number} [lineHeight = 1.3] - The line height, in em
 * @property {?string} [markdownText = null] - The default Markdown text
 * @property {?boolean} [menu = true] - If true, show the menu
 * @property {?string} [offline = null] - The URL of the application's service worker (see "static/sw.js"), which stores the
 *     application's files so that it runs offline. When a new version of the application is installed, the menu has
 *     "Update MarkdownUp". It's for the MarkdownUp application's own page - a service worker is its page's origin's.
 * @property {?boolean} [readAloud = false] - If true, show the voice playback bar on each page, paused - reading the page
 *     aloud from its saved place, if any (e.g., for a book that's best read aloud). The user's reading the page aloud
 *     and closing the bar is kept for the page's directory.
 * @property {?string} [url = 'README.md'] - The default resource URL
 * @property {?boolean} [voiceTrace = false] - If true, show the voice trace - the last events of the voice playback and
 *     its audio output, for diagnosing what a browser does with the playback (e.g., a phone's lock screen)
 * @property {?string} [voice = null] - The default voice playback voice - a PicoVox voice key (e.g., "robert"). The
 *     voice the user chooses (the voice playback bar's) overrides it.
 */


// The file types the file picker offers ("Open file"), and the file names opened as text whatever their type (a
// browser may not know a Markdown file's)
const fileAccept = '.md,.markdown,.txt,text/markdown,text/plain';
const rFileText = /\.(?:md|markdown|txt)$/i;


// The default application help URL
const defaultHelpURL = 'https://github.com/craigahobbs/markdown-up#readme';


// The menu's font sizes (pt) and line heights (em)
const menuFontSizes = [8, 10, 12, 14, 18, 24];
const menuLineHeights = [1.2, 1.3, 1.5, 1.7, 2];


// The ID of the element the voice playback bar is rendered in, if the page has one - otherwise, the bar is rendered in
// its own element (with the default ID) at the bottom of the window
const voiceBarId = 'markdownUpVoice';
const voiceBarDefaultId = 'markdownUpVoiceDefault';
const voiceTraceId = 'markdownUpVoiceTrace';


// The name of the highlight of the sentence being read aloud (the CSS Custom Highlight API's)
const voiceHighlightName = 'markdown-up-voice';


// The ID of the contents drawer's element
const contentsId = 'markdownUpContents';


// The contents drawer is pinned beside the page (rather than over it) in windows at least this wide, and its width
// (px) when it's pinned - see app.css
const contentsPinnedQuery = '(min-width: 640px)';
const contentsPinnedWidth = 300;


// The class of the document element when the contents drawer is open
const contentsOpenClass = 'markdown-up-contents';


// The class of the document element when the voice playback bar is in its own element (the page makes room for it)
const voiceBarClass = 'markdown-up-voice';


// The menu and voice playback bar icon paths (24 x 24)
const icons = {
    'burger': 'M3,5 L21,5 M3,12 L21,12 M3,19 L21,19',
    'close': 'M7,7 L17,17 M17,7 L7,17',
    'contents': 'M3,5 L5,5 M8,5 L21,5 M7,12 L9,12 M12,12 L21,12 M7,19 L9,19 M12,19 L21,19',
    'darkMode': 'M16,3 A10,10,0,1,1,3,18 A14,14,0,0,0,17,3 Z',
    'debug': 'M12,5 A4,7,0,1,0,12,19 A4,7,0,1,0,12,5 M9,9 L15,9 M9,9 L4,6 M9,12 L3,12 M9,15 L4,18 ' +
        'M15,9 L20,6 M15,12 L21,12 M15,15 L20,18',
    'files': 'M8,6 L8,3 L20,3 L20,17 L16,17 M4,7 L16,7 L16,21 L4,21 Z',
    'fontSize': 'M4,21 L12,3 L20,21 M7.5,14 L16.5,14',
    'help': 'M12,2 A10,10,0,1,0,12,22 A10,10,0,1,0,12,2 M9,9.5 A3,3,0,1,1,12,12.5 L12,14.5 M12,17.5 L12,18',
    'lineHeight': 'M11,5 L21,5 M11,12 L21,12 M11,19 L21,19 M5,4 L5,20 M2.5,6.5 L5,4 L7.5,6.5 M2.5,17.5 L5,20 L7.5,17.5',
    'link': 'M9,5 L19,5 L19,15 M19,5 L6,18',
    'markdown': 'M5,2 L19,2 L19,22 L5,22 Z M8,7.5 L16,7.5 M8,12 L16,12 M8,16.5 L16,16.5',
    'offlineUpdate': 'M12,3 L12,15 M7,10 L12,15 L17,10 M4,20 L20,20',
    'open': 'M3,5 L9,5 L11,8 L21,8 L21,19 L3,19 Z',
    'paste': 'M9,4 L5,4 L5,21 L19,21 L19,4 L15,4 M9,2 L15,2 L15,6 L9,6 Z',
    'pause': 'M8,6 H11 V18 H8 Z M13,6 H16 V18 H13 Z',
    'play': 'M9,6 L18,12 L9,18 Z',
    'readAloud': 'M3,9 L7,9 L12,5 L12,19 L7,15 L3,15 Z M16,9 A4,4,0,0,1,16,15 M18.5,6 A8,8,0,0,1,18.5,18',
    'rewind': 'M5,6 H8 V18 H5 Z M19,6 L10,12 L19,18 Z',
    'sentenceBack': 'M12,4.5 A8.5,8.5,0,1,1,3.65,14.6 H6.42 A5.8,5.8,0,1,0,12,7.2 V9.8 L7.2,5.6 L12,1.4 Z ' +
        'M9.75,11.9 H14.25 A0.75,0.75,0,0,1,14.25,13.4 H9.75 A0.75,0.75,0,0,1,9.75,11.9 Z ' +
        'M9.75,14.7 H12.25 A0.75,0.75,0,0,1,12.25,16.2 H9.75 A0.75,0.75,0,0,1,9.75,14.7 Z',
    'sentenceForward': 'M12,4.5 A8.5,8.5,0,1,0,20.35,14.6 H17.58 A5.8,5.8,0,1,1,12,7.2 V9.8 L16.8,5.6 L12,1.4 Z ' +
        'M9.75,11.9 H14.25 A0.75,0.75,0,0,1,14.25,13.4 H9.75 A0.75,0.75,0,0,1,9.75,11.9 Z ' +
        'M9.75,14.7 H12.25 A0.75,0.75,0,0,1,12.25,16.2 H9.75 A0.75,0.75,0,0,1,9.75,14.7 Z',
    'skipBack': 'M12,6 L3,12 L12,18 Z M21,6 L12,12 L21,18 Z',
    'skipForward': 'M3,6 L12,12 L3,18 Z M12,6 L21,12 L12,18 Z'
};


/**
 * The MarkdownUp application
 */
export class MarkdownUp {
    /**
     * Create an application instance
     *
     * @param {Object} window - The web browser window object
     * @param {Object} [options] - The [application options]{@link module:lib/app~MarkdownUpOptions}
     */
    constructor(window, options = null) {
        this.window = window;
        this.params = null;
        this.paramsLocal = null;
        this.paramsSession = null;
        this.codeBlocks = (options !== null ? options.codeBlocks : null) ?? null;
        this.contentsDefault = (options !== null ? options.contents : null) ?? false;
        this.darkMode = (options !== null ? options.darkMode : null) ??
            (this.window.matchMedia && this.window.matchMedia('(prefers-color-scheme: dark)').matches);
        this.filesEnabled = (options !== null ? options.files : null) ?? false;
        this.fontSize = (options !== null ? options.fontSize : null) ?? 12;
        this.globals = (options !== null ? options.globals : null) ?? null;
        this.hashURL = (options !== null ? options.hashURL : null) ?? 'sameOrigin';
        this.helpURL = (options !== null ? options.helpURL : null) ?? defaultHelpURL;
        this.lineHeight = (options !== null ? options.lineHeight : null) ?? 1.3;
        this.markdownText = (options !== null ? options.markdownText : null) ?? null;
        this.menu = (options !== null ? options.menu : null) ?? true;
        this.offline = (options !== null ? options.offline : null) ?? null;
        this.readAloud = (options !== null ? options.readAloud : null) ?? false;
        this.url = (options !== null ? options.url : null) ?? 'README.md';
        this.voiceDefault = (options !== null ? options.voice : null) ?? null;
        this.voiceTraceEnabled = (options !== null ? options.voiceTrace : null) ?? false;
        this.runtimeDocumentKeyDown = null;
        this.runtimeWindowResize = null;
        this.runtimeTimeoutId = null;
        this.runtimeCount = 0;

        // The page's content element model, as last rendered (for reading the page aloud)
        this.pageElements = null;

        // The voice playback. It's either the page read aloud (the menu's "Read aloud") or a script's (voiceSpeak) -
        // voiceScript is the script's Markdown text and final arguments. The sentence of the page being read aloud is
        // highlighted - voiceRange is its DOM range, if any.
        this.voice = new MarkdownUpVoice(window, (sentencePlayed) => {
            this.renderVoice();
            this.renderContentsResize();
            this.updateMediaSession();
            this.voiceHighlight(sentencePlayed);
            this.voicePlaceSave();
        }, () => this.renderVoiceTrace());
        this.voiceReadAloud = false;
        this.voiceScript = null;
        this.voiceRange = null;

        // The page key of the page read aloud - its place (the sentence being read) is saved in local storage, so that
        // reading it aloud again resumes there
        this.voicePage = null;

        // The operating system's media controls (the browser's Media Session), if any - they're the voice playback's,
        // and they do what the voice playback bar's buttons do - and the key of the title as last set (it's set again
        // only if it changed)
        const {mediaSession = null} = window.navigator;
        this.mediaSession = mediaSession;
        this.mediaKey = null;
        if (mediaSession !== null) {
            const {voice} = this;
            const handlers = {
                'play': () => this.voicePlay(),
                'pause': () => voice.pause(),
                'stop': () => this.voiceClose(),
                'previoustrack': () => this.voiceMoved(voice.skipBack()),
                'nexttrack': () => this.voiceMoved(voice.skipForward()),
                'seekbackward': () => {
                    voice.sentenceBack();
                    this.voiceSentenceMoved();
                },
                'seekforward': () => {
                    voice.sentenceForward();
                    this.voiceSentenceMoved();
                },
                'seekto': (details) => this.voiceMoved(voice.seek(details.seekTime))
            };
            for (const [action, handler] of Object.entries(handlers)) {
                try {
                    mediaSession.setActionHandler(action, (details) => {
                        voice.trace(`media control ${action}`);
                        handler(details);
                    });
                } catch {
                    // The browser doesn't have the action
                }
            }
        }

        // The voice playback bar's own element, if any (the page has no voice playback bar element), and the key of
        // the bar as last rendered (it's rendered again only if it changed)
        this.voiceBar = null;
        this.voiceBarKey = null;

        // The voice trace's element, if it's shown (the "voiceTrace" option). The trace has the page's visibility too - an
        // iPhone's screen locking, say.
        this.voiceTrace = null;
        window.document.addEventListener('visibilitychange', () => this.voice.trace(`page ${window.document.visibilityState}`));
        for (const type of ['pagehide', 'pageshow']) {
            window.addEventListener(type, () => this.voice.trace(`page ${type}`));
        }

        // The contents drawer's element, if it's open, the key of the drawer as last rendered (it's rendered again
        // only if it changed), and the section ID it last showed being read aloud
        this.contents = null;
        this.contentsKey = null;
        this.contentsReadingId = null;

        // The number of page renders in progress, whether the page, as it rendered, used the window's width, and
        // whether the page is being resized (the pinned contents drawer opened or closed)
        this.rendering = 0;
        this.windowWidthUsed = false;
        this.pageResizing = false;

        // The shared Web Audio state (for windowPlaySound), created on first use. The noise buffer is
        // a one-second white-noise buffer reused for drum and explosion sounds.
        this.audioContext = null;
        this.audioNoiseBuffer = null;

        // Track the live keyboard state (for windowKeyState polling). Keys are physical key codes
        // (e.g. "ArrowUp"); "ctrl"/"shift"/"alt"/"meta" hold the latest modifier state.
        this.keyState = {};
        this.window.addEventListener('keydown', (event) => this.updateKeyState(event, true));
        this.window.addEventListener('keyup', (event) => this.updateKeyState(event, false));
        this.window.addEventListener('blur', () => {
            for (const code of Object.keys(this.keyState)) {
                this.keyState[code] = false;
            }
        });

        // The escape key closes the menu - or, if it has the focus, the contents drawer
        this.window.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && this.menu && this.paramsSession !== null && 'menu' in this.paramsSession) {
                this.menuSessionToggle('menu');
            } else if (event.key === 'Escape' && this.contents !== null && this.contents.contains(this.window.document.activeElement)) {
                this.contentsClose();
            }
        });

        // Scrolling the page updates the contents drawer's current section
        this.window.addEventListener('scroll', () => this.contentsCurrent());

        // The function that updates to the new version of the application that's installed, if any (the "offline" option)
        this.offlineUpdate = null;
        this.navigationType = null;

        // The file last added or shown - {id, text} - so the file's renders don't read its stored text again (and a file
        // whose text couldn't be stored is shown) - and the file picker's file input. A file dropped on the window is
        // opened.
        this.fileCache = null;
        this.fileInput = null;
        if (this.filesEnabled) {
            window.addEventListener('dragover', (event) => {
                if (event.dataTransfer.types.includes('Files')) {
                    event.preventDefault();
                }
            });
            window.addEventListener('drop', (event) => {
                const [file = null] = event.dataTransfer.files;
                if (file !== null) {
                    event.preventDefault();
                    this.fileRead(file);
                }
            });
        }
    }


    // Record a keyboard key's down/up state along with the current modifier flags
    updateKeyState(event, down) {
        this.keyState[event.code] = down;
        this.keyState.ctrl = event.ctrlKey;
        this.keyState.shift = event.shiftKey;
        this.keyState.alt = event.altKey;
        this.keyState.meta = event.metaKey;
    }


    // Get the shared Web Audio context, creating it on first use
    getAudioContext() {
        if (this.audioContext === null) {
            this.audioContext = new this.window.AudioContext();
        }
        return this.audioContext;
    }


    // Get the shared one-second white-noise buffer (for windowPlaySound drums), creating it on first use
    getAudioNoiseBuffer() {
        const audioContext = this.getAudioContext();
        if (this.audioNoiseBuffer === null) {
            const {sampleRate} = audioContext;
            this.audioNoiseBuffer = audioContext.createBuffer(1, sampleRate, sampleRate);
            const data = this.audioNoiseBuffer.getChannelData(0);
            for (let ix = 0; ix < data.length; ix++) {
                data[ix] = Math.random() * 2 - 1;
            }
        }
        return this.audioNoiseBuffer;
    }


    /**
     * Run the application
     */
    async run() {
        await this.render();
        this.window.addEventListener('hashchange', () => this.render(), false);

        // The type of the last navigation - a link's, or the back and forward buttons' (the browser restores their scroll
        // position) - where the browser has the Navigation API
        this.window.navigation?.addEventListener('navigate', (event) => {
            this.navigationType = event.navigationType;
        });

        // The application's files are stored, so that it runs offline (the "offline" option)
        if (this.offline !== null) {
            await offlineRegister(this.window, this.offline, (update) => this.offlineUpdated(update));
        }
    }


    // A new version of the application is installed - the menu has its update, and the menu button is marked. The page
    // isn't rendered again (an application would lose its state) - the menu is, when it's opened.
    offlineUpdated(update) {
        this.offlineUpdate = update;
        const menuButton = this.window.document.querySelector('.menu-button');
        if (menuButton !== null) {
            menuButton.classList.add('menu-update');
        }
    }


    async render(forceRender = false) {
        // Parse the hash parameters and render the application element model
        let result;
        let isError = false;
        const resourcePrev = paramsResource(this.params);
        const pagePrev = paramsPage(this.params);
        const isLinkNavigation = !forceRender && this.navigationType !== null && this.navigationType !== 'traverse';
        this.navigationType = null;
        try {
            // Validate hash parameters
            const paramsPrev = this.params;
            this.updateParams();

            // Skip the render if the page params haven't changed - a link to the page with no header ID scrolls to its
            // top
            if (!forceRender && paramsPrev !== null && valueJSON(paramsPrev) === valueJSON(this.params)) {
                if (isLinkNavigation && getHeaderId(this.window.location.hash) === null) {
                    this.window.scrollTo(0, 0);
                }
                return;
            }
        } catch ({message}) {
            result = errorResult(message);
            isError = true;
        }

        // A new page ends the reading of the page aloud, a new document ends a script's voice playback, and rendering
        // the page anew ends its voice lines
        if (!forceRender && (this.voiceReadAloud || paramsResource(this.params) !== resourcePrev)) {
            this.voice.close();
        }
        this.voice.sayStop();

        // Set the colors
        const isDarkMode = this.paramsLocal.darkMode ?? this.darkMode;
        this.window.document.documentElement.style.colorScheme = isDarkMode ? 'dark' : 'light';

        // Set the font size
        const fontSize = this.paramsLocal.fontSize ?? this.fontSize;
        this.window.document.documentElement.style.setProperty('--barescript-font-size', `${fontSize}pt`);

        // Set the line height
        const lineHeight = this.paramsLocal.lineHeight ?? this.lineHeight;
        this.window.document.documentElement.style.setProperty('--barescript-line-height', `${lineHeight}em`);

        // Call the application main and validate the result
        this.runtimeCount += 1;
        this.clearRuntimeCallbacks();
        this.pageElements = null;
        this.windowWidthUsed = false;
        this.rendering += 1;
        try {
            if (!isError) {
                result = await this.main();
            }
        } finally {
            this.rendering -= 1;
        }

        // Set the window title
        const title = result.title ?? null;
        if (title !== null) {
            this.window.document.title = title;
        }

        // Timeout?
        if ('timeout' in result) {
            this.runtimeTimeoutId = this.window.setTimeout(...result.timeout);
        }

        // Window resize event handler?
        if ('resize' in result) {
            this.runtimeWindowResize = result.resize;
            this.window.addEventListener('resize', result.resize);
        }

        // Set the document keydown handler? (clearRuntimeCallbacks removes it)
        if ('keyDown' in result) {
            this.runtimeDocumentKeyDown = async (event) => {
                // Is the active element something that wants this event?
                const {activeElement} = this.window.document;
                if (activeElement instanceof this.window.HTMLElement &&
                    (activeElement.tagName === 'INPUT' ||
                     activeElement.tagName === 'TEXTAREA' ||
                     activeElement.tagName === 'SELECT' ||
                     activeElement.isContentEditable ||
                     activeElement.getAttribute('role') === 'textbox' ||
                     activeElement.getAttribute('role') === 'combobox' ||
                     activeElement.getAttribute('role') === 'searchbox'
                    )
                   ) {
                    return;
                }

                // Call the document keydown handler
                await result.keyDown(event);
            };
            this.window.document.addEventListener('keydown', this.runtimeDocumentKeyDown);
        }

        // Render the element model - with the page read aloud, paused, if the page directory's voice playback bar is
        // shown (at its start, its sentence isn't highlighted)
        this.renderPage(result.elements);
        let isVoicePlace = false;
        if (!forceRender && this.voice.state() === null && (this.dirState().readAloud ?? this.readAloud)) {
            isVoicePlace = this.voiceReadAloudStart(null, true) && !this.voice.atStart();
        }
        this.renderVoice();
        this.renderVoiceTrace();
        this.voiceHighlight();

        // Did the pinned contents drawer open or close as the page rendered (its sections aren't known until it's
        // rendered)? If so, the page was rendered for the wrong width.
        if (this.renderContents()) {
            await this.pageResize();
        }

        // Navigate?
        // Note: This is done after render since it may have no effect (in which case we need to render)
        if ('location' in result && result.location !== null) {
            this.window.location.href = result.location;

        // Is the page read aloud, paused at its saved place? If so, the page follows the highlighted sentence there, as
        // the playback's play does (rather than navigating to the URL's header ID, if any).
        } else if (isVoicePlace) {
            this.voiceFollow(true);

        // If there is a header ID, re-navigate to scroll to the header ID since it was just rendered.
        // The re-render is short-circuited by the unchanged hash param check above. A forced render (e.g., the menu's)
        // isn't a navigation, so the page stays where it's scrolled to.
        } else if (!isError && !forceRender && getHeaderId(this.window.location.hash) !== null) {
            this.window.location.href = this.window.location.hash;

        // A link to another page (another resource, or the files view), with no header ID, scrolls to its top - the back
        // and forward buttons are left to the browser, and a link that changes only the page's variables (an
        // application's) or shows its Markdown text (the menu's) leaves the page where it's scrolled ("_top" is the
        // top's header ID)
        } else if (isLinkNavigation && paramsPage(this.params) !== pagePrev) {
            this.window.scrollTo(0, 0);
        }

        // Focus?
        if ('focus' in result) {
            this.setDocumentFocus(result.focus);
        }
    }


    updateParams(paramString = null, localJSONString = null, sessionJSONString = null) {
        // Clear, then validate the hash parameters (may throw)
        this.params = null;
        this.paramsLocal = {};
        this.paramsSession = {};

        // Decode and validate the hash parameters
        this.params = schemaValidate(
            markdownUpTypes,
            'MarkdownUp',
            urlDecodeQueryString(paramString ?? this.window.location.hash.slice(1))
        );

        // Decode and validate the local storage paramters
        const localJSON = localJSONString ?? this.window.localStorage.getItem('MarkdownUp');
        if (localJSON !== null) {
            try {
                this.paramsLocal = schemaValidate(markdownUpTypes, 'MarkdownUpLocal', JSON.parse(localJSON));
            } catch {
                // Do nothing
            }
        }

        // Decode and validate the session storage parameters
        const sessionJSON = sessionJSONString ?? this.window.sessionStorage.getItem('MarkdownUp');
        if (sessionJSON !== null) {
            try {
                this.paramsSession = schemaValidate(markdownUpTypes, 'MarkdownUpSession', JSON.parse(sessionJSON));
            } catch {
                // Do nothing
            }
        }
    }


    clearRuntimeCallbacks(clearResize = true) {
        // Clear the runtime timeout ID, if one is set
        if (this.runtimeTimeoutId !== null) {
            this.window.clearTimeout(this.runtimeTimeoutId);
            this.runtimeTimeoutId = null;
        }

        // Clear the window resize event handler
        if (clearResize && this.runtimeWindowResize !== null) {
            this.window.removeEventListener('resize', this.runtimeWindowResize);
            this.runtimeWindowResize = null;
        }

        // Clear the document keydown event handler
        if (clearResize && this.runtimeDocumentKeyDown !== null) {
            this.window.document.removeEventListener('keydown', this.runtimeDocumentKeyDown);
            this.runtimeDocumentKeyDown = null;
        }
    }


    setDocumentFocus(focusId) {
        const element = this.window.document.getElementById(focusId);
        if (element !== null) {
            element.focus();
            if ('selectionStart' in element) {
                element.selectionStart = element.value.length;
                element.selectionEnd = element.value.length;
            }
        }
    }


    async main() {
        // Files are shown with the "files" option
        const isDoc = 'doc' in this.params;
        if (!this.filesEnabled && (isDoc || this.params.view === 'files')) {
            return errorResult('Files are not allowed');
        }

        // The files view?
        if (this.params.view === 'files') {
            return this.filesMain();
        }

        const url = this.getResourceURL();
        const isHashURL = 'url' in this.params && this.params.url !== '';
        const scriptOptions = this.createScriptOptions();

        // Get the Markdown text - the file's, if there's a file ID
        let markdownText = null;
        let timeBegin;
        if (isDoc) {
            markdownText = await this.fileText(this.params.doc);
            if (markdownText === null) {
                return errorResult('The file is not stored');
            }
        } else if (this.markdownText !== null && !isHashURL) {
            ({markdownText} = this);
        }
        if (markdownText !== null) {
            // Log Markdown render begin
            if (scriptOptions.debug) {
                timeBegin = performance.now();
                scriptOptions.logFn('MarkdownUp: ===== Rendering Markdown text');
            }
        } else {
            // Is the "url" hash parameter's resource URL allowed?
            if (isHashURL && !this.isHashURLAllowed(url)) {
                return hashURLError(url);
            }

            // Log Markdown render begin
            if (scriptOptions.debug) {
                scriptOptions.logFn(`MarkdownUp: ===== Rendering Markdown document "${url}"`);
            }

            // Log Markdown fetch begin
            let fetchBegin;
            if (scriptOptions.debug) {
                fetchBegin = performance.now();
                scriptOptions.logFn(`MarkdownUp: Fetching "${url}" ...`);
            }

            // Fetch the Markdown text resource URL
            const response = await this.window.fetch(url);

            // Was the "url" hash parameter's resource URL redirected to a resource URL that's not allowed?
            const responseURL = response.url ?? '';
            if (isHashURL && responseURL !== '' && !this.isHashURLAllowed(responseURL)) {
                return hashURLError(responseURL);
            }

            if (!response.ok) {
                const status = response.statusText;
                return errorResult(`Could not fetch "${url}"${status === '' ? '' : ` - ${JSON.stringify(status)}`}`);
            }
            markdownText = await response.text();

            // Log Markdown fetch end with timing
            if (scriptOptions.debug) {
                const fetchEnd = performance.now();
                timeBegin = performance.now();
                scriptOptions.logFn(`MarkdownUp: Fetch completed in ${(fetchEnd - fetchBegin).toFixed(1)} milliseconds`);
            }
        }

        // Parse the Markdown and get the title
        const markdownModel = markdownParse(markdownText);
        const title = markdownTitle(markdownModel);

        // Display the Markdown?
        if (this.params.view === 'markdown') {
            this.pageElements = markdownElements(markdownModel);
            return {
                'title': title,
                'elements': [
                    this.burgerElements(),
                    {'html': 'div', 'attr': {'class': 'markdown'}, 'elem': {'text': markdownText}}
                ]
            };
        }

        // Copy the markdown options and override the markdown-script code block renderer
        const scriptMarkdownOptions = {...scriptOptions.markdownOptions};
        scriptMarkdownOptions.codeBlocks = {...scriptMarkdownOptions.codeBlocks};
        scriptMarkdownOptions.codeBlocks['markdown-script'] = ([codeBlock]) => markdownScriptCodeBlock(codeBlock, scriptOptions);

        // Render the Markdown
        const contentElements = await markdownElementsAsync(markdownModel, scriptMarkdownOptions);
        elementModelWrapCallbacks(contentElements, scriptOptions);
        this.pageElements = contentElements;
        const result = {
            'title': title,
            'elements': [
                // Menu "burger"
                this.burgerElements(),

                // Render the markdown
                contentElements
            ]
        };

        // Set any runtime side-effects
        if (scriptOptions.runtime.documentFocus !== null) {
            result.focus = scriptOptions.runtime.documentFocus;
        }
        if (scriptOptions.runtime.documentKeyDown !== null) {
            result.keyDown = scriptOptions.runtime.documentKeyDown;
        }
        if (scriptOptions.runtime.documentTitle !== null) {
            result.title = scriptOptions.runtime.documentTitle;
        }
        if (scriptOptions.runtime.windowLocation !== null) {
            result.location = scriptOptions.runtime.windowLocation;
        }
        if (scriptOptions.runtime.windowResize !== null) {
            result.resize = scriptOptions.runtime.windowResize;
        }
        if (scriptOptions.runtime.windowTimeout !== null) {
            result.timeout = scriptOptions.runtime.windowTimeout;
        }

        // Reset the runtime. The page's header IDs are unique - an application's update replaces the page, so its
        // header IDs start again (see runtimeUpdateFn).
        scriptOptions.runtime.reset();
        scriptOptions.markdownOptions.usedHeaderIds = {};

        // Log Markdown render end
        if (scriptOptions.debug) {
            const timeEnd = performance.now();
            scriptOptions.logFn(`MarkdownUp: Markdown rendered in ${(timeEnd - timeBegin).toFixed(1)} milliseconds`);
        }

        return result;
    }


    getResourceURL() {
        if ('url' in this.params && this.params.url !== '') {
            return this.params.url;
        }
        return this.url;
    }


    // Is the "url" hash parameter's resource URL allowed? The resource's scripts run with the page's origin access.
    isHashURLAllowed(url) {
        if (this.hashURL === 'any') {
            return true;
        } else if (this.hashURL !== 'sameOrigin') {
            return false;
        }

        // Same-origin? Resolve the URL as fetch does - this also excludes "data:" and "blob:" URLs.
        try {
            const {protocol, host} = new URL(url, this.window.document.baseURI);
            return protocol === this.window.location.protocol && host === this.window.location.host;
        } catch {
            return false;
        }
    }


    createScriptOptions() {
        // Create the markdown options object
        const markdownOptions = {
            'codeBlocks': this.codeBlocks ?? {},
            'copyLinks': true,
            'urlFn': ([url]) => this.modifyURL(url),
            'headerIds': true,
            'usedHeaderIds': {}
        };

        // Create the script options object
        const logFn = (text) => {
            this.window.console.log(text);
        };
        const scriptOptions = {
            'audioContextFn': () => this.getAudioContext(),
            'audioNoiseBufferFn': () => this.getAudioNoiseBuffer(),
            'debug': 'debug' in this.paramsSession,
            // simple-lint-disable-next-line require-await
            'fetchFn': async (fetchURL, options) => this.window.fetch(fetchURL, options),
            'fontSize': this.paramsLocal.fontSize ?? this.fontSize,
            'keyStateFn': () => this.keyState,
            logFn,
            markdownOptions,
            'params': this.params,
            'urlFn': (url) => this.modifyURL(url),
            'windowWidthFn': () => {
                this.windowWidthUsed = true;
                return this.window.innerWidth - (this.contentsPinned() ? contentsPinnedWidth : 0);
            },
            'voice': {
                'close': () => this.voiceScriptClose(),
                'load': () => this.voice.prepare(),
                'ready': () => this.voice.ready(),
                'say': (text, voice, style, rate) => this.voice.say(text, voice, style, rate),
                'setText': (text, final) => this.voiceScriptSetText(text, final),
                'speak': (text, final, key) => this.voiceScriptSpeak(text, final, key),
                'state': () => this.voiceScriptState()
            },
            'window': this.window
        };

        // Add hash parameter variables, if any
        if ('var' in this.params) {
            scriptOptions.variables = {};
            for (const varName of Object.keys(this.params.var)) {
                const varExprStr = this.params.var[varName];
                try {
                    scriptOptions.variables[varName] = evaluateExpression(barescriptParseExpression(varExprStr), scriptOptions.variables);
                } catch ({message}) {
                    if (scriptOptions.debug) {
                        logFn(`MarkdownUp: Error evaluating variable "${varName}" expression "${varExprStr}": ${message}`);
                    }
                }
            }
        }

        // Create the markdown-script runtime
        const runtime = new MarkdownScriptRuntime(scriptOptions);
        const {runtimeCount} = this;
        scriptOptions.globals = {...markdownScriptFunctions};
        if (this.globals !== null) {
            Object.assign(scriptOptions.globals, this.globals);
        }
        scriptOptions.runtime = runtime;
        let headerIdsReset = null;
        scriptOptions.runtimeUpdateFn = () => {
            // Did a render occur in the middle of this runtime update? If so, just reset the runtime.
            if (this.runtimeCount !== runtimeCount) {
                runtime.reset();
                return;
            }

            // Did script set the document title?
            if (runtime.documentTitle !== null) {
                this.window.document.title = runtime.documentTitle;
            }

            // Did the script set a timeout?
            this.clearRuntimeCallbacks(false);
            if (runtime.windowTimeout !== null) {
                this.runtimeTimeoutId = this.window.setTimeout(...runtime.windowTimeout);
            }

            // The page's header IDs are unique. An update replaces the page, or the part of it after the document reset
            // element, so its headers' IDs are unique among those of the part of the page that remains - a header
            // that's rendered again has the same ID. The used header IDs are set for an update like the last one; if
            // it's not, they're set here, for its Markdown that's not yet rendered.
            const {documentReset} = runtime;
            if (documentReset !== headerIdsReset) {
                markdownOptions.usedHeaderIds = this.usedHeaderIds(documentReset, runtime.elements);
            }

            // Reset the runtime and render
            const elements = runtime.resetElements();
            if (elements !== null) {
                const {body} = this.window.document;
                if (runtime.documentReset === null) {
                    this.pageElements = elements;
                    this.renderPage([this.burgerElements(), elements]);
                } else {
                    while (body.lastChild !== null && !this.isAppElement(body.lastChild) && body.lastChild.id !== runtime.documentReset) {
                        body.lastChild.remove();
                    }
                    renderElements(body, [elements], false);
                    this.pageElements = [pageElementsReset(this.pageElements, runtime.documentReset), elements];
                }
                this.renderVoice();
                this.renderContentsResize();
                this.voiceHighlight();

                // Set the used header IDs for the next update
                headerIdsReset = documentReset;
                markdownOptions.usedHeaderIds = this.usedHeaderIds(documentReset, null);
            }

            // Navigate?
            // Note: This is done after render since it may have no effect (in which case we want to render).
            if (runtime.windowLocation !== null) {
                this.window.location.href = runtime.windowLocation;
            }

            // Focus?
            if (runtime.documentFocus !== null) {
                this.setDocumentFocus(runtime.documentFocus);
            }

            // Reset the runtime
            runtime.reset();
        };

        return scriptOptions;
    }


    // Get the used header IDs of an update of the page - those of the part of the page that remains (the part through
    // the document reset element, if any) and of the update's elements so far, if any
    usedHeaderIds(resetId, elements) {
        const paramString = urlEncodeQueryString(this.params);
        const usedHeaderIds = {};
        headerIdsUsed(
            usedHeaderIds,
            [resetId !== null ? pageElementsReset(this.pageElements, resetId) : null, elements],
            paramString !== '' ? `${paramString}&` : ''
        );
        return usedHeaderIds;
    }


    modifyURL(url) {
        const resourceURL = this.getResourceURL();

        // Hash URL?
        if (url.startsWith('#')) {
            // Fixup the "url" param if its relative
            const hashParams = urlDecodeQueryString(url.slice(1)) ?? {};
            if ('url' in hashParams && hashParams.url !== '' && isRelativeURL(hashParams.url)) {
                hashParams.url = `${getBaseURL(resourceURL)}${hashParams.url}`;
            }

            // Encode hash parameters with a header ID - a link to a resource URL isn't to the file shown, if any
            const params = {...this.params, ...hashParams};
            if ('url' in hashParams) {
                delete params.doc;
            }
            const paramString = urlEncodeQueryString(params);
            const headerId = getHeaderId(url);
            return `#${paramString}${headerId !== null && paramString !== '' ? '&' : ''}${headerId !== null ? headerId : ''}`;
        }

        // Relative URL?
        if (isRelativeURL(url)) {
            return `${getBaseURL(resourceURL)}${url}`;
        }

        return url;
    }


    burgerElements() {
        const paramString = urlEncodeQueryString(this.params);
        const topHeaderId = `${paramString}${paramString !== '' ? '&' : ''}_top`;
        const isMenu = 'menu' in this.paramsSession;
        const isFilesView = this.params.view === 'files';
        const isUpdate = this.offlineUpdate !== null;
        return [
            !this.menu ? null : [
                // Menu "burger" button
                {
                    'html': 'div',
                    'attr': {'class': 'menu-burger'},
                    'elem': {
                        'html': 'button',
                        'attr': {
                            'type': 'button',
                            'class': `menu-button${isUpdate ? ' menu-update' : ''}`,
                            'aria-label': 'Menu',
                            'aria-expanded': `${isMenu}`
                        },
                        'elem': iconElements(icons.burger, 22),
                        'callback': clickCallback(() => this.menuSessionToggle('menu'))
                    }
                },

                // Popup menu - a click outside of it (on its backdrop) closes it
                !isMenu ? null : [
                    {
                        'html': 'div',
                        'attr': {'class': 'menu-backdrop'},
                        'callback': clickCallback(() => this.menuSessionToggle('menu'))
                    },
                    {
                        'html': 'div',
                        'attr': {'class': 'menu', 'role': 'menu'},
                        'elem': [
                            // A new version of the application is installed - the page reloads to it
                            !isUpdate ? null : [
                                menuItemElements('Update MarkdownUp', icons.offlineUpdate, null, () => this.offlineUpdate()),
                                menuSeparatorElements()
                            ],

                            // The page's items - the files view has nothing to read aloud
                            isFilesView ? null : [
                                menuItemElements('Read aloud', icons.readAloud, null, () => this.menuReadAloud()),
                                this.contentsSections().length === 0 ? null : menuItemElements(
                                    'Contents', icons.contents, this.contentsOpen(), () => this.menuContentsToggle()
                                ),
                                menuSeparatorElements()
                            ],
                            !this.filesEnabled ? null : [
                                menuItemElements('Open file…', icons.open, null, () => this.menuFileOpen()),
                                !this.filePasteAllowed() ? null : menuItemElements('Paste', icons.paste, null, () => this.menuFilePaste()),
                                menuItemElements('Files', icons.files, isFilesView, () => this.menuViewToggle('files')),
                                !('doc' in this.params) || isFilesView ? null : menuItemElements(
                                    'Close file', icons.close, null, () => this.menuFileClose()
                                ),
                                menuSeparatorElements()
                            ],
                            menuItemElements(
                                'Dark mode', icons.darkMode, !!(this.paramsLocal.darkMode ?? this.darkMode), () => this.menuDarkModeToggle()
                            ),
                            this.menuStepperElements('Font size', icons.fontSize, 'fontSize', this.fontSize, menuFontSizes, 'pt'),
                            this.menuStepperElements('Line height', icons.lineHeight, 'lineHeight', this.lineHeight, menuLineHeights, ''),
                            menuSeparatorElements(),
                            menuItemElements(
                                'Markdown source', icons.markdown, this.params.view === 'markdown', () => this.menuViewToggle('markdown')
                            ),
                            menuItemElements('Debug', icons.debug, 'debug' in this.paramsSession, () => this.menuSessionToggle('debug')),
                            {
                                'html': 'a',
                                'attr': {'class': 'menu-item', 'role': 'menuitem', 'href': this.helpURL},
                                'elem': [
                                    iconElements(icons.help),
                                    {'html': 'span', 'attr': {'class': 'menu-label'}, 'elem': {'text': 'Help'}},
                                    iconElements(icons.link, 14)
                                ]
                            }
                        ]
                    }
                ]
            ],

            // The top header ID
            {'html': 'div', 'attr': {'id': topHeaderId, 'style': 'display=none; position: absolute; top: 0;'}}
        ];
    }


    // Create a menu stepper's element model - a local storage value with buttons to step it down and up through its values
    menuStepperElements(label, icon, valueName, valueDefault, values, unit) {
        const value = this.paramsLocal[valueName] ?? valueDefault;
        const stepElements = (stepLabel, stepText, valueNew) => ({
            'html': 'button',
            'attr': {
                'type': 'button',
                'class': 'menu-step',
                'aria-label': `${label} ${stepLabel}`,
                'disabled': valueNew === null ? 'disabled' : null
            },
            'elem': {'text': stepText},
            'callback': valueNew === null ? null : clickCallback(() => {
                if (valueNew === valueDefault) {
                    delete this.paramsLocal[valueName];
                } else {
                    this.paramsLocal[valueName] = valueNew;
                }
                this.window.localStorage.setItem('MarkdownUp', JSON.stringify(this.paramsLocal));
                this.render(true);
            })
        });
        return {
            'html': 'div',
            'attr': {'class': 'menu-item menu-stepper'},
            'elem': [
                iconElements(icon),
                {'html': 'span', 'attr': {'class': 'menu-label'}, 'elem': {'text': label}},
                stepElements('down', '−', values.findLast((valueOther) => valueOther < value) ?? null),
                {'html': 'span', 'attr': {'class': 'menu-value'}, 'elem': {'text': `${value}${unit}`}},
                stepElements('up', '+', values.find((valueOther) => valueOther > value) ?? null)
            ]
        };
    }


    // Toggle a session storage value (e.g., the menu) and render
    menuSessionToggle(valueName) {
        if (valueName in this.paramsSession) {
            delete this.paramsSession[valueName];
        } else {
            this.paramsSession[valueName] = 1;
        }
        this.window.sessionStorage.setItem('MarkdownUp', JSON.stringify(this.paramsSession));
        this.render(true);
    }


    // Toggle a view (e.g., the Markdown text view)
    menuViewToggle(viewValue) {
        const params = {...this.params};
        if (params.view === viewValue) {
            delete params.view;
        } else {
            params.view = viewValue;
        }
        this.window.location.href = `#${urlEncodeQueryString(params)}`;
    }


    // Open a file (the browser's file picker) and close the menu
    menuFileOpen() {
        this.filePick();
        this.menuSessionToggle('menu');
    }


    // Paste Markdown (the clipboard's) and close the menu
    menuFilePaste() {
        this.filePaste();
        this.menuSessionToggle('menu');
    }


    // Close the file shown and the menu - the page is the application's page again (the file is still in the files
    // view)
    menuFileClose() {
        this.menuSessionToggle('menu');
        this.navigate({});
    }


    // Toggle dark mode and render
    menuDarkModeToggle() {
        const isDarkMode = this.paramsLocal.darkMode ?? this.darkMode;
        if (isDarkMode !== this.darkMode) {
            delete this.paramsLocal.darkMode;
        } else {
            this.paramsLocal.darkMode = !isDarkMode;
        }
        this.window.localStorage.setItem('MarkdownUp', JSON.stringify(this.paramsLocal));
        this.render(true);
    }


    // Toggle the contents drawer and close the menu. The drawer is toggled first, as the page is - it keeps the page's
    // place, and the menu's render then leaves it there.
    menuContentsToggle() {
        this.dirStateSet('contents', !this.contentsOpen());
        this.renderContents();
        this.menuSessionToggle('menu');
    }


    // Read the page aloud and close the menu. Reading resumes at the page's saved place, if any (or else, the start),
    // and the page follows the highlighted sentence there.
    menuReadAloud() {
        if (this.voiceReadAloudStart()) {
            this.voiceFollow();
        }
        this.menuSessionToggle('menu');
    }


    // Start reading the page aloud - the page as it's rendered now, if it has anything to read (it has nothing as it
    // renders) - from a section, if sectionId isn't null, or else from the page's saved place, if any. If paused is
    // true, the playback starts paused - otherwise, the page directory's voice playback bar is shown from now on.
    // Returns true if the page is read aloud.
    voiceReadAloudStart(sectionId = null, paused = false) {
        const paragraphs = voiceElementsParagraphs(this.pageElements, true);
        if (paragraphs.length === 0) {
            return false;
        }
        this.voiceReadAloud = true;
        this.voiceScript = null;
        this.voicePage = this.voicePageKey();
        this.voiceSettings();
        const place = sectionId !== null ? {sectionId} : (this.voicePlaces().find(({page}) => page === this.voicePage) ?? null);
        this.voice.speak(paragraphs, true, null, place, paused);
        if (!paused) {
            this.dirStateSet('readAloud', true);
        }
        return true;
    }


    // Close the voice playback - if it's the page read aloud, its place is forgotten (it's read from its start next
    // time), and the page directory's voice playback bar is closed from now on
    voiceClose() {
        if (this.voiceReadAloud && this.voice.state() !== null) {
            this.voicePlacesSet(this.voicePlaces().filter(({page}) => page !== this.voicePage));
            this.dirStateSet('readAloud', false);
        }
        this.voice.close();
    }


    // Play the voice playback - the page follows the highlighted sentence, if any
    voicePlay() {
        this.voice.play();
        this.voiceFollow();
    }


    // Get the page's key - its resource URL (absolute) or its file ID, and its variables, if any
    voicePageKey() {
        const url = 'doc' in this.params ? `doc:${this.params.doc}` : new URL(this.getResourceURL(), this.window.document.baseURI).href;
        return 'var' in this.params ? `${url}#${urlEncodeQueryString({'var': this.params.var})}` : url;
    }


    // Get the voice playback places of the pages last read aloud (local storage), most recent first
    voicePlaces() {
        return this.localList(voicePlacesKey, 'MarkdownUpVoicePlaces');
    }


    // Save the place of the page read aloud, if there's a playback (local storage) - it's the most recent place. A page
    // read to its end (or moved back to its start) has no place.
    voicePlaceSave() {
        const place = this.voiceReadAloud ? this.voice.place() : null;
        if (place === null) {
            return;
        }
        const places = this.voicePlaces().filter(({page}) => page !== this.voicePage);
        if (place.index !== 0) {
            places.unshift({'page': this.voicePage, ...place});
        }
        this.voicePlacesSet(places);
    }


    // Set the places of the pages read aloud (local storage), most recent first
    voicePlacesSet(places) {
        this.localListSet(voicePlacesKey, places, voicePlacesMax);
    }


    // Get the page directory's URL - the HTML page's directory (the pages of a directory, e.g., a site's, share its
    // state)
    pageDir() {
        return new URL('.', this.window.location.href).href;
    }


    // Get the page directory's state - {contents, readAloud}, each optional (local storage)
    dirState() {
        const dir = this.pageDir();
        return this.dirStates().find((state) => state.dir === dir) ?? {};
    }


    // Set a member of the page directory's state (local storage) - it's the most recent state
    dirStateSet(name, value) {
        const dir = this.pageDir();
        const states = this.dirStates();
        const state = states.find((stateDir) => stateDir.dir === dir) ?? {dir};
        state[name] = value;
        this.localListSet(dirStatesKey, [state, ...states.filter((stateDir) => stateDir !== state)], dirStatesMax);
    }


    // Get the page directories' states (local storage), most recent first
    dirStates() {
        return this.localList(dirStatesKey, 'MarkdownUpDirStates');
    }


    // Get a list from local storage - empty if it's missing or invalid
    localList(key, typeName) {
        try {
            return schemaValidate(markdownUpTypes, typeName, JSON.parse(this.window.localStorage.getItem(key)));
        } catch {
            return [];
        }
    }


    // Set a list in local storage - its first items, up to the most kept
    localListSet(key, list, max) {
        this.window.localStorage.setItem(key, JSON.stringify(list.slice(0, max)));
    }


    // Get the files (local storage) - the files opened and the Markdown pasted, most recent first
    fileList() {
        return this.localList(filesKey, 'MarkdownUpFiles');
    }


    // Set the files (local storage), most recent first
    fileListSet(files) {
        this.localListSet(filesKey, files, filesMax);
    }


    // Get a file's text - the file last added or shown, or else the file's stored text, and the file is the most recent
    // file. Returns null if the file isn't stored.
    async fileText(id) {
        if (this.fileCache === null || this.fileCache.id !== id) {
            const text = await fileTextGet(this.window, id);
            if (text === null) {
                return null;
            }
            this.fileCache = {id, text};
            const files = this.fileList();
            this.fileListSet([...files.filter((file) => file.id === id), ...files.filter((file) => file.id !== id)]);
        }
        return this.fileCache.text;
    }


    // Add a file and show it - it's the most recent file, and its text is stored. It replaces the file with its name and
    // its title, if any (a file opened again; Markdown pasted - name is null - again) - files that share a name (each
    // folder's "README.md") have their own titles, and a file's folder isn't known. Markdown pasted with no title is
    // always new. The files past the most kept are deleted.
    async fileAdd(name, text) {
        const title = markdownTitle(markdownParse(text));
        const files = this.fileList();
        const fileOld = files.find(
            (file) => (file.name ?? null) === name && (file.title ?? null) === title && (name !== null || title !== null)
        ) ?? null;
        const file = {'id': fileOld !== null ? fileOld.id : fileId()};
        if (name !== null) {
            file.name = name;
        }
        if (title !== null) {
            file.title = title;
        }
        this.fileCache = {'id': file.id, text};
        if (await fileTextSet(this.window, file.id, text)) {
            const filesNew = [file, ...files.filter((fileOther) => fileOther !== fileOld)];
            await Promise.all(filesNew.slice(filesMax).map(({id}) => fileTextDelete(this.window, id)));
            this.fileListSet(filesNew);
        }
        this.navigate({'doc': file.id});
    }


    // Add a file opened (a File object - the file picker's, or one dropped on the window) and show it - if it's text (its
    // type is text, or its name is a Markdown or text file's). A file that isn't (an image, say) isn't opened.
    async fileRead(file) {
        if (file.type.startsWith('text/') || rFileText.test(file.name)) {
            await this.fileAdd(file.name, await file.text());
        }
    }


    // Pick a file to open - the browser's file picker. The file input isn't in the document, so it's kept while its
    // picker is open - a browser may otherwise collect it, and its change event with it.
    filePick() {
        const input = this.window.document.createElement('input');
        input.type = 'file';
        input.accept = fileAccept;
        input.addEventListener('change', () => {
            if (input.files.length !== 0) {
                this.fileRead(input.files[0]);
            }
        });
        this.fileInput = input;
        input.click();
    }


    // Test if Markdown can be pasted - the browser reads the clipboard only for a secure page (https or localhost)
    filePasteAllowed() {
        const {clipboard = null} = this.window.navigator;
        return clipboard !== null && 'readText' in clipboard;
    }


    // Add the Markdown on the clipboard, if any, and show it - the clipboard is read as the user clicks (the browser may
    // ask), and nothing is added if it can't be read
    async filePaste() {
        let text;
        try {
            text = await this.window.navigator.clipboard.readText();
        } catch {
            return;
        }
        if (text.trim() !== '') {
            await this.fileAdd(null, text);
        }
    }


    // Delete a file - if it's the files view's file, the files view has no file
    async fileDelete(id) {
        this.fileListSet(this.fileList().filter((file) => file.id !== id));
        await fileTextDelete(this.window, id);
        this.fileCache = null;
        const params = {...this.params};
        if (params.doc === id) {
            delete params.doc;
        }
        this.navigate(params);
    }


    // Navigate to hash parameters - or render, if they're the location's hash parameters already
    navigate(params) {
        if (valueJSON(params) === valueJSON(this.params)) {
            this.render(true);
        } else {
            this.window.location.href = `#${urlEncodeQueryString(params)}`;
        }
    }


    // The files view - buttons to open a file and paste Markdown, and the files, most recent first, each to show or delete
    filesMain() {
        const files = this.fileList();
        return {
            'title': 'Files',
            'elements': [
                this.burgerElements(),
                {'html': 'h1', 'elem': {'text': 'Files'}},
                {
                    'html': 'p',
                    'attr': {'class': 'files-actions'},
                    'elem': [
                        filesButtonElements('Open file…', () => this.filePick()),
                        !this.filePasteAllowed() ? null : filesButtonElements('Paste', () => this.filePaste())
                    ]
                },
                files.length === 0 ? {'html': 'p', 'elem': {'text': 'No files'}} : {
                    'html': 'ul',
                    'attr': {'class': 'files'},
                    'elem': files.map((file) => {
                        const label = file.title ?? file.name ?? 'Untitled';
                        return {
                            'html': 'li',
                            'attr': {'class': 'files-item'},
                            'elem': [
                                {
                                    'html': 'a',
                                    'attr': {'class': 'files-link', 'href': `#${urlEncodeQueryString({'doc': file.id})}`},
                                    'elem': [
                                        {'html': 'span', 'attr': {'class': 'files-title'}, 'elem': {'text': label}},
                                        !('title' in file && 'name' in file) ? null : {
                                            'html': 'span', 'attr': {'class': 'files-name'}, 'elem': {'text': file.name}
                                        }
                                    ]
                                },
                                {
                                    'html': 'button',
                                    'attr': {'type': 'button', 'class': 'files-delete', 'aria-label': `Delete ${label}`},
                                    'elem': iconElements(icons.close),
                                    'callback': clickCallback(() => this.fileDelete(file.id))
                                }
                            ]
                        };
                    })
                },
            ]
        };
    }


    // Set the voice playback's voice and speaking rate to the preferred voice and speaking rate
    voiceSettings() {
        this.voice.voice = this.paramsLocal.voice ?? this.voiceDefault;
        this.voice.rate = this.paramsLocal.voiceRate ?? 1;
    }


    // The script library's voiceSpeak - start reading Markdown text aloud
    voiceScriptSpeak(text, final, key) {
        this.voiceReadAloud = false;
        this.voiceScript = [text, final];
        this.voiceSettings();
        this.voice.speak(voiceMarkdownParagraphs(text), final, key);
    }


    // The script library's voiceSetText - set the Markdown text of the script's voice playback, if any
    voiceScriptSetText(text, final) {
        if (this.voiceScriptState() !== null && (text !== this.voiceScript[0] || final !== this.voiceScript[1])) {
            this.voiceScript = [text, final];
            this.voice.setText(voiceMarkdownParagraphs(text), final);
        }
    }


    // The script library's voiceState - the state of the script's voice playback, if any (not the page read aloud)
    voiceScriptState() {
        return this.voiceReadAloud ? null : this.voice.state();
    }


    // The script library's voiceClose - close the script's voice playback, if any (not the page read aloud), and stop
    // the voice lines
    voiceScriptClose() {
        this.voice.sayStop();
        if (!this.voiceReadAloud) {
            this.voice.close();
        }
    }


    // Render the page's element model in the document body. The voice playback bar's own element, the contents
    // drawer's element, and the voice trace's element, if any, are left in place (they're the body's first elements) -
    // an element that's replaced as it's clicked gets no click, so their controls would fail while an application
    // renders.
    renderPage(elements) {
        const {body} = this.window.document;
        if (this.voiceBar === null && this.contents === null && this.voiceTrace === null) {
            renderElements(body, elements);
        } else {
            while (!this.isAppElement(body.lastChild)) {
                body.lastChild.remove();
            }
            renderElements(body, elements, false);
        }
    }


    // Test if a document body element is one of the application's own elements - the voice playback bar's, the
    // contents drawer's, or the voice trace's
    isAppElement(element) {
        return element === this.voiceBar || element === this.contents || element === this.voiceTrace;
    }


    // Render the voice trace, if it's shown (the "voiceTrace" option) - the last events of the voice playback and its
    // audio output (and the page's visibility and the media controls' actions), most recent first, for diagnosing what a
    // browser does with the playback where there are no developer tools (an iPhone's lock screen). It's in its own
    // element, which page renders leave in place. The trace is saved as it's shown (local storage), so a page that's
    // reloaded (an iPhone may end a page while its screen is locked) has its earlier events. Each page's trace begins
    // with the builds of the application that the browser has - a browser's cache may have an earlier build's files.
    renderVoiceTrace() {
        if (!this.voiceTraceEnabled) {
            return;
        }

        // Create the trace's element, if necessary - the trace is restored (its saved events, if any) and has the
        // application's builds (the last-modified times of its files as the browser has them)
        const {document, localStorage} = this.window;
        if (this.voiceTrace === null) {
            this.voiceTrace = document.createElement('div');
            this.voiceTrace.id = voiceTraceId;
            this.voiceTrace.className = 'voice-trace';
            document.body.prepend(this.voiceTrace);
            try {
                const saved = JSON.parse(localStorage.getItem(voiceTraceKey));
                this.voice.traceRestore(schemaValidate(markdownUpTypes, 'MarkdownUpVoiceTrace', saved));
            } catch {
                // No saved events
            }
            for (const name of ['app.js', 'voice.js']) {
                this.window.fetch(new URL(name, import.meta.url).href, {'cache': 'force-cache'}).then(
                    (response) => this.voice.trace(`build ${name}: ${response.headers.get('Last-Modified')}`),
                    () => this.voice.trace(`build ${name}: unknown`)
                );
            }
        }

        // Save and render the trace - its copy button copies the events, in order, and its clear button clears them
        const {traceEvents} = this.voice;
        localStorage.setItem(voiceTraceKey, JSON.stringify(traceEvents));
        const lines = traceEvents.map(({time, event}) => `${new Date(time).toISOString().slice(11, 23)} ${event}`);
        const text = lines.join('\n');
        const buttonElements = (label, onClick) => ({
            'html': 'button',
            'attr': {'type': 'button', 'class': 'voice-trace-button'},
            'elem': {'text': label},
            'callback': (element) => {
                element.addEventListener('click', onClick);
            }
        });
        renderElements(this.voiceTrace, [
            {
                'html': 'div',
                'attr': {'class': 'voice-trace-header'},
                'elem': [
                    {'html': 'span', 'elem': {'text': 'Voice trace'}},
                    buttonElements('Copy', () => {
                        this.window.navigator.clipboard.writeText(text).catch(() => null);
                    }),
                    buttonElements('Clear', () => this.voice.traceClear())
                ]
            },
            {'html': 'pre', 'attr': {'class': 'voice-trace-events'}, 'elem': {'text': lines.reverse().join('\n')}}
        ]);
    }


    // Render the voice playback bar, if there's a voice playback - in the page's voice playback bar element, if it has
    // one, or in the bar's own element at the bottom of the window. Unless it changed, a rendered bar is left as it is -
    // an element that's replaced loses the keyboard focus (and gets no click as it's clicked).
    renderVoice() {
        const {document} = this.window;
        const isPlayback = this.voice.state() !== null;
        const pageBar = document.getElementById(voiceBarId);
        document.documentElement.classList.toggle(voiceBarClass, isPlayback && pageBar === null);

        // Remove the bar's own element when it isn't needed
        if (this.voiceBar !== null && (pageBar !== null || !isPlayback)) {
            this.voiceBar.remove();
            this.voiceBar = null;
        }

        // No playback? Clear the page's voice playback bar element, if any.
        if (!isPlayback) {
            if (pageBar !== null && pageBar.firstChild !== null) {
                pageBar.replaceChildren();
            }
            return;
        }

        // Create the bar's own element, if necessary - the body's first element, where rendering the page leaves it
        if (pageBar === null && this.voiceBar === null) {
            this.voiceBar = document.createElement('div');
            this.voiceBar.id = voiceBarDefaultId;
            this.voiceBar.className = 'voice-default';
            document.body.prepend(this.voiceBar);
        }

        // Render the bar, if it changed
        const bar = pageBar ?? this.voiceBar;
        const barKey = JSON.stringify([this.voice.state().playing, this.voice.voiceLabel(), this.voice.rate]);
        if (bar.firstChild === null || barKey !== this.voiceBarKey) {
            this.voiceBarKey = barKey;
            renderElements(bar, this.voiceElements());
        }
    }


    // Get the page's sections that the contents drawer lists - those with a header ID (to go to)
    contentsSections() {
        return voiceElementsSections(this.pageElements).filter(({id}) => id !== null && id !== '');
    }


    // Is the contents drawer open? It's the page directory's state, if any - or else, the "contents" option's (in a wide
    // window, where the drawer is pinned beside the page).
    contentsOpen() {
        return this.dirState().contents ?? (this.contentsDefault && this.contentsPinnedWindow());
    }


    // Is the contents drawer open and pinned beside the page (rather than over it)?
    contentsPinned() {
        return this.contents !== null && this.contentsPinnedWindow();
    }


    // Is the window wide enough that an open contents drawer is pinned beside the page?
    contentsPinnedWindow() {
        return !!(this.window.matchMedia && this.window.matchMedia(contentsPinnedQuery).matches);
    }


    // Render the contents drawer and, if the page's width changed, resize the page
    renderContentsResize() {
        if (this.renderContents()) {
            this.pageResize();
        }
    }


    // Resize the page - its width changed (the pinned contents drawer opened or closed). The application's window
    // resize handler, if any, is called; otherwise, if the page used the window's width, it's rendered again. The
    // resize's own renders don't resize the page again (a page's sections may depend on its width).
    async pageResize() {
        if (this.pageResizing) {
            return;
        }
        this.pageResizing = true;
        try {
            if (this.runtimeWindowResize !== null) {
                await this.runtimeWindowResize();
            } else if (this.windowWidthUsed) {
                await this.render(true);
            }
        } finally {
            this.pageResizing = false;
        }
    }


    // Render the contents drawer, if it's open and the page has sections, in its own element (the body's first element
    // after the voice playback bar's). On wide windows, the drawer is pinned beside the page; otherwise, it's over it.
    // Returns true if the page's width changed (the pinned drawer opened or closed).
    renderContents() {
        // A page render is in progress? The drawer is rendered when it's done.
        if (this.rendering !== 0) {
            return false;
        }
        const {document} = this.window;
        const sections = this.menu && this.contentsOpen() ? this.contentsSections() : [];
        const isOpen = sections.length !== 0;

        // Open or close the drawer - pinned, it changes the page's width (and so its text's wrapping), so keep the
        // page's place
        const {classList} = document.documentElement;
        const isToggle = isOpen !== classList.contains(contentsOpenClass);
        if (isToggle) {
            const place = this.pagePlace();
            classList.toggle(contentsOpenClass, isOpen);
            if (place !== null) {
                const topDelta = place[0].getBoundingClientRect().top - place[1];
                if (topDelta !== 0) {
                    this.window.scrollBy(0, topDelta);
                }
            }
        }

        // Closed? Remove its element.
        if (!isOpen) {
            if (this.contents !== null) {
                this.contents.remove();
                this.contents = null;
                this.contentsKey = null;
                this.contentsReadingId = null;
            }
        } else {
            // Create the drawer's element, if necessary
            if (this.contents === null) {
                this.contents = document.createElement('div');
                this.contents.id = contentsId;
                document.body.insertBefore(this.contents, this.voiceBar !== null ? this.voiceBar.nextSibling : document.body.firstChild);
            }

            // The section being read aloud, if the page is being read aloud (and its playback isn't at its start, where
            // its sentence isn't highlighted either), and whether it's playing
            const voiceState = this.voiceReadAloud && !this.voice.atStart() ? this.voice.state() : null;
            const readingId = voiceState !== null ? this.voice.sectionId() : null;
            const readingPlaying = voiceState !== null && voiceState.playing;

            // Render the drawer, if it changed, keeping its scroll position and the keyboard focus. Unless it changed,
            // a rendered drawer is left as it is - an element that's replaced gets no click as it's clicked.
            const elements = this.contentsElements(sections, readingId, readingPlaying);
            const contentsKey = JSON.stringify(elements);
            if (contentsKey !== this.contentsKey) {
                this.contentsKey = contentsKey;
                const navPrev = this.contents.querySelector('.contents');
                const scrollTop = navPrev !== null ? navPrev.scrollTop : 0;
                const ixFocus = Array.from(this.contents.querySelectorAll('a, button')).indexOf(document.activeElement);
                renderElements(this.contents, elements);
                this.contents.querySelector('.contents').scrollTop = scrollTop;
                if (ixFocus !== -1) {
                    const controls = this.contents.querySelectorAll('a, button');
                    (controls[ixFocus] ?? controls[0]).focus();
                }
            }

            // Follow the section being read aloud
            if (readingId !== this.contentsReadingId) {
                this.contentsReadingId = readingId;
                const reading = this.contents.querySelector('.contents-reading');
                if (reading !== null) {
                    reading.scrollIntoView({'block': 'nearest'});
                }
            }

            // Mark the current section
            this.contentsCurrent();
        }

        // Did the pinned drawer open or close?
        return isToggle && this.contentsPinnedWindow();
    }


    // Get the page's place - the first page element (the innermost one) that's at or below the top of the window, and
    // its top - or null if there's none
    pagePlace() {
        const isPlace = (element) => (
            !this.isAppElement(element) && element.getBoundingClientRect().bottom > 0 &&
            this.window.getComputedStyle(element).position !== 'fixed'
        );
        let place = null;
        let element = Array.from(this.window.document.body.children).find(isPlace);
        while (element !== undefined) {
            place = element;
            element = Array.from(element.children).find(isPlace);
        }
        return place !== null ? [place, place.getBoundingClientRect().top] : null;
    }


    // Create the contents drawer's element model. Each section that can be read aloud from has a button that reads the
    // page aloud from the section - except the section being read aloud, whose button pauses the playback or, if it's
    // paused, plays (resumes) it, as the voice playback bar's does.
    contentsElements(sections, readingId, readingPlaying) {
        // The sections that can be read aloud from
        const readIds = new Set(
            voiceElementsParagraphs(this.pageElements, true).flatMap((paragraph) => ('id' in paragraph ? [paragraph.id] : []))
        );

        // Section header levels are relative to the top section level
        const levelTop = Math.min(...sections.map(({level}) => level));
        return [
            // The backdrop - a click on it closes the drawer (it's hidden when the drawer is pinned)
            {'html': 'div', 'attr': {'class': 'contents-backdrop'}, 'callback': clickCallback(() => this.contentsClose())},
            {
                'html': 'nav',
                'attr': {'class': 'contents', 'aria-label': 'Contents'},
                'elem': [
                    {
                        'html': 'div',
                        'attr': {'class': 'contents-header'},
                        'elem': [
                            iconElements(icons.contents),
                            {'html': 'span', 'attr': {'class': 'contents-title'}, 'elem': {'text': 'Contents'}},
                            {
                                'html': 'button',
                                'attr': {'type': 'button', 'class': 'contents-close', 'aria-label': 'Close contents'},
                                'elem': iconElements(icons.close),
                                'callback': clickCallback(() => this.contentsClose())
                            }
                        ]
                    },
                    sections.map(({level, text, id}) => {
                        const isReading = id === readingId;
                        return {
                            'html': 'div',
                            'attr': {'class': `contents-item contents-level-${level - levelTop}${isReading ? ' contents-reading' : ''}`},
                            'elem': [
                                {
                                    'html': 'a',
                                    'attr': {'class': 'contents-link', 'href': `#${id}`},
                                    'elem': {'text': text},
                                    'callback': clickCallback((event) => this.contentsNavigate(id, event))
                                },
                                !readIds.has(id) ? null : this.contentsReadElements(id, text, isReading, readingPlaying)
                            ]
                        };
                    })
                ]
            }
        ];
    }


    // Create a contents drawer section's read aloud button element model
    contentsReadElements(sectionId, text, isReading, readingPlaying) {
        const buttonElements = (label, icon, onClick) => ({
            'html': 'button',
            'attr': {'type': 'button', 'class': 'contents-read', 'aria-label': label},
            'elem': iconElements(icon, 14, true),
            'callback': clickCallback(onClick)
        });
        if (!isReading) {
            return buttonElements(`Read aloud from "${text}"`, icons.play, () => this.contentsReadAloud(sectionId));
        } else if (readingPlaying) {
            return buttonElements('Pause reading aloud', icons.pause, () => this.voice.pause());
        }
        return buttonElements('Resume reading aloud', icons.play, () => this.voicePlay());
    }


    // Mark the contents drawer's current section - the last section whose header is scrolled above the top quarter of
    // the window, if any
    contentsCurrent() {
        if (this.contents === null) {
            return;
        }
        const {document} = this.window;
        const top = this.window.innerHeight / 4;
        const links = Array.from(this.contents.querySelectorAll('.contents-link'));
        const current = links.findLast((link) => {
            const header = document.getElementById(link.getAttribute('href').slice(1));
            return header !== null && header.getBoundingClientRect().top <= top;
        }) ?? null;
        for (const link of links) {
            if (link === current) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        }
    }


    // Close the contents drawer
    contentsClose() {
        this.dirStateSet('contents', false);
        this.renderContentsResize();
    }


    // Go to a contents drawer section - from its link's click event, if any - and close the drawer unless it's pinned
    // beside the page. A Markdown header's ID is the page's URL hash for the header, so it's navigated to (a link's
    // click does). Any other header ID (e.g., one set by an application) is scrolled to - navigating to it would
    // change the page's hash parameters.
    contentsNavigate(sectionId, event = null) {
        const headerId = getHeaderId(`#${sectionId}`);
        if (headerId !== null && this.modifyURL(`#${headerId}`) === `#${sectionId}`) {
            if (event === null) {
                this.window.location.href = `#${sectionId}`;
            }
        } else {
            if (event !== null) {
                event.preventDefault();
            }
            const header = this.window.document.getElementById(sectionId);
            if (header !== null) {
                header.scrollIntoView();
            }
        }

        // Close the drawer? The close is deferred so that a link's click navigation isn't from a removed link.
        if (!this.contentsPinned()) {
            this.window.setTimeout(() => this.contentsClose(), 0);
        }
    }


    // Read the page aloud from a section, and go to the section - if the page has anything to read
    contentsReadAloud(sectionId) {
        if (this.voiceReadAloudStart(sectionId)) {
            this.contentsNavigate(sectionId);
        }
    }


    // The voice playback moved (rewind, skip back, skip forward, or a media control's seek) - the media controls' time
    // is the playback's and, if it's the page read aloud, scroll the page to where it moved to: the top of the page or
    // the section's header, if it has an ID. The URL isn't changed, so moving the playback adds no browser history.
    voiceMoved(moved) {
        this.updateMediaSession();
        if (moved === null || !this.voiceReadAloud) {
            return;
        }
        if (moved.start) {
            this.window.scrollTo(0, 0);
            return;
        }
        const header = moved.sectionId !== null ? this.window.document.getElementById(moved.sectionId) : null;
        if (header !== null) {
            header.scrollIntoView();
        }
    }


    // The voice playback moved by a sentence (the previous or next sentence) - the media controls' time is the
    // playback's and, if it's the page read aloud, the page follows the highlighted sentence
    voiceSentenceMoved() {
        this.updateMediaSession();
        this.voiceFollow();
    }


    // Highlight the sentence of the page being read aloud, if the browser can (it has the CSS Custom Highlight API) -
    // unless the playback is at its start (paused at its first sentence, with none of it played - e.g., a page shown
    // with its voice playback bar and no saved place). As the playback plays on into another sentence, the page follows
    // it - if the sentence that was highlighted is in the window (the page isn't scrolled away from it).
    voiceHighlight(sentencePlayed) {
        const {window} = this;
        const reading = this.voiceReadAloud && !this.voice.atStart() ? this.voice.sentences() : null;
        const range = (reading !== null
            ? voiceTextRange(window, window.document.body, (element) => this.isAppElement(element), reading.sentences, reading.index)
            : null);
        const rangePrev = this.voiceRange;
        this.voiceRange = range;

        // Highlight the sentence
        const highlights = window.CSS.highlights ?? null;
        if (highlights !== null) {
            if (range !== null) {
                highlights.set(voiceHighlightName, new window.Highlight(range));
            } else {
                highlights.delete(voiceHighlightName);
            }
        }

        // Follow the sentence?
        if (sentencePlayed && rangePrev !== null) {
            const rectPrev = rangePrev.getBoundingClientRect();
            if (rectPrev.bottom > 0 && rectPrev.top < window.innerHeight) {
                this.voiceFollow();
            }
        }
    }


    // Follow the highlighted sentence, if any - if it's near the window's bottom (where the voice playback bar is) or
    // above its top, the page scrolls it to the window's top quarter (smoothly, unless isInstant is true)
    voiceFollow(isInstant = false) {
        const {window, voiceRange} = this;
        if (voiceRange === null) {
            return;
        }
        const {innerHeight} = window;
        const {top, bottom} = voiceRange.getBoundingClientRect();
        if (top < 0 || bottom > innerHeight * 3 / 4) {
            const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollBy({'top': top - innerHeight / 4, 'behavior': isInstant || isReducedMotion ? 'instant' : 'smooth'});
        }
    }


    // Update the operating system's media controls, if any - the voice playback's title, whether it's playing, and its
    // time (the controls move the time on as the playback plays). The title is the section being read aloud, if it has
    // an ID, with the page's title - otherwise, it's the page's title.
    updateMediaSession() {
        const {mediaSession, voice, window} = this;
        if (mediaSession === null) {
            return;
        }

        // No playback?
        const state = voice.state();
        if (state === null) {
            this.mediaKey = null;
            mediaSession.metadata = null;
            mediaSession.playbackState = 'none';
            return;
        }

        // Set the title, if it changed
        const {title} = window.document;
        const sectionId = this.voiceReadAloud ? voice.sectionId() : null;
        const section = sectionId !== null ? voiceElementsSections(this.pageElements).find(({id}) => id === sectionId) : undefined;
        const metadata = section !== undefined && section.text !== title ? {'title': section.text, 'artist': title} : {title};
        const mediaKey = JSON.stringify(metadata);
        if (mediaKey !== this.mediaKey) {
            this.mediaKey = mediaKey;
            mediaSession.metadata = new window.MediaMetadata(metadata);
        }
        mediaSession.playbackState = state.playing ? 'playing' : 'paused';
        mediaSession.setPositionState({...voice.time(), 'playbackRate': 1});
    }


    // Create the voice playback bar's element model
    voiceElements() {
        const {voice} = this;
        const {playing} = voice.state();
        const textButtonElements = (label, text, onClick) => ({
            'html': 'button',
            'attr': {'type': 'button', 'class': 'voice-text', 'aria-label': label},
            'elem': {'text': text},
            'callback': clickCallback(onClick)
        });
        return {
            'html': 'div',
            'attr': {'class': 'voice', 'role': 'group', 'aria-label': 'Read aloud'},
            'elem': [
                voiceButtonElements('Rewind', icons.rewind, true, () => this.voiceMoved(voice.rewind())),
                voiceButtonElements('Skip back', icons.skipBack, true, () => this.voiceMoved(voice.skipBack())),
                voiceButtonElements('Previous sentence', icons.sentenceBack, true, () => {
                    voice.sentenceBack();
                    this.voiceSentenceMoved();
                }),
                (playing
                    ? voiceButtonElements('Pause', icons.pause, true, () => voice.pause(), true)
                    : voiceButtonElements('Play', icons.play, true, () => this.voicePlay(), true)),
                voiceButtonElements('Next sentence', icons.sentenceForward, true, () => {
                    voice.sentenceForward();
                    this.voiceSentenceMoved();
                }),
                voiceButtonElements('Skip forward', icons.skipForward, true, () => this.voiceMoved(voice.skipForward())),
                textButtonElements('Voice', voice.voiceLabel(), () => {
                    const voiceNext = voice.voiceNext();
                    if (voiceNext !== null) {
                        this.paramsLocal.voice = voiceNext;
                        this.window.localStorage.setItem('MarkdownUp', JSON.stringify(this.paramsLocal));
                        voice.setVoice(voiceNext);
                    }
                }),
                {'html': 'span', 'attr': {'class': 'voice-separator'}, 'elem': {'text': '|'}},
                textButtonElements('Speaking rate', `${voice.rate}x`, () => {
                    const rateNext = voice.rateNext();
                    this.paramsLocal.voiceRate = rateNext;
                    this.window.localStorage.setItem('MarkdownUp', JSON.stringify(this.paramsLocal));
                    voice.setRate(rateNext);
                }),
                voiceButtonElements('Close', icons.close, false, () => this.voiceClose())
            ]
        };
    }
}


// Create an element model callback that adds an element's click event handler
function clickCallback(onClick) {
    return (element) => {
        element.addEventListener('click', onClick);
    };
}


// Create an icon's element model - an icon is drawn with lines or filled
function iconElements(path, size = 18, fill = false) {
    return {
        'svg': 'svg',
        'attr': {'width': size, 'height': size, 'viewBox': '0 0 24 24', 'aria-hidden': 'true'},
        'elem': {
            'svg': 'path',
            'attr': {
                'fill': fill ? 'currentColor' : 'none',
                'stroke': fill ? 'none' : 'currentColor',
                'stroke-width': 2,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                'd': path
            }
        }
    };
}


// Create a menu item's element model - if checked isn't null, the item is a toggle
function menuItemElements(label, icon, checked, onClick) {
    const isToggle = checked !== null;
    return {
        'html': 'button',
        'attr': {
            'type': 'button',
            'class': 'menu-item',
            'role': isToggle ? 'menuitemcheckbox' : 'menuitem',
            'aria-checked': isToggle ? `${checked}` : null
        },
        'elem': [
            iconElements(icon),
            {'html': 'span', 'attr': {'class': 'menu-label'}, 'elem': {'text': label}},
            !isToggle ? null : {'html': 'span', 'attr': {'class': 'menu-switch'}}
        ],
        'callback': clickCallback(onClick)
    };
}


// Create a menu separator's element model
function menuSeparatorElements() {
    return {'html': 'div', 'attr': {'class': 'menu-separator', 'role': 'separator'}};
}


// Create a voice playback bar button's element model
function voiceButtonElements(label, icon, fill, onClick, isPrimary = false) {
    return {
        'html': 'button',
        'attr': {'type': 'button', 'class': `voice-button${isPrimary ? ' voice-primary' : ''}`, 'aria-label': label},
        'elem': iconElements(icon, isPrimary ? 22 : 18, fill),
        'callback': clickCallback(onClick)
    };
}


// Create a files view button's element model
function filesButtonElements(label, onClick) {
    return {
        'html': 'button',
        'attr': {'type': 'button', 'class': 'files-button'},
        'elem': {'text': label},
        'callback': clickCallback(onClick)
    };
}


// Create a new file ID - unique in the browser
function fileId() {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}


// Get hash parameters' resource - the file ID or the resource URL, if any
function paramsResource(params) {
    return params !== null ? (params.doc ?? params.url ?? null) : null;
}


// The page of the hash parameters - its resource, or the files view - as JSON (null if none). The resource's Markdown
// text (the menu's "Markdown source") is the resource's page.
function paramsPage(params) {
    return params !== null ? valueJSON([paramsResource(params), params.view === 'files']) : null;
}


// Get Markdown text's paragraphs to read aloud
function voiceMarkdownParagraphs(text) {
    return voiceElementsParagraphs(markdownElements(markdownParse(text)));
}


// Get the page elements that remain after a document reset - the top-level elements through the reset ID's element
function pageElementsReset(pageElements, resetId) {
    const elements = [pageElements].flat(Infinity).filter((element) => element !== null);
    const ixReset = elements.findIndex((element) => (element.attr ?? null) !== null && element.attr.id === resetId);
    return elements.slice(0, ixReset + 1);
}


// Add an element model's header IDs, less the page's header ID prefix, to a used header IDs map
function headerIdsUsed(usedHeaderIds, elements, prefix) {
    if (Array.isArray(elements)) {
        for (const childElements of elements) {
            headerIdsUsed(usedHeaderIds, childElements, prefix);
        }
    } else if (elements !== null && typeof elements === 'object' && typeof elements.html === 'string') {
        const id = (elements.attr ?? null) !== null ? (elements.attr.id ?? null) : null;
        if (rHeaderTag.test(elements.html) && typeof id === 'string' && id.startsWith(prefix)) {
            usedHeaderIds[id.slice(prefix.length)] = true;
        }
        headerIdsUsed(usedHeaderIds, elements.elem ?? null, prefix);
    }
}

const rHeaderTag = /^h[1-6]$/i;


// Create the main result for an error
function errorResult(message) {
    return {'title': 'MarkdownUp', 'elements': {'html': 'p', 'elem': {'text': `Error: ${message}`}}};
}


// Create the main result for a "url" hash parameter resource URL that's not allowed
function hashURLError(url) {
    return errorResult(`The "url" hash parameter resource URL "${url}" is not allowed`);
}


// Get a URL's header ID
function getHeaderId(url) {
    const matchId = url.match(rHeaderId);
    return matchId !== null ? matchId[1] : null;
}

const rHeaderId = /[#&]([^=]+)$/;


// Test if a URL is relative
function isRelativeURL(url) {
    return !rNotRelativeURL.test(url);
}

const rNotRelativeURL = /^(?:[a-z]+:|\/|\?|#)/;


// Get a URL's base URL
function getBaseURL(url) {
    return url.slice(0, url.lastIndexOf('/') + 1);
}
