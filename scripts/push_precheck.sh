#!/usr/bin/env bash
# 推送前预检：列出未提交改动、待推送提交、未合并分支。有未合并分支时中止。
set -euo pipefail
MAIN="${MAIN_BRANCH:-main}"
echo "== 未提交改动 =="; git status --short
echo "== 待推送提交 (origin/$MAIN..HEAD) =="
if git rev-parse --verify -q "origin/$MAIN" >/dev/null; then
  git log --oneline "origin/$MAIN..HEAD"
else
  echo "（远端还没有 $MAIN，首次推送）"; git log --oneline "$MAIN"
fi
echo "== 未合并进 $MAIN 的分支 =="
UNMERGED="$(git branch --no-merged "$MAIN" | sed 's/^[* ]*//' | grep -v "^$MAIN$" || true)"
echo "${UNMERGED:-（无）}"
if [[ -n "$UNMERGED" && "${ALLOW_UNMERGED:-0}" != "1" ]]; then
  echo "存在未合并分支，请先合并或确认忽略（ALLOW_UNMERGED=1）。" >&2
  exit 1
fi
