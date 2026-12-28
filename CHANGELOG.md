# Changelog

## 5.4.6 (2026-12-28)

- [618bf1c](https://github.com/craigahobbs/markdown-up/commit/618bf1c) - remove c8 - make cover uses Node's built-in test coverage \(javascript-build\); a test's callback that needed an ignore comment is a function that's called

- [63f584a](https://github.com/craigahobbs/markdown-up/commit/63f584a) - jsdom 31.3; remove RELEASE_AGE_EXCLUDE - javascript-build has no minimum release age; the version ranges alone decide what is installed

- [a52f4a4](https://github.com/craigahobbs/markdown-up/commit/a52f4a4) - The page read aloud, shown paused at its start \(no saved place\), highlights no sentence and marks no section in the contents until it's played - as when it's moved back to its start while paused or read to its end

- [b6469cf](https://github.com/craigahobbs/markdown-up/commit/b6469cf) - The application's install ID is its start URL - the manifest's "id" of "./" is resolved against the site's origin, so it was every craigahobbs.github.io application's \(SageRoad's and Plunk's, too\), and installing one replaced another

- [c129ab8](https://github.com/craigahobbs/markdown-up/commit/c129ab8) - The menu's "Markdown source" leaves the page where it's scrolled, on and off \(the link navigation fix scrolled it to the top\) - another page is another document or the files view

- [56a1c84](https://github.com/craigahobbs/markdown-up/commit/56a1c84) - A link to another page, or to the page itself, with no header ID, scrolls to the page's top \(it was left at the last page's scroll position\) - the back and forward buttons are left to the browser \(the Navigation API tells them apart\), and a link that changes only an application's variables leaves the page where it's scrolled

## 5.4.5 (2026-12-17)

- [b0d92ce](https://github.com/craigahobbs/markdown-up/commit/b0d92ce) - The Help menu link's default is the markdown-up README on GitHub

- [9580afa](https://github.com/craigahobbs/markdown-up/commit/9580afa) - Files: a file opened replaces the stored file with its name and title \(it was the name alone, so same-named files replaced each other\)

- [a4091b5](https://github.com/craigahobbs/markdown-up/commit/a4091b5) - The menu's "Close file" \(below "Files", while a file opened or pasted is shown\) shows the application's page again - the file stays in the files view

- [dfd4205](https://github.com/craigahobbs/markdown-up/commit/dfd4205) - The MarkdownUp application's page shows its own landing page \(static/index.md\) - how to view a Markdown file with the menu, and how to use it offline - and the README is the package's documentation again, with a pointer to the application and a section on the files and offline options

- [f2d4117](https://github.com/craigahobbs/markdown-up/commit/f2d4117) - The offline option - the application's page stores its files with a service worker, so it runs offline and installs as an application \(the page's manifest\), and when a new version is installed, the menu button is marked and the menu's "Update MarkdownUp" reloads the page to it

- [af6e553](https://github.com/craigahobbs/markdown-up/commit/af6e553) - The files option - the menu's "Open file…" \(or a text file dropped on the window\) and "Paste" show a Markdown file from the user's computer or the clipboard, and "Files" lists the last 50 \(their text is stored in the browser\) to show again or delete; the application's page turns it on

- [734d644](https://github.com/craigahobbs/markdown-up/commit/734d644) - The menu's "Contents" shows for a page with any section \(it was two or more\) - the contents drawer already opened for a page with one

- [e3df399](https://github.com/craigahobbs/markdown-up/commit/e3df399) - The MarkdownUp application icon - a viewer window showing an M, in the application's blue - and the HTML stubs \(the application's and the README's\) link it, with its PNG fallbacks \(make icons renders them\)

- [8b5b574](https://github.com/craigahobbs/markdown-up/commit/8b5b574) - The voiceTrace option shows the voice trace \(it was shown in debug behavior\) - the trace is saved as it's shown, so a page that's reloaded has its earlier events, and it has a clear button

- [4a80a7c](https://github.com/craigahobbs/markdown-up/commit/4a80a7c) - The lock screen's seek backward and forward are the previous and next sentence, as picoshelf's are; and a play while the playback plays starts an audio output that the browser paused with no word to the page \(an iPhone, for a call or another app's audio\)

- [00b15e1](https://github.com/craigahobbs/markdown-up/commit/00b15e1) - The voice trace - debug behavior shows the last events of the voice playback and its audio output \(with the page's visibility, the media controls' actions, and the builds of the application's files as the browser has them\), for diagnosing what a browser does with the playback where there are no developer tools \(an iPhone's lock screen\)

- [42eefc1](https://github.com/craigahobbs/markdown-up/commit/42eefc1) - The menu's "Read aloud" brings the highlighted sentence into the window from the page's start too \(it was left where it was scrolled\)

- [ec1c562](https://github.com/craigahobbs/markdown-up/commit/ec1c562) - Closing the read aloud playback bar forgets the page's place - it's read from its start next time \(pause keeps the place, and the paused bar is shown again where you left off\)

- [6e41bc1](https://github.com/craigahobbs/markdown-up/commit/6e41bc1) - Revert the iPhone read aloud fixes - with them, the audio stopped when the screen locked

- [de36fca](https://github.com/craigahobbs/markdown-up/commit/de36fca) - iPhone read aloud fixes - the lock screen's seek backward and forward are the previous and next sentence; a play after a pause creates the audio output again \(its stream may stop, with nothing to say so, while the screen is locked\), continuing from the sentence's start; and the playback's audio waits for the media element to play \(a short title was lost\)

## 5.4.4 (2026-12-16)

- [07b7fe6](https://github.com/craigahobbs/markdown-up/commit/07b7fe6) - A page shown with the read aloud playback bar paused at its saved place scrolls to the highlighted sentence there, as play does \(rather than to the URL's header ID\)

- [d3ba4c0](https://github.com/craigahobbs/markdown-up/commit/d3ba4c0) - The contents drawer's and the read aloud playback bar's states are remembered for the page's directory \(the last 50, in local storage\), and the contents option opens the drawer by default in wide windows

- [dad4617](https://github.com/craigahobbs/markdown-up/commit/dad4617) - The voice option - the default voice playback voice \(a PicoVox voice key, e.g., "robert"\); the voice the user chooses overrides it

- [fc9eebb](https://github.com/craigahobbs/markdown-up/commit/fc9eebb) - The readAloud option - each page shows the voice playback bar, paused at the page's saved place \(for a book that's best read aloud\); play brings the highlighted sentence into the window, and the page makes room for the bar at its bottom

- [bbd12de](https://github.com/craigahobbs/markdown-up/commit/bbd12de) - Read aloud resumes where you left off - the places of the last 50 pages read aloud are saved in local storage, and an edited page \(or another page at the same URL\) resumes at the same sentence, or else at its section's start, or else at the start

- [376dc38](https://github.com/craigahobbs/markdown-up/commit/376dc38) - Previous and next sentence buttons in the voice playback bar, beside play, as picoshelf's are - previous goes back to the sentence's start or, near its start, to the previous sentence, and the page follows the highlighted sentence; in a narrow window, the bar has no rewind button

- [f1f05a0](https://github.com/craigahobbs/markdown-up/commit/f1f05a0) - Read-along highlighting - the sentence being read aloud is highlighted \(the CSS Custom Highlight API\), and the page follows it: as the playback plays on into a sentence near the window's bottom or above its top, the page scrolls smoothly to it, unless it's scrolled away from the highlighted sentence

## 5.4.3 (2026-12-15)

- [fac762a](https://github.com/craigahobbs/markdown-up/commit/fac762a) - Read aloud is the browser's media - the operating system's media controls \(the lock screen's, the keyboard's media keys, a headset's buttons\) are the voice playback's: play, pause, stop, the previous and next track \(skip back and forward by section\), and seek, with the section being read and the page's title, and the playback's estimated position and duration; it plays on in the background and with the screen locked - a media element plays with the playback's audio context \(silence that loops; on an iPhone, the audio context's own output\), and an output that the browser broke during a long pause is created again at the next play

- [4c5da42](https://github.com/craigahobbs/markdown-up/commit/4c5da42) - jsdom 31.3 - it has matchMedia, so the contents drawer's close test sets a narrow window; the project follows Responsible Maintenance - the README's badge and CLAUDE.md's section; CLAUDE.md reads the build skill for dependencies, optimizing, simplifying, and releases too; the README no longer says how the project was started

## 5.4.2 (2026-12-15)

- [5f79918](https://github.com/craigahobbs/markdown-up/commit/5f79918) - lint with simple-lint - the makefile stub no longer downloads eslint.config.js, and the eslint dev dependencies are replaced with simple-esm-lint

## 5.4.1 (2026-12-11)

- [3b88337](https://github.com/craigahobbs/markdown-up/commit/3b88337) - contents drawer - pin it beside the page from 640px wide \(was 900px\); over the page, it no longer dims the page; center the voice playback bar in the window unless the pinned drawer would cover it; content wider than the page beside the pinned drawer no longer scrolls within the page \(it scrolled the page down on load\)

## 5.4.0 (2026-12-11)

- [3b78381](https://github.com/craigahobbs/markdown-up/commit/3b78381) - contents drawer - the section being read aloud's button pauses and resumes the playback, as the voice playback bar's does

- [9f2e438](https://github.com/craigahobbs/markdown-up/commit/9f2e438) - contents drawer fixes - resize the page once when the pinned drawer opens or closes \(the application's window resize handler, or a render of a page that used windowWidth\); an application's update keeps its headers' IDs; content wider than the page beside the pinned drawer scrolls within the page; reading aloud from a section does nothing as the page renders

- [db1e72e](https://github.com/craigahobbs/markdown-up/commit/db1e72e) - add the contents drawer - the menu's "Contents" lists the page's sections \(its top-level headers\) to go to and to read aloud from, and marks the section scrolled to and the section being read aloud; the voice playback bar's rewind and skip scroll the page to where the playback moves; a forced render \(the menu's\) no longer re-navigates to the URL's header ID; windowWidth is the page's width beside the open drawer

## 5.3.1 (2026-11-25)

- [d131f8d](https://github.com/craigahobbs/markdown-up/commit/d131f8d) - voice playback - declare the page's audio as playback audio \(Safari audio sessions\), so an iPhone in silent mode doesn't mute it

## 5.3.0 (2026-11-25)

- [1c1119a](https://github.com/craigahobbs/markdown-up/commit/1c1119a) - add voice playback with PicoVox speech synthesis - the menu's "Read aloud" reads the page aloud, and the voiceSpeak, voiceSetText, voiceState, voiceClose, voiceSay, voiceLoad, and voiceReady library functions; redesign the menu; update to bare-script 5.3

- [4edba28](https://github.com/craigahobbs/markdown-up/commit/4edba28) - fix the document keydown handler leak - each render's handler now replaces the last

- [3c91dd7](https://github.com/craigahobbs/markdown-up/commit/3c91dd7) - allow any "url" hash parameter resource URL in the MarkdownUp application stub

## 5.2.2 (2026-11-24)

- [8caa8c7](https://github.com/craigahobbs/markdown-up/commit/8caa8c7) - restrict the "url" hash parameter to same-origin URLs by default

## 5.2.1 (2026-10-13)

- [2ed11e3](https://github.com/craigahobbs/markdown-up/commit/2ed11e3) - update readme

- [0cc2fa0](https://github.com/craigahobbs/markdown-up/commit/0cc2fa0) - README: align with markdown-up-py

- [6c5da67](https://github.com/craigahobbs/markdown-up/commit/6c5da67) - README: remove mention of removed markdown-up-py backend APIs

## 5.2.0 (2026-10-09)

- [c18d5a0](https://github.com/craigahobbs/markdown-up/commit/c18d5a0) - bare-script 5.2

- [0ce5e77](https://github.com/craigahobbs/markdown-up/commit/0ce5e77) - windowURLObject and windowClipboardWrite - accept a byte value array

- [a5a6e9e](https://github.com/craigahobbs/markdown-up/commit/a5a6e9e) - support multi-line imports in the app/tarball import rewrites - merge the duplicate include.js imports in app.js

## 5.1.0 (2026-08-04)

- [1162e38](https://github.com/craigahobbs/markdown-up/commit/1162e38) - bare-script 5.1

## 5.0.0 (2026-07-29)

- [327cbb5](https://github.com/craigahobbs/markdown-up/commit/327cbb5) - update to bare-script 5.0 - remove the schema-markdown dependency and render using the include library stubs

## 4.2.0 (2026-07-13)

- [a71529a](https://github.com/craigahobbs/markdown-up/commit/a71529a) - schema-markdown 1.3

## 4.1.1 (2026-05-27)

- [093f81b](https://github.com/craigahobbs/markdown-up/commit/093f81b) - add windowKeyState and windowPlaySound functions

## 4.1.0 (2026-05-26)

- [5cffc3f](https://github.com/craigahobbs/markdown-up/commit/5cffc3f) - bare-script 4.2

## 4.0.3 (2026-05-23)

- [99c82ec](https://github.com/craigahobbs/markdown-up/commit/99c82ec) - explicitly set color scheme on app start

## 4.0.2 (2026-05-22)

- [db3f88c](https://github.com/craigahobbs/markdown-up/commit/db3f88c) - update font size and line spacing cycle values

## 4.0.1 (2026-05-13)

- [13d7b96](https://github.com/craigahobbs/markdown-up/commit/13d7b96) - bare-script 4.1

## 4.0.0 (2026-04-23)

- [6bd78db](https://github.com/craigahobbs/markdown-up/commit/6bd78db) - bare-script 4.0

- [5a1a1f5](https://github.com/craigahobbs/markdown-up/commit/5a1a1f5) - Update to BareScript 4.0 and use BareScript's markdownParser.bare and markdownElements.bare to parse and render Markdown.

## 3.12.2 (2026-01-08)

- [b5ab1bf](https://github.com/craigahobbs/markdown-up/commit/b5ab1bf) - update windowClipboardWrite documentation

- [41ee332](https://github.com/craigahobbs/markdown-up/commit/41ee332) - add windowClipboardWrite type argument

## 3.12.1 (2025-11-21)

- [ffc9fc3](https://github.com/craigahobbs/markdown-up/commit/ffc9fc3) - remove schemaElements, add markdownElements

## 3.12.0 (2025-10-29)

- [7c21103](https://github.com/craigahobbs/markdown-up/commit/7c21103) - update lintScript usage

- [841cb45](https://github.com/craigahobbs/markdown-up/commit/841cb45) - bare-script 3.8

- [1397dea](https://github.com/craigahobbs/markdown-up/commit/1397dea) - prevent mac metadata from getting in tarbell \(again\)

- [8389f58](https://github.com/craigahobbs/markdown-up/commit/8389f58) - use string escapes

- [e59be08](https://github.com/craigahobbs/markdown-up/commit/e59be08) - update args.bare argsHelp function

- [f4eb5cb](https://github.com/craigahobbs/markdown-up/commit/f4eb5cb) - improve static analysis logging

## 3.11.1 (2025-10-20)

- [9904b74](https://github.com/craigahobbs/markdown-up/commit/9904b74) - use barescript object syntax

## 3.11.0 (2025-10-18)

- [be0de0c](https://github.com/craigahobbs/markdown-up/commit/be0de0c) - bare-script 3.7

## 3.10.1 (2025-10-16)

- [060c1ac](https://github.com/craigahobbs/markdown-up/commit/060c1ac) - add font size and line spacing text to menu

## 3.10.0 (2025-10-15)

- [4f5bb35](https://github.com/craigahobbs/markdown-up/commit/4f5bb35) - add unittest.bare coverage report

## 3.9.1 (2025-09-26)

- [045a4e8](https://github.com/craigahobbs/markdown-up/commit/045a4e8) - update help link

- [b72a8af](https://github.com/craigahobbs/markdown-up/commit/b72a8af) - add pager.bare keyboard commands

## 3.9.0 (2025-09-24)

- [04800cd](https://github.com/craigahobbs/markdown-up/commit/04800cd) - bare-script 3.5

## 3.8.0 (2025-09-23)

- [6eb7fff](https://github.com/craigahobbs/markdown-up/commit/6eb7fff) - add documentSetKeyDown library function

## 3.7.0 (2025-09-16)

- [f154d34](https://github.com/craigahobbs/markdown-up/commit/f154d34) - element-model 1.2, schema-markdown-doc 2.1

## 3.6.5 (2025-08-25)

- [386616e](https://github.com/craigahobbs/markdown-up/commit/386616e) - fix lineChart xMin computation

## 3.6.4 (2025-08-22)

- [491d94a](https://github.com/craigahobbs/markdown-up/commit/491d94a) - update readme

## 3.6.3 (2025-08-22)

- [a358734](https://github.com/craigahobbs/markdown-up/commit/a358734) - reverse z-order of line chart lines

## 3.6.2 (2025-07-31)

- [94f902e](https://github.com/craigahobbs/markdown-up/commit/94f902e) - add schemaElements actionCustom argument

## 3.6.1 (2025-06-01)

- [6d623c3](https://github.com/craigahobbs/markdown-up/commit/6d623c3) - eliminate include library .mds files

## 3.6.0 (2025-03-31)

- [f9c7c93](https://github.com/craigahobbs/markdown-up/commit/f9c7c93) - bare-script 3.3

## 3.5.0 (2025-03-20)

- [c416041](https://github.com/craigahobbs/markdown-up/commit/c416041) - bare-script 3.2

## 3.4.0 (2025-02-25)

- [dc469a6](https://github.com/craigahobbs/markdown-up/commit/dc469a6) - bare-script 3.1

## 3.3.8 (2025-01-26)

- [177a20b](https://github.com/craigahobbs/markdown-up/commit/177a20b) - add dataTable field format header

## 3.3.7 (2025-01-10)

- [0959a18](https://github.com/craigahobbs/markdown-up/commit/0959a18) - remove documentElementClick, documentInputFileText, and documentInputFileURL functions - not immediately needed and possibly incomplete

- [1f16c6f](https://github.com/craigahobbs/markdown-up/commit/1f16c6f) - properly handle renders in the middle of a timeout callback \(again\)

- [e28c160](https://github.com/craigahobbs/markdown-up/commit/e28c160) - Revert "properly handle renders in the middle of a timeout callback"

## 3.3.6 (2025-01-08)

- [c2f17ee](https://github.com/craigahobbs/markdown-up/commit/c2f17ee) - properly handle renders in the middle of a timeout callback

## 3.3.5 (2025-01-05)

- [0a39612](https://github.com/craigahobbs/markdown-up/commit/0a39612) - add line chart model optional color order

## 3.3.4 (2024-12-29)

- [a313430](https://github.com/craigahobbs/markdown-up/commit/a313430) - simplify help menu button behavior

## 3.3.3 (2024-12-26)

- [0eeb5fd](https://github.com/craigahobbs/markdown-up/commit/0eeb5fd) - add documentElementClick, documentInputFileText, and documentInputFileURL functions

## 3.3.2 (2024-11-25)

- [793512e](https://github.com/craigahobbs/markdown-up/commit/793512e) - ensure application window events are handled sequentially

- [e4b8a68](https://github.com/craigahobbs/markdown-up/commit/e4b8a68) - update schema-markdown usage

## 3.3.1 (2024-10-16)

- [8b73c21](https://github.com/craigahobbs/markdown-up/commit/8b73c21) - add codeBlocks option

## 3.3.0 (2024-10-15)

- [5e752de](https://github.com/craigahobbs/markdown-up/commit/5e752de) - markdown-model 2.2, schema-markdown-doc 2.0

- [37aa0b2](https://github.com/craigahobbs/markdown-up/commit/37aa0b2)
  - schema-markdown-doc 1.9
  - add runtime markdownElements options

## 3.2.1 (2024-10-09)

- [b61be8e](https://github.com/craigahobbs/markdown-up/commit/b61be8e) - fix script runtime markdown options

## 3.2.0 (2024-10-09)

- [fb76593](https://github.com/craigahobbs/markdown-up/commit/fb76593)

  - markdown-model 2.1
  - schema-markdown-doc 1.8
  - add windowClipboardRead and windowClipboardWrite functions

- [f8cde8f](https://github.com/craigahobbs/markdown-up/commit/f8cde8f) - auto-detect dark mode

## 3.1.0 (2024-09-25)

- [18700b7](https://github.com/craigahobbs/markdown-up/commit/18700b7) - markdown-model 2.0, schema-markdown-doc 1.7

- [da3dbf3](https://github.com/craigahobbs/markdown-up/commit/da3dbf3) - move index app to markdown-up-py

- [e2f8789](https://github.com/craigahobbs/markdown-up/commit/e2f8789) - improved set focus after location fix

- [8c6c878](https://github.com/craigahobbs/markdown-up/commit/8c6c878) - set focus after location \(to fix focus\)

- [375cb20](https://github.com/craigahobbs/markdown-up/commit/375cb20) - add urlObjectCreate function

## 3.0.1 (2024-03-30)

- [b5f4e1f](https://github.com/craigahobbs/markdown-up/commit/b5f4e1f) - improved script library function argument validation

## 3.0.0 (2024-03-14)

- [78c2479](https://github.com/craigahobbs/markdown-up/commit/78c2479) - bare-script 3.0

  See the [BareScript 3.0 changelog](https://github.com/craigahobbs/bare-script/blob/main/CHANGELOG.md#300-2024-03-11)
  for more details on breaking changes. If your application is affected by these changes, my apologies - please drop
  me a note so I know you're out there. :)

## 2.4.1 (2024-02-05)

- [3046f2e](https://github.com/craigahobbs/markdown-up/commit/3046f2e) - bare-script 2.3

## 2.4.0 (2023-12-14)

- [bfba3d0](https://github.com/craigahobbs/markdown-up/commit/bfba3d0) - move view state to hash parameters

## 2.3.6 (2023-11-20)

- [268f7b7](https://github.com/craigahobbs/markdown-up/commit/268f7b7) - add "_top" header id

## 2.3.5 (2023-11-18)

- [14e84ce](https://github.com/craigahobbs/markdown-up/commit/14e84ce) - add special "top" header ID

## 2.3.4 (2023-11-07)

- [8329ea3](https://github.com/craigahobbs/markdown-up/commit/8329ea3) - library - replace elementModelRender callbackData with systemPartial

## 2.3.3 (2023-10-19)

- [3a19224](https://github.com/craigahobbs/markdown-up/commit/3a19224) - if no post-render hash ID navigation, scroll window to top

## 2.3.2 (2023-10-18)

- [4567361](https://github.com/craigahobbs/markdown-up/commit/4567361) - fix post-render hash-ID navigation

## 2.3.1 (2023-09-27)

- [a7491fb](https://github.com/craigahobbs/markdown-up/commit/a7491fb) - library - add dataTable nowrap field format

## 2.3.0 (2023-09-19)

- [9bebc79](https://github.com/craigahobbs/markdown-up/commit/9bebc79) - move data functions to bare-script

## 2.2.1 (2023-09-01)

- [06a808b](https://github.com/craigahobbs/markdown-up/commit/06a808b) - markdown-script dataTable trim option

## 2.2.0 (2023-09-01)

- [6516470](https://github.com/craigahobbs/markdown-up/commit/6516470) - markdown-script dataTable improvements

## 2.1.0 (2023-09-01)

- [eaecba5](https://github.com/craigahobbs/markdown-up/commit/eaecba5) - bare-script 2.1

## 2.0.2 (2023-08-07)

- [32a2a4d](https://github.com/craigahobbs/markdown-up/commit/32a2a4d) - rename calc-script to bare-script

## 2.0.1 (2023-08-03)

- [5ee0286](https://github.com/craigahobbs/markdown-up/commit/5ee0286) - fix debug logging

## 2.0.0 (2023-08-02)

- [362b527](https://github.com/craigahobbs/markdown-up/commit/362b527) - cleanup script library function prefixes

- [b1ab490](https://github.com/craigahobbs/markdown-up/commit/b1ab490) - calc-script 2.0

## 1.9.1 (2023-05-23)

- [57a507e](https://github.com/craigahobbs/markdown-up/commit/57a507e) - run tests with node --test

## 1.9.0 (2023-05-03)

- [1c366cd](https://github.com/craigahobbs/markdown-up/commit/1c366cd) - markdown-model 1.8

## 1.8.11 (2023-03-02)

- [5ab633b](https://github.com/craigahobbs/markdown-up/commit/5ab633b) - calc-script 1.4

- [73635a1](https://github.com/craigahobbs/markdown-up/commit/73635a1) - allow null element callback in elementModelRender function

## 1.8.10 (2023-02-16)

- [6eede13](https://github.com/craigahobbs/markdown-up/commit/6eede13) - reduce object creation in addCalculatedField, filterData, and joinData

- [8bd9256](https://github.com/craigahobbs/markdown-up/commit/8bd9256) - add drawPathRect function

- [043675e](https://github.com/craigahobbs/markdown-up/commit/043675e) - use jsonStringifySortKeys

- [2c278b0](https://github.com/craigahobbs/markdown-up/commit/2c278b0) - elementModelRender function can pass data to event handler

- [e0ba80b](https://github.com/craigahobbs/markdown-up/commit/e0ba80b) - fix runtime functions with dataCalculatedField, dataFilter, and dataJoin

- [e0d52b8](https://github.com/craigahobbs/markdown-up/commit/e0d52b8) - dataCalculatedField expressions have access to global variables

- [25f42ff](https://github.com/craigahobbs/markdown-up/commit/25f42ff) - fix uncaught callback exception issues

## 1.8.9 (2023-01-17)

- [c669ac8](https://github.com/craigahobbs/markdown-up/commit/c669ac8) - add pointer cursor to on-click svg elements

- [c54d0da](https://github.com/craigahobbs/markdown-up/commit/c54d0da) - fix async callback issues

- [1acc8e5](https://github.com/craigahobbs/markdown-up/commit/1acc8e5) - add setDocumentReset function, remove documentReset function

## 1.8.8 (2022-12-15)

- [0b0eefe](https://github.com/craigahobbs/markdown-up/commit/0b0eefe) - improve debug logging

- [abdf397](https://github.com/craigahobbs/markdown-up/commit/abdf397) - set style variables prior to calling main

## 1.8.7 (2022-11-23)

- [0355284](https://github.com/craigahobbs/markdown-up/commit/0355284) - markdown-model 1.7

- [2bb8550](https://github.com/craigahobbs/markdown-up/commit/2bb8550) - fix markdownPrint with invalid markdown line

## 1.8.6 (2022-10-28)

- [f8890b4](https://github.com/craigahobbs/markdown-up/commit/f8890b4) - add globals application option

## 1.8.5 (2022-10-28)

- [56cf288](https://github.com/craigahobbs/markdown-up/commit/56cf288) - add schemaElements function

## 1.8.4 (2022-10-27)

- [f7a74b2](https://github.com/craigahobbs/markdown-up/commit/f7a74b2) - add dark mode

## 1.8.3 (2022-10-20)

- [d0e7716](https://github.com/craigahobbs/markdown-up/commit/d0e7716) - menu improvements

- [6616878](https://github.com/craigahobbs/markdown-up/commit/6616878) - fix lineHeight hash param type, handle application variable hash argument parsing and evaluation errors

## 1.8.2 (2022-09-24)

- [4f563c6](https://github.com/craigahobbs/markdown-up/commit/4f563c6) - add dataTop function

## 1.8.1 (2022-09-21)

- [6ce5fd7](https://github.com/craigahobbs/markdown-up/commit/6ce5fd7) - show calcscript lint warnings in debug mode

## 1.8.0 (2022-09-20)

- [142cf4f](https://github.com/craigahobbs/markdown-up/commit/142cf4f) - update readme - add "Dynamic Markdown Applications" section

## 1.7.5 (2022-08-17)

- [5b8bbde](https://github.com/craigahobbs/markdown-up/commit/5b8bbde) - move app stub to extra

- [b322654](https://github.com/craigahobbs/markdown-up/commit/b322654) - factor script library functions to scriptLibrary.js

- [73e9833](https://github.com/craigahobbs/markdown-up/commit/73e9833) - release markdown-script

## 1.7.4 (2022-07-22)

- [a46ecae](https://github.com/craigahobbs/markdown-up/commit/a46ecae) - update readme

## 1.7.2 (2022-05-18)

- [bb7daec](https://github.com/craigahobbs/markdown-up/commit/bb7daec) - eliminate element-app

- [482c653](https://github.com/craigahobbs/markdown-up/commit/482c653) - use markdownElementsAsync

- [3b2eda7](https://github.com/craigahobbs/markdown-up/commit/3b2eda7) - allow empty url arg, add markdownParse

## 1.7.1 (2022-05-09)

- [3ccb8b8](https://github.com/craigahobbs/markdown-up/commit/3ccb8b8) - schema-markdown-doc 1.4

## 2022-05-06 (1.7.0)

- [38dea3c](https://github.com/craigahobbs/markdown-up/commit/38dea3c) - integrate markdown-charts

## 1.6.0 (2022-02-16)

- [ec26a62](https://github.com/craigahobbs/markdown-up/commit/ec26a62) - update markdown-model

- [d5716ef](https://github.com/craigahobbs/markdown-up/commit/d5716ef) - markdown-model 1.4

## 1.5.1 (2021-12-26)

- [edacf2e](https://github.com/craigahobbs/markdown-up/commit/edacf2e) - move show-markdown menu button to top

- [ee83ad5](https://github.com/craigahobbs/markdown-up/commit/ee83ad5) - fix drawing integration test

- [7516a5f](https://github.com/craigahobbs/markdown-up/commit/7516a5f) - add drawing code block

## 1.5.0 (2021-12-09)

- [96a252f](https://github.com/craigahobbs/markdown-up/commit/96a252f) - integrate markdown-charts

## 1.4.0 (2021-12-02)

- [ee6a43f](https://github.com/craigahobbs/markdown-up/commit/ee6a43f) - element-app 1.1, markdown-model 1.3, schema-markdown 1.1, schema-markdown-doc 1.2

## 1.3.2 (2021-12-02)

- [0a632f6](https://github.com/craigahobbs/markdown-up/commit/0a632f6) - schema-markdown-doc 1.1

## 1.3.1 (2021-12-01)

- [2b2a7f7](https://github.com/craigahobbs/markdown-up/commit/2b2a7f7) - updates from javascript-template

## 1.3.0 (2021-12-01)

- [1231306](https://github.com/craigahobbs/markdown-up/commit/1231306) - use element-app

## 1.2.0 (2021-11-29)

- [c39af57](https://github.com/craigahobbs/markdown-up/commit/c39af57) - markdown-model 1.2.0

## 1.1.0 (2021-10-05)

- [1449b4d](https://github.com/craigahobbs/markdown-up/commit/1449b4d) - add application menu

## 1.0.10 (2021-09-30)

- [4b6783f](https://github.com/craigahobbs/markdown-up/commit/4b6783f) - - Add title and description tags - Make index.html style and script references relative - Add separate application stub and host in "static" directory

## 1.0.9 (2021-09-17)

- [90e38c5](https://github.com/craigahobbs/markdown-app/commit/90e38c5) - add markdownElements hashPrefix option

## 1.0.8 (2021-09-17)

- [17962c8](https://github.com/craigahobbs/markdown-app/commit/17962c8) - update markdown-model

## 1.0.7 (2021-09-17)

- [4df1364](https://github.com/craigahobbs/markdown-app/commit/4df1364) - markdown-model 1.1

## 1.0.6 (2021-09-09)

- [096a433](https://github.com/craigahobbs/markdown-app/commit/096a433) - fix package keywords

## 1.0.5 (2021-09-01)

- [fff9bd8](https://github.com/craigahobbs/markdown-app/commit/fff9bd8) - schema-markdown-doc 1.0

## 1.0.4 (2021-08-31)

- [a4c14aa](https://github.com/craigahobbs/markdown-app/commit/a4c14aa) - markdown-model 1.0

## 1.0.3 (2021-08-31)

- [da9d82e](https://github.com/craigahobbs/markdown-up/commit/da9d82e) - element-model 1.0

## 1.0.2 (2021-08-24)

- [6e8bda5](https://github.com/craigahobbs/markdown-app/commit/6e8bda5) - updates from javascript-template

## 1.0.1 (2021-07-19)

- [33f4bb6](https://github.com/craigahobbs/markdown-app/commit/33f4bb6) - update readme

## 1.0.0 (2021-07-19)

- [39bde46](https://github.com/craigahobbs/markdown-app/commit/39bde46) - update readme

## 0.9.9 (2021-07-07)

- [6f76772](https://github.com/craigahobbs/markdown-app/commit/6f76772) - updates from javascript-app template

## 0.9.8 (2021-07-07)

- [afcf3b8](https://github.com/craigahobbs/markdown-app/commit/afcf3b8) - updates from javascript-app template

## 0.9.7 (2021-06-27)

- [d0dd823](https://github.com/craigahobbs/markdown-app/commit/d0dd823) - updates from javascript-app template

## 0.9.6 (2021-06-17)

- [a7b16c1](https://github.com/craigahobbs/markdown-app/commit/a7b16c1) - updates from javascript-app template

## 0.9.5 (2021-06-16)

- [7619826](https://github.com/craigahobbs/markdown-app/commit/7619826) - update to schema-markdown 1.0

## 0.9.4 (2021-06-14)

- [d14f944](https://github.com/craigahobbs/markdown-app/commit/d14f944) - add schema-markdown-doc dependency

## 0.9.3 (2021-06-14)

- [d40beb4](https://github.com/craigahobbs/markdown-app/commit/d40beb4) - simplify error logic

## 0.9.2 (2021-06-14)

- [8b670a4](https://github.com/craigahobbs/markdown-app/commit/8b670a4) - rename markdownApp.js to app.js

## 0.9.1 (2021-06-13)

- [1987ca9](https://github.com/craigahobbs/markdown-app/commit/1987ca9) - 100% unit test coverage

- [a742df1](https://github.com/craigahobbs/markdown-app/commit/a742df1) - simplify app flow

## 2021-06-13

- [815933c](https://github.com/craigahobbs/markdown-up/commit/815933c) - initial release
