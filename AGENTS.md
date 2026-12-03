# W&W Wiki

This is the independent Wiki and Git root at `D:/workspace/W&W Wiki`. The Godot game is the sibling project at `D:/workspace/weave-and-wander`. Game asset export scripts use `tools/wiki_paths.gd` in the game repository to write to this Wiki's `public/assets` directory.

Preserve staged, unstaged, and untracked changes. `data/records.json` and `public/media/` are local user data excluded from Git; never replace them with seed data or delete them during tests. Run Wiki checks from this directory with `npm run check` and `npm test`.
## 版本管理

日常开发使用本目录。提交前核对工作树、分支、暂存差异和远端状态，运行项目检查。每次功能或修复完成后，在根目录 DEVLOG.md 按日期记录改动和验证结果，随代码一起提交。Git 提交标题和说明使用中文；推送后核对远端分支上的提交号。

AI 整理的新增或改写正文必须在所属一级小节容器设置稳定且全站唯一的 `data-ai-section`（条目 ID 与小节键），一级小标题使用直接子元素 h2 或 summary。由管理员复核后通过页面按钮验收。直接引用的人工供稿保留署名与来源。
