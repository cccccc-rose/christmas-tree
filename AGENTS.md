# 璀璨圣诞树 · 协作说明

纯静态网页（Vite + React + Three.js），推送到 `main` 后由 GitHub Actions 自动发布到 GitHub Pages。

## 多对话协作规则
1. 开工前读 `docs/MODULES.md`，一个对话只改一个模块；改共享文件先在 `docs/WORKLOG.md` 登记。
2. 并行对话用各自的分支或 worktree，做完合并进主分支，只从主分支推送。
3. 收工固定动作：跑 `npm run verify` → 带模块前缀提交（如 `feat(scene): ...`）→ 在 `docs/WORKLOG.md` 顶部加一行。
4. 已定口径写进 `docs/` 对应文档，不要只留在对话或个人记忆里。
5. 推送前跑 `scripts/push_precheck.sh`；有未合并分支会中止，需向用户确认。
6. 推送前先 `git pull --rebase`；遇到冲突交给用户，不要自动解决。
7. 仓库是公开的：`package-lock.json` 只能指向 `registry.npmjs.org`，不要提交公司内网地址。
