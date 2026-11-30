# Tab Render: one entry point for checks and builds.
# Needs bash, python3, zip and Firefox. No Node: AMO's linter (web-ext) runs in CI only.

.PHONY: check lint test e2e build libs outdated clean

check: lint test e2e build   ## everything CI runs

lint:                        ## manifest, languages list, repo rules
	python3 scripts/lint.py

test:                        ## core.js unit tests in headless Firefox
	python3 scripts/test.py unit

e2e:                         ## the real add-on in headless Firefox
	python3 scripts/test.py e2e

build:                       ## dist/tab-render-<version>.zip
	scripts/build.sh

libs:                        ## re-download vendored libraries
	scripts/update-libs.sh

outdated:                    ## vendored libraries and CI tools with a newer version on npm
	python3 scripts/outdated.py

clean:
	rm -rf dist
