#!/bin/bash
# Read the encrypted vault on demand. No plaintext export is created.
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export LESSHISTFILE=-
export LESSSECURE=1
while true; do
  printf '\nSaved conversations\n\n'
  loquat chats
  printf '\nEnter a chat ID to read, or press Return to exit.\n> '
  read -r key || exit 0
  [[ -n "$key" ]] || exit 0
  if [[ "$key" =~ ^[a-f0-9]{4,10}$ ]]; then
    loquat chat "$key" | less -FX || true
  fi
done
