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


# Include javascript-build
USE_JSDOM := 1
include Makefile.base


# The maintainer's own packages are exempt from the minimum release age
RELEASE_AGE_EXCLUDE := bare-script element-model picovox


clean:
	rm -rf Makefile.base jsdoc.json


help:
	@echo '            [app|icons|run|tarball]'


.PHONY: app icons run tarball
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


# The icon's PNGs (static/*.png - the favicon's fallback and the home screen's), rendered from static/icon.svg by
# headless Chrome (CHROME) - after changing the icon. The home screen's is a full square (the system rounds it).
CHROME ?= /Applications/Google Chrome.app/Contents/MacOS/Google Chrome
ICON_RENDERS := favicon-32:32:transparent apple-touch-icon:180:%23005090

icons:
	rm -rf build/icons
	mkdir -p build/icons
	cp static/icon.svg build/icons/
	for RENDER in $(ICON_RENDERS); do \
		NAME=`echo $$RENDER | cut -d: -f1`; SIZE=`echo $$RENDER | cut -d: -f2`; \
		BACKGROUND=`echo $$RENDER | cut -d: -f3 | sed 's/%23/#/'`; \
		printf '<!doctype html><html style="margin:0;background:%s"><body style="margin:0"><img src="icon.svg" style="width:%spx;height:%spx;display:block"></body></html>' \
			"$$BACKGROUND" $$SIZE $$SIZE > build/icons/$$NAME.html; \
		"$(CHROME)" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=$$SIZE,$$SIZE \
			--default-background-color=00000000 --screenshot=static/$$NAME.png "file://$(CURDIR)/build/icons/$$NAME.html"; \
	done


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
