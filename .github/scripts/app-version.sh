#!/usr/bin/env bash
# Prints the app version 1.x.y, counted from PRs merged to main that change mobile/ (docs excluded).
# The label of a PR decides: version:minor gives x + 1 and y = 0, version:patch gives y + 1,
# anything else does not change the version.
set -euo pipefail

count_version='
  def changes_app: any(.files[].path; startswith("mobile/") and (endswith(".md") | not));
  def bump:
    [.labels[].name] as $labels
    | if $labels | index("version:minor") then "minor"
      elif $labels | index("version:patch") then "patch"
      else "none" end;
  map(select(changes_app))
  | sort_by(.mergedAt)
  | reduce (.[] | bump) as $bump ({x: 0, y: 0};
      if $bump == "minor" then {x: (.x + 1), y: 0}
      elif $bump == "patch" then .y += 1
      else . end)
  | "1.\(.x).\(.y)"
'

gh pr list --state merged --base main --limit 1000 --json mergedAt,files,labels |
  jq -r "$count_version"
