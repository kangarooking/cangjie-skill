# 仓颉 Skill 官网

项目沿用 Astro 静态构建。请保留同一级的 `assets/`、`registry/`、`schemas/` 和 `website/`，网站在构建阶段从各个 `entry.yaml` 读取目录、入口数量和来源。

## 在本地运行

使用与仓库检查流程相同的 Node.js 24。在仓库根目录执行以下命令。

```sh
cd website
npm ci
npm run dev
```

浏览器打开终端给出的本机地址。若改了技能包条目，请重新启动开发服务器以刷新目录缓存。

```sh
npm run verify
npm run preview
```

`verify` 依次校验数据、运行测试、检查类型、构建静态网站并核对正式地址和二维码。`preview` 通过 HTTP 提供 `dist/` 中的成品。GitHub Pages 构建沿用仓库原来的路径规则，站内链接统一用 `withBase`。本地预览不会发布到公网。

## 体验与维护

首页保留浏览器原生上下滚动。↑ / ↓ 和 Page Up / Page Down 切换章节，← / → 切换技能包。Home 回到首屏，End 直达安装区域，Esc 关闭对话框或打断章节跳转。

| 定位 | 内容 | 对应文件 |
| --- | --- | --- |
| `/#dial` | 书、胶片、话筒等 12 个可点物件，指针随悬停和滚动转动 | `src/press/dial.ts` |
| `/#point` | 用《爆款文案》举例，切换书籍、视频和播客题材 | `src/press/print.ts` |
| `/#aperture` | 从「用」键进入光圈 | `src/press/print.ts` |
| `/#bloom` | 左右拖动六条纸带，点目录进入指定技能包 | `src/press/flower.ts`、`paper.ts` |
| `/#shelf` | 横向翻书，点正中封面查看来源与安装方法 | `src/press/wall.ts`、`studio.ts` |
| `/#finish` | 拖动挂件，点「用」或回车键查看安装方法 | `src/press/springs.ts` |

- 章节位置在 `src/press/shared.ts`，滚动与键盘处理在 `home.ts`。开启系统的「减少动态效果」后，直接显示可阅读的关键画面。WebGL 不可用时，`mesh.ts` 使用 Canvas 2D 绘制。
- 首页的提问和打印结果是编辑示例。浏览器不运行大模型，不会上传读者材料。把提问复制到装有对应技能包的 AI 助手中即可实际调用。
- `src/lib/edition.ts` 选择四个重点展示的条目。替换精选内容时，请同步更新对应的封面排字、示例提问及演示内容。技能库与详情页根据 `registry/` 自动生成。
- `src/pages/submit.astro` 在本地整理 YAML 或 ZIP，由贡献者确认后在 GitHub 提交。浏览器只保存文字草稿，文件和确认选项不持久化。
- `src/styles/press.css` 控制首页，`global.css` 控制内页。`public/press/art/` 存放为本站生成的独立素材，页面上的文字、索引、按钮和动画由浏览器绘制。

## 正式站与联系入口

正式站 `cangjie-skill.com` 和 `www.cangjie-skill.com` 共用 Cloudflare Pages 的 `cangjie-skill` 项目。规范网址沿用 www 域名。代码推送与正式发布是两个操作。GitHub Pages 仅在启用后充当可选镜像。

- 「联系我们」读取 `assets/wechat-personal-qr.jpg`。这是作者袋鼠帝的个人微信。
- 「交流群」读取 `assets/wecom-cangjie-group-qr.png`。这是仓颉 Skill 企微交流群。
- 更换二维码时，更新仓库根目录下对应的原图即可。全站从同一来源生成 `/contact/` 图片，内容变化会更新链接的版本号。发布前请核对微信显示的身份或群名。
- `src/lib/contacts.ts` 定义入口和说明。`src/components/press/ContactCard.astro` 提供切换、保存和键盘操作。禁用脚本后，联系入口仍可直接打开图片。
- `functions/` 负责无跳转的百度验证，`public/` 保留站点验证文件。安装说明、站点地图、FAQ、关于页、Registry JSON 和两份 llms 文本沿用已有网址。

在 `website/` 下运行 `npm ci` 和 `npm run verify`。使用 Cloudflare Pages 直接上传时，先记录当前的生产部署，确保生产分支和两个域名都属于上述项目。使用 Wrangler 4 在本目录运行 `wrangler pages deploy dist --project-name cangjie-skill --branch <分支名>`，它会一并编译 `functions/`。先用独立预览分支验收，再用 Pages 控制台显示的生产分支发布。

若通过控制台上传 ZIP，在临时目录复制 `dist/` 的内容。执行 `wrangler pages functions build functions --outdir <编译目录> --output-routes-path <临时目录>/_routes.json --minify`，将编译出的 `index.js` 复制为临时目录根部的 `_worker.js`，再压缩临时目录的内容，确保 `index.html` 位于 ZIP 根部。正式发布后检查两个域名的首页、技能详情、扫码弹窗、安装文档和站点验证。如需回退，在原 Pages 项目的部署记录中选择前一个成功的生产版本。

## 字体和图标

页面使用本地字体 [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 与 [Bodoni Moda](https://github.com/google/fonts/tree/main/ofl/bodonimoda)，图标取自 [Phosphor](https://github.com/phosphor-icons/core)。对应许可证随文件保存在 `public/press/fonts` 和 `public/press/icons`。

站点已附带 WOFF2 子集。新增汉字时，浏览器可回退到系统字体。若需更新子集，在独立 Python 环境中安装 `fonttools[woff]`，准备好简体中文宋体和两份拉丁文可变字体，再在 `website/` 下执行以下可选命令。

```sh
python3 scripts/subset-fonts.py --song serif-sc.ttf --bodoni bodoni.ttf --italic bodoni-italic.ttf
```

三个路径分别指向 Noto Serif SC 2.003、Bodoni Moda 2.005 正体和斜体的原始可变 TTF 文件。日常构建无需 Python 或原始字体。
