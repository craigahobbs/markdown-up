# Licensed under the MIT License
# https://github.com/craigahobbs/markdown-up/blob/main/LICENSE


# Download javascript-build
JAVASCRIPT_BUILD_DIR ?= ../javascript-build
define WGET
ifeq '$$(wildcard $(notdir $(1)))' ''
$$(info Downloading $(notdir $(1)))
$$(shell [ -f $(JAVASCRIPT_BUILD_DIR)/$(notdir $(1)) ] && cp $(JAVASCRIPT_BUILD_DIR)/$(notdir $(1)) . || $(call WGET_CMD, $(1)))
endif
endef
WGET_CMD = if command -v wget >/dev/null 2>&1; then wget -q -c $(1); else curl -f -Os $(1); fi
$(eval $(call WGET, https://craigahobbs.github.io/javascript-build/Makefile.base))
$(eval $(call WGET, https://craigahobbs.github.io/javascript-build/jsdoc.json))


# Set gh-pages source
GHPAGES_SRC := build/app/

# The icon's PNGs (make icons)
USE_ICONS := 1


# Include javascript-build
USE_JSDOM := 1
include Makefile.base


# The service worker is linted and covered, too
LINT_ARGS := $(LINT_ARGS) static/
COVER_ARGS := $(COVER_ARGS) --test-coverage-include='static/**'


clean:
	rm -rf Makefile.base jsdoc.json


help:
	@echo '            [app|run|tarball]'


.PHONY: app run tarball
run: app
	python3 -m http.server --directory build/app


commit: app
app: doc tarball build/markdown.css
	rm -rf build/app/
	mkdir -p build/app/

    # Copy dependencies
	cp -R \
		README.md \
		static/* \
		lib \
		node_modules/bare-script \
		node_modules/element-model \
		node_modules/picovox \
		build/doc \
		build/markdown-up.tar.gz \
		build/app/
	mkdir -p build/app/bare-script/static
	cp build/markdown.css build/app/bare-script/static

    # Fix imports
	for FILE in `find build/app/*/lib -name '*.js'`; do \
		sed -E -e "s/^import '([^\.])/import '..\/..\/\1/" -e "s/ from '([^\.])/ from '..\/..\/\1/" \
			-e "s/import\('([^\.])/import('..\/..\/\1/" $$FILE > $$FILE.tmp && \
		mv $$FILE.tmp $$FILE; \
	done
	for FILE in `find build/app/* -name '*.js'`; do \
		sed -E -e "s/^import '([^\.])/import '..\/\1/" -e "s/ from '([^\.])/ from '..\/\1/" \
			-e "s/import\('([^\.])/import('..\/\1/" $$FILE > $$FILE.tmp && \
		mv $$FILE.tmp $$FILE; \
	done

    # The service worker's files - what the application loads: its files, and its packages' libraries (not their
    # documentation, nor the application's, nor the tarball) - and its version, their checksum. A deploy that changes a
    # file is a new version, which a browser installs.
	cd build/app && \
		FILES=`find . -type f ! -name sw.js | sed 's|^\./||' | \
			grep -v -E '^(doc/.*|markdown-up\.tar\.gz|[^/]+/(LICENSE|README\.md|SKILL\.md|package\.json|bin/.*))$$' | sort` && \
		echo "$$FILES" | awk 'BEGIN { printf "[" } { printf "%s\"%s\"", (NR > 1 ? ", " : ""), $$0 } END { print "]" }' \
			> precache.json && \
		VERSION=`cat $$FILES | cksum | cut -d ' ' -f 1` && \
		sed -e "s/^const version = 'development';$$/const version = '$$VERSION';/" sw.js > sw.js.tmp && \
		mv sw.js.tmp sw.js && \
		grep -q "^const version = '$$VERSION';$$" sw.js


tarball: build/npm.build build/markdown.css
	rm -rf build/markdown-up
	mkdir -p build/markdown-up

    # Statics
	date -I > build/markdown-up/VERSION.txt
	cp static/*.css build/markdown-up

    # Application
	cp -R lib build/markdown-up

    # bare-script
	mkdir -p build/markdown-up/bare-script
	cp -R node_modules/bare-script/lib build/markdown-up/bare-script
	rm -rf build/markdown-up/bare-script/lib/bare.js
	rm -rf build/markdown-up/bare-script/lib/optionsNode.js
	mkdir -p build/markdown-up/bare-script/static
	cp build/markdown.css build/markdown-up/bare-script/static

    # element-model
	mkdir -p build/markdown-up/element-model
	cp -R node_modules/element-model/lib build/markdown-up/element-model

    # picovox
	mkdir -p build/markdown-up/picovox
	cp -R node_modules/picovox/lib build/markdown-up/picovox

    # Fix imports
	for FILE in `find build/markdown-up/*/lib -name '*.js'`; do \
		sed -E -e "s/^import '([^\.])/import '..\/..\/\1/" -e "s/ from '([^\.])/ from '..\/..\/\1/" \
			-e "s/import\('([^\.])/import('..\/..\/\1/" $$FILE > $$FILE.tmp && \
		mv $$FILE.tmp $$FILE; \
	done
	for FILE in `find build/markdown-up/* -name '*.js'`; do \
		sed -E -e "s/^import '([^\.])/import '..\/\1/" -e "s/ from '([^\.])/ from '..\/\1/" \
			-e "s/import\('([^\.])/import('..\/\1/" $$FILE > $$FILE.tmp && \
		mv $$FILE.tmp $$FILE; \
	done

    # Normalize the tarball file permissions
	find build/markdown-up -type f -exec chmod 644 {} \;

    # Create the tarball
	rm -f build/markdown-up.tar.gz
	if [ "`uname -s`" = 'Darwin' ]; then \
		cd build && find markdown-up -type f -print0 | sort -z | \
			tar --null --no-mac-metadata --files-from=- --owner=0 --group=0 --numeric-owner -czvf markdown-up.tar.gz; \
	else \
		cd build && find markdown-up -type f -print0 | sort -z | \
			tar --null --files-from=- --owner=0 --group=0 --numeric-owner -czvf markdown-up.tar.gz; \
	fi


BARESCRIPT_STATIC_DIR := ../bare-script/static
build/markdown.css:
	mkdir -p $(dir $@)
	[ -f $(BARESCRIPT_STATIC_DIR)/$(notdir $@) ] && \
		(cp $(BARESCRIPT_STATIC_DIR)/$(notdir $@) $(dir $@)) || \
		(cd $(dir $@) && $(call WGET_CMD, https://craigahobbs.github.io/bare-script/markdown.css))


gh-pages:
    # Revert the tarball unless its contents have changed
	rm -rf build/markdown-up.orig
	mkdir build/markdown-up.orig
	cd ../$(notdir $(CURDIR)).gh-pages && git restore markdown-up.tar.gz
	tar -xvf ../$(notdir $(CURDIR)).gh-pages/markdown-up.tar.gz -C build/markdown-up.orig
	if ! diff -r --exclude=VERSION.txt build/markdown-up build/markdown-up.orig/markdown-up >/dev/null; then \
		cp build/markdown-up.tar.gz ../$(notdir $(CURDIR)).gh-pages/markdown-up.tar.gz; \
	fi
