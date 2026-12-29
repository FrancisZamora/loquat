# Development

## Run from source

Use Python 3.10+ on macOS or Linux. The browser extension requires Chrome or Chromium 120+.

```sh
git clone https://github.com/FrancisZamora/loquat.git
cd loquat
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python loquat.py --help
```

Use `.venv/bin/python loquat.py` in place of `loquat` in the documentation. Keep the environment installed while using scheduled backups or the browser bridge.

## Tests

[CI](https://github.com/FrancisZamora/loquat/actions/workflows/ci.yml) checks the CLI on Linux, Windows x64 and both Mac architectures and tests the extension in Chromium with synthetic provider pages. No provider account is required. Live site layouts may differ.

From the [source checkout](#run-from-source), run the Python suite first. The browser test also requires Node.js and npm.

```sh
source .venv/bin/activate
python -m unittest discover -v

npm install --no-save --ignore-scripts playwright-core@1.66.1
./node_modules/.bin/playwright-core install chromium
node browser_test.cjs
```

## Build a private Homebrew tap

Run `./install-local.sh` from the unpacked source directory on a Mac with Homebrew, Python 3 and Git. The installer builds a local source archive and a file-backed Git tap under ~/.local/share/loquat, registers loquat/local and runs `brew install loquat`. No repository is published. Keep that directory for reinstalls. The installer downloads binary dependencies from PyPI and builds a private Python 3.13 environment in the formula. You can also use `python3 loquat.py` in place of `loquat` after installing the requirements.
