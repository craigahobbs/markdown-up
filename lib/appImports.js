// Licensed under the MIT License
// https://github.com/craigahobbs/markdown-up/blob/main/LICENSE


// Bulk-import JavaScript

// bare-script
import 'bare-script/lib/include.js';
import 'bare-script/lib/includeSource.js';
import 'bare-script/lib/library.js';
import 'bare-script/lib/options.js';
import 'bare-script/lib/runtime.js';
import 'bare-script/lib/runtimeAsync.js';
import 'bare-script/lib/value.js';

// element-model
import 'element-model/lib/elementModel.js';

// picovox (its synthesis modules and models are loaded when voice playback is first used)
import 'picovox/lib/sentences.js';

// picosong is loaded when a song is first played

// markdown-up
export {MarkdownUp} from './app.js';
import './script.js';
import './scriptLibrary.js';
import './song.js';
import './voice.js';
