#!/bin/bash
# Build a private, file-backed Homebrew tap from the local checkout.
set -euo pipefail
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8 LC_CTYPE=en_US.UTF-8
cd "$(dirname "$0")"
base="$HOME/.local/share/loquat"
tap="$base/homebrew-local"
version=0.7.1
mkdir -p "$tap/Formula"
archive="$base/loquat-$version.tar.gz"
python="$(brew --prefix)/opt/python@3.13/bin/python3.13"
if [ ! -x "$python" ]; then brew install python@3.13; fi
stage=$(mktemp -d)
"$python" -I -m pip download --disable-pip-version-check --only-binary=:all: --dest "$stage/wheels" "pycryptodomex==3.24.2"
COPYFILE_DISABLE=1 tar -czf "$archive" loquat.py LICENSE README.md docs extension/manifest.json extension/*.js extension/popup.html extension/popup.css -C "$stage" wheels
sha=$(shasum -a 256 "$archive" | cut -d' ' -f1)
url=$(python3 -c 'from pathlib import Path; import sys; print(Path(sys.argv[1]).resolve().as_uri())' "$archive")
cat > "$tap/Formula/loquat.rb" <<RUBY
class Loquat < Formula
  desc "Local backup and recovery for AI conversations and agent sessions"
  url "$url"
  version "$version"
  sha256 "$sha"
  license "MIT"

  depends_on "python@3.13"

  def install
    python = Formula["python@3.13"].opt_bin/"python3.13"
    system python, "-m", "venv", libexec/"runtime"
    system libexec/"runtime/bin/python", "-m", "pip", "install", "--no-index", "--find-links=wheels", "pycryptodomex==3.24.2"
    libexec.install "loquat.py", "extension"
    (bin/"loquat").write <<~SCRIPT
      #!/bin/sh
      exec "#{libexec}/runtime/bin/python" -I "#{libexec}/loquat.py" "\$@"
    SCRIPT
  end

  test do
    ENV["LOQUAT_KEY_DIR"] = (testpath/"keys").to_s
    (testpath/".loquat/inbox/note.md").write "Prefer metric units."
    system bin/"loquat", "backup", "--local-only"
    system bin/"loquat", "verify"
    system bin/"loquat", "restore", testpath/"out"
    assert_equal "Prefer metric units.", (testpath/"out/inbox/note.md").read
  end
end
RUBY
git -C "$tap" init -q
git -C "$tap" add Formula/loquat.rb
if ! git -C "$tap" diff --cached --quiet; then
  git -C "$tap" -c user.name=Loquat -c user.email=loquat@localhost commit -qm "Local Loquat $version"
fi
export HOMEBREW_NO_INSTALLED_DEPENDENTS_CHECK=1 HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1 HOMEBREW_NO_ANALYTICS=1
if brew tap | grep -qx loquat/local; then
  repo=$(brew --repo loquat/local)
  if [ "$(git -C "$repo" remote get-url origin)" != "file://$tap" ]; then
    echo "loquat/local already points to another tap." >&2
    exit 1
  fi
  git -C "$repo" pull --ff-only
else
  if brew command trust >/dev/null 2>&1; then brew trust --formula loquat/local/loquat; fi
  brew tap loquat/local "file://$tap"
fi
if brew list --formula loquat >/dev/null 2>&1; then
  if brew list --versions loquat | grep -qw "$version"; then
    brew reinstall loquat/local/loquat
  else
    brew upgrade loquat/local/loquat
  fi
else
  brew install loquat
fi
