# markdown-up

[![npm](https://img.shields.io/npm/v/markdown-up)](https://www.npmjs.com/package/markdown-up)
[![GitHub](https://img.shields.io/github/license/craigahobbs/markdown-up)](https://github.com/craigahobbs/markdown-up/blob/main/LICENSE)
[![Responsible Maintenance](https://craigahobbs.github.io/responsible-maintenance/badge.svg)](https://craigahobbs.github.io/responsible-maintenance/)

MarkdownUp is a Markdown viewer. This is the MarkdownUp frontend application.

To view a Markdown file, open the [MarkdownUp application](https://craigahobbs.github.io/markdown-up/)
and click its menu button (☰) at the top right - there's nothing to install, and it works offline.


## Links

- [MarkdownUp Application](https://craigahobbs.github.io/markdown-up/)
- [Source code](https://github.com/craigahobbs/markdown-up)


## View Local Markdown Files

To view local Markdown files, use the
[MarkdownUp backend application](https://github.com/craigahobbs/markdown-up-py#readme)
from a terminal prompt:

~~~
pip install markdown-up
markdown-up
~~~


## Host Markdown Web Pages

To host a Markdown resource, add the MarkdownUp application HTML stub to the directory containing
your Markdown files:

~~~ html
<!DOCTYPE html>
<html lang="en">
    <head>
        <title>MarkdownUp</title>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <link rel="icon" href="https://craigahobbs.github.io/markdown-up/icon.svg" type="image/svg+xml">
        <link rel="icon" href="https://craigahobbs.github.io/markdown-up/favicon-32.png" sizes="32x32" type="image/png">
        <link rel="apple-touch-icon" href="https://craigahobbs.github.io/markdown-up/apple-touch-icon.png">
        <link rel="stylesheet" href="https://craigahobbs.github.io/markdown-up/app.css">
        <link rel="preload" href="https://craigahobbs.github.io/markdown-up/bare-script/static/markdown.css" as="style">
        <link rel="modulepreload" href="https://craigahobbs.github.io/markdown-up/lib/appImports.js" as="script">
    </head>
    <script type="module">
        import {MarkdownUp} from 'https://craigahobbs.github.io/markdown-up/lib/appImports.js';
        const app = new MarkdownUp(window);
        app.run();
    </script>
</html>
~~~

To test your Markdown page, start a local static web server:

~~~
python3 -m http.server
~~~

By default, MarkdownUp fetches the "README.md" resource. To change the default resource, update the
application stub file, index.html. For example:

~~~ html
<!DOCTYPE html>
<html lang="en">
    <head>
        <title>MarkdownUp</title>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <link rel="icon" href="https://craigahobbs.github.io/markdown-up/icon.svg" type="image/svg+xml">
        <link rel="icon" href="https://craigahobbs.github.io/markdown-up/favicon-32.png" sizes="32x32" type="image/png">
        <link rel="apple-touch-icon" href="https://craigahobbs.github.io/markdown-up/apple-touch-icon.png">
        <link rel="stylesheet" href="https://craigahobbs.github.io/markdown-up/app.css">
        <link rel="preload" href="https://craigahobbs.github.io/markdown-up/bare-script/static/markdown.css" as="style">
        <link rel="modulepreload" href="https://craigahobbs.github.io/markdown-up/lib/appImports.js" as="script">
    </head>
    <script type="module">
        import {MarkdownUp} from 'https://craigahobbs.github.io/markdown-up/lib/appImports.js';
        const app = new MarkdownUp(window, {'url': 'other.md'});
        app.run();
    </script>
</html>
~~~

To view a different Markdown resource, set the application's "url" hash parameter (i.e.,
"http://127.0.0.1:8000#url=other.md").

A Markdown resource's scripts run with the page's origin access (e.g., they can fetch same-origin
resources and read local storage). For this reason, the "url" hash parameter only allows same-origin
resource URLs by default. To change this, set the application's "hashURL" option to one of the
following:

- `'sameOrigin'` - only same-origin resource URLs are allowed (the default)

- `'any'` - any resource URL is allowed. Only use this on an origin where there is nothing to protect -
  the option applies to the page, but a script's access applies to the page's entire origin.

- `'none'` - the "url" hash parameter is not allowed

~~~ javascript
const app = new MarkdownUp(window, {'hashURL': 'none'});
~~~


## The Files and Offline Options

The MarkdownUp application's own page sets two options that a page you host doesn't have unless you
set them.

With the "files" option, the menu has "Open file…", "Paste", and "Files", and a file dropped on the
window is opened - MarkdownUp shows Markdown files from the user's computer, files that aren't on
the page's server (for example, a file in another folder while the MarkdownUp backend application
serves your project). "Paste" is in the menu on an https or localhost page, where the browser lets a
page read the clipboard.

~~~ javascript
const app = new MarkdownUp(window, {'files': true});
~~~

MarkdownUp keeps a copy of the last 50 files (in the browser's storage), so a file you've changed
since you opened it shows its old text - open it again to show the new text (it replaces the copy
with the same file name and title). Files that share a name, like each folder's "README.md", are
kept apart by their titles - the browser doesn't tell a page a file's folder, so two files with the
same name and the same title are one file to MarkdownUp, and the one opened last is the one kept.
Markdown you paste replaces the pasted Markdown with the same title. A file's relative links and
images don't work, since its folder isn't on the page's server. Like a resource's, a file's scripts
run with the page's origin access.

The "offline" option is the URL of a service worker that stores the application's files, so that the
page runs offline. It's how the MarkdownUp application's page works - its service worker and the list
of its files are part of that page's site (see "static/sw.js" in the source code), not of the
application stub above, so a page you host from the stub doesn't run offline.

~~~ javascript
const app = new MarkdownUp(window, {'offline': 'sw.js'});
~~~


## MarkdownUp Applications

MarkdownUp applications are Markdown files that contain code. Add a `markdown-script` fenced code
block of [BareScript](https://craigahobbs.github.io/bare-script/language/) to any Markdown file, and
when MarkdownUp renders the file, it runs the script and renders its output in place of the code
block. You can learn more from the
[MarkdownUp backend application's README](https://craigahobbs.github.io/markdown-up-py/#markdownup-applications).


## Contents

To see the page's sections, click "Contents" in the MarkdownUp menu in the upper-right of the page.
The contents drawer lists the page's top-level headers - the same sections that reading aloud skips
by. Click a section to go to it, or click its play button to read the page aloud from there - the
section being read has a pause button instead, which pauses and resumes like the playback bar's. The
drawer marks the section you've scrolled to and, while the page is read aloud, the section being
read. In wide windows, the drawer stays open beside the page; in narrow windows, it opens over the
page and closes when you pick a section. The menu shows "Contents" when the page has sections.

Whether the drawer is open is remembered for the page's directory (a site's pages, or a local
folder's), so it's the same as you move between its pages and when you come back. For a site whose
pages are best read with their sections at hand (for example, a book), set the application's
"contents" option - the drawer is open by default in wide windows, until you close it.

~~~ javascript
const app = new MarkdownUp(window, {'contents': true});
~~~

For MarkdownUp applications, `windowWidth` is the width of the page beside the open drawer, and an
application's window resize handler (`windowSetResize`) is called when the drawer opens or closes
beside the page.


## Read Aloud

MarkdownUp reads pages aloud with [PicoVox](https://github.com/craigahobbs/picovox#readme) speech
synthesis, which runs entirely in the browser. To read the page aloud, click "Read aloud" in the
MarkdownUp menu in the upper-right of the page. The voice playback bar appears at the bottom of the
window, with play/pause, previous and next sentence, rewind, skip back and forward by section (the
page's top-level headers), voice, and speaking rate controls. Rewind and skip also scroll the page to
where the playback moves to - the top of the page or the section's header. Code blocks, images, and
controls are not read. PicoVox speaks English text, and it is loaded when it is first used.

The sentence being read is highlighted, and the page follows it - as the highlighted sentence nears
the bottom of the window, the page scrolls it up. If you scroll away from the highlighted sentence,
the page stays where you scrolled.

MarkdownUp remembers where you were reading the last 50 pages you read aloud (in the browser's local
storage). Clicking "Read aloud" again resumes there; rewind, or close the playback bar, to read from
the start. A page you've edited resumes at the same sentence, if it's still there - otherwise, at the
start of its section.

For a site that's best read aloud (for example, a book), set the application's "readAloud" option -
each page shows the voice playback bar, paused at the page's saved place (or at its start), and the
page scrolls to the highlighted sentence there. Click play to start reading. Close the bar to read
without it. Like the contents drawer, the bar is remembered for the page's directory - once you've
read a page aloud, its directory's pages show the bar, paused, until you close it (with or without
the option). The "voice" option sets the default voice (a
[PicoVox voice](https://github.com/craigahobbs/picovox#readme) key) - the voice you choose on the
playback bar overrides it.

~~~ javascript
const app = new MarkdownUp(window, {'readAloud': true, 'voice': 'robert'});
~~~

The page read aloud plays as the browser's media, so it plays on while the page is in the background
or the screen is locked, and the operating system's media controls - the lock screen's, the keyboard's
media keys, a headset's buttons - are the playback's: play and pause, the previous and next track
(skip back and forward by section), seek backward and forward (the previous and next sentence), and
the position (an estimate of the playback's time). They show the section being read and the page's
title.

On an iPhone or iPad, a playback that's been paused for more than about ten seconds with the screen
locked starts playing again when the device is unlocked, not when the lock screen's play is pressed -
iOS suspends the paused page. In a Safari private tab, the playback pauses when the screen locks, and
the lock screen has no media controls.

To diagnose what a browser does with the playback where there are no developer tools (a phone's lock
screen, say), set the application's "voiceTrace" option. The voice trace shows the last events of the
voice playback and its audio (and the page's visibility and the media controls' actions), most recent
first, beginning with the builds of the application's files as the browser has them. Its "Copy" button
copies it, and it's kept as the page is reloaded, until its "Clear" button is clicked.

~~~ javascript
const app = new MarkdownUp(window, {'voiceTrace': true});
~~~

MarkdownUp applications read their own Markdown text aloud with the `voiceSpeak`, `voiceSetText`,
`voiceState`, and `voiceClose` functions. An application positions the voice playback bar by
rendering an element with the ID "markdownUpVoice" - the bar is rendered in that element. An
application's voice playback is the browser's media too - the media controls show the page's title.

Applications also say lines of text aloud with the `voiceSay` function - each in a voice and a
speaking style, over any other lines, with no voice playback bar (for example, a film's dialogue).
`voiceLoad` loads the speech synthesizer ahead of the first line, and `voiceReady` tests whether the
browser has let the page's audio start (it may not until the user interacts with the page).


## Debug Mode

Debug mode logs the script runtime duration and runs the BareScript linter, which performs static
code analysis on your code and reports warnings for any issues found.

To turn on debug mode, click "Debug" in the MarkdownUp menu in the upper-right of the page.


## Development

This package is developed using [javascript-build](https://github.com/craigahobbs/javascript-build#readme).
