# Beyond. 正式站发布与维护

正式站为 [Beyond.](https://aierkmr-yuki.github.io/english-lab-yuki/)。使用项目现有 GitHub Pages、`main` 分支及 GitHub Actions。视觉和交互发布基准为 `feat/beyond-v2` 的 `9cee38b`。V2.0 正式标签为 `v2.0.0`。上线前生产标签 `pre-beyond-v2.0` 指向 `882db26`。

## 手机安装与学习记录

- iPhone Safari 打开正式网址，点「分享」或页面菜单中的「分享」，选「添加到主屏幕」，开启「作为网页 App 打开」并点「添加」。[Apple 操作说明](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27)
- Android Chrome 打开正式网址，点菜单，选「安装应用」或「安装并创建快捷方式」中的「安装」。不同版本也可能显示「添加到主屏幕」。[Chrome 操作说明](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en)
- 使用原地址和原浏览器配置可读回原有记录。如果主屏幕 App 或另一设备显示空白，在原浏览器打开「设置 → 导出进度」，到目标环境使用「导入备份」。备份内容含词书、词卡、精读与自选文章。保存在用户本地，不上传到公开仓库。

## 更新和自动发布

1. 开发分支提交修改，运行 `node build.mjs`、`node test-ted-reading.mjs`、`node test-ted-release.mjs`。启动本机服务器后用 `BEYOND_PREVIEW` 指定站点地址，运行 `node smoke.cjs`、`node test-beyond.cjs` 和 `node test-pwa.cjs`。后者需本机 Chrome 与 Playwright。
2. 经确认合入 `main` 后，[Publish Beyond](https://github.com/aierkmr-yuki/english-lab-yuki/actions/workflows/publish.yml) 自动发布到 `github-pages`。在 Actions 检查本次部署成功，并从正式网址复核页面、`api/editions.json`、`manifest.webmanifest` 和 `sw.js`。
3. 北京时间每日 08:00 为定时触发时间，实际启动可能排队。该工作流串行处理，执行时检出最新 `main`。`update.mjs` 追加新闻，`publish-ted.mjs` 按北京日期发布至多一条合格 TED 正文。新闻源异常时沿用已有归档。可在 Actions 的同一工作流选择 `main` 手动运行。
4. PWA 在项目子路径内安装。入口优先从网络加载，离线时使用已缓存的公共应用外壳。每日归档和外部语音请求保持原有网络路径。修改图标或 manifest 时同步递增 `sw.js` 中的缓存版本。

## 生产数据与外部服务

网站页面及课程素材由公开 Pages 发布。生词、复习日期、进度与自选阅读保存在访问者浏览器的 `englishLab.v5` 中，正式站没有用户数据 API 或学习记录共享页面。浏览器隔离边界为来源和配置文件。同一主机下的其他路径依旧属于同一来源。Pages 的仓库级访问控制需满足 GitHub 对组织计划的要求。[GitHub Pages 能见度说明](https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site)

Pages 直接提供 `api/editions.json` 和内置发音。免费词典与 MyMemory 通过原有联网设置使用，点击查询或翻译会向相应服务发出该次查询。Azure 无生产共享凭据，默认使用内置或系统语音。用户选择 Azure 后输入的个人密钥仅供当前页面调用官方 HTTPS 端点，刷新即清除，导出和本地存储不写入该密钥。

## 回滚

保留 `pre-beyond-v2.0` 作为可验证的旧版源代码节点。使用反向提交回滚应用，继续保留 `main` 上后来追加的 `api/editions.json` 与 `api/ted-releases.json`。

```powershell
git fetch origin main --tags
git switch -c rollback/beyond-v2.0 origin/main
git revert --no-commit v2.0.0
git revert --no-commit -m 1 87d9837a80610c509853e12af582abd81738ec35
node build.mjs
node test-ted-reading.mjs
node test-ted-release.mjs
git add index.html
git commit -m "Roll back Beyond v2.0 application"
git push origin HEAD:main
```

遇到冲突时保留当前生产归档，解决冲突并测试后继续。发布完成后复核原网址、历史文章和每日任务。已安装的 V2.0 Service Worker 在线时优先读回退后的入口。验证回退时进行一次在线刷新，浏览器学习数据继续保留在原来源。
