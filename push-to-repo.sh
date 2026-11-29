#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <REMOTE_GIT_URL> [BRANCH_NAME]"
  echo "Example: $0 https://github.com/your-org/bingo-et.git main"
  exit 1
fi

REMOTE_URL="$1"
BRANCH="${2:-main}"

if [ ! -d ".git" ]; then
  git init
fi

git add .
if git diff --cached --quiet; then
  echo "No staged changes to commit."
else
  git commit -m "Update BINGO ET unified repository (smart icon, anytime/phone-server, platform)"
fi

git branch -M "$BRANCH"
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
fi

echo "Pushing to $REMOTE_URL on branch $BRANCH..."
git push -u origin "$BRANCH"
echo "Done."
