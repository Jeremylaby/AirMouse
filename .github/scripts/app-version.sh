#!/usr/bin/env bash
# Prints the app version, which is the latest mobile-v* tag.
# With --bump <commit> it first tags a commit merged to main with the next version,
# when its PR has the version:minor or version:patch label.
set -euo pipefail

version_tags() {
  gh api --paginate 'repos/{owner}/{repo}/git/matching-refs/tags/mobile-v' \
    --jq '.[] | "\(.ref | ltrimstr("refs/tags/mobile-v")) \(.object.sha)"' |
    { grep -E '^[0-9]+\.[0-9]+\.[0-9]+ ' || true; } | sort -V
}

next_version() {
  local major minor patch
  IFS=. read -r major minor patch <<< "$1"
  case " $2 " in
    *" version:minor "*) echo "$major.$((minor + 1)).0" ;;
    *" version:patch "*) echo "$major.$minor.$((patch + 1))" ;;
    *) echo "$1" ;;
  esac
}

tags="$(version_tags)"
version="$(tail -n 1 <<< "$tags" | cut -d ' ' -f 1)"
if [ -z "$version" ]; then
  echo "No mobile-v* tag found" >&2
  exit 1
fi

if [ "${1:-}" = "--bump" ]; then
  commit="$2"
  # Already tagged when the workflow is run again
  tagged="$(grep -F " $commit" <<< "$tags" | tail -n 1 | cut -d ' ' -f 1 || true)"
  if [ -n "$tagged" ]; then
    version="$tagged"
  else
    labels="$(gh api "repos/{owner}/{repo}/commits/$commit/pulls" \
      --jq '[.[] | select(.merged_at and .base.ref == "main") | .labels[].name] | join(" ")')"
    next="$(next_version "$version" "$labels")"
    if [ "$next" != "$version" ]; then
      gh api 'repos/{owner}/{repo}/git/refs' -f "ref=refs/tags/mobile-v$next" -f "sha=$commit" > /dev/null
      version="$next"
    fi
  fi
fi

echo "$version"
