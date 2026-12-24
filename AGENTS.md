# Beyond. 开发约束

- 遵守 DESIGN.md。以确认版参考图为构图依据，以项目代码与词库为功能及数据依据。
- 共享样式使用 design/tokens.css 和 design/components.css。保留浅色主题、无衬线字体、Lucide 图标、键盘焦点和减少动态效果支持。
- 不修改现有词库索引、文章 ID、本地存储键或历史记录。保留备份兼容和每日更新流程。
- 修改 index.template.html 后运行 node build.mjs，复核生成的 index.html。
- 正式发布分支为 main。保留 GitHub Pages 网址、PWA scope 及工作流，不将个人学习数据加入发布产物。
- 避免将个人数据、密钥和本地参考图加入 Git。按 TASKS.md 逐阶段记录测试与提交。
