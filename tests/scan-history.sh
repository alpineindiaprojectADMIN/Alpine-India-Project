#!/usr/bin/env bash
set -euo pipefail

if [[ "$(git rev-parse --is-shallow-repository)" != false ]]; then
  echo 'Full history is required for the secret scan.' >&2
  exit 1
fi

# Do not expose credential values or commit messages in Actions logs.
flags=(--redact=100 --no-banner --ignore-gitleaks-allow)
gitleaks git "${flags[@]}" --log-opts="--full-history -m HEAD" .
git log --format=%B HEAD | gitleaks stdin "${flags[@]}"
