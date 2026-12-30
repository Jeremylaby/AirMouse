#!/usr/bin/env bash
# Prints the app version 1.x.y, counted from PRs merged to main that change mobile/ (docs excluded):
# x = PRs from AM-* branches, y = other PRs since the last AM-* one.
set -euo pipefail

gh pr list --state merged --base main --limit 1000 --json headRefName,mergedAt,files | jq -r '
  def changes_app: any(.files[].path; startswith("mobile/") and (endswith(".md") | not));
  map(select(changes_app))
  | sort_by(.mergedAt)
  | reduce .[] as $pr ({x: 0, y: 0};
      if $pr.headRefName | startswith("AM-") then {x: (.x + 1), y: 0} else .y += 1 end)
  | "1.\(.x).\(.y)"
'
