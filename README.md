# PulseDay 日常打卡静态界面

一个零构建的 Web 日常打卡静态界面，包含今日打卡状态、7 日节奏、今日习惯、月历热力和趋势面板。项目没有后端依赖，适合直接部署到 Cloudflare Pages。

页面包括：

- `index.html`：总览
- `checkin.html`：打卡
- `goals.html`：目标
- `stats.html`：统计
- `404.html`：错误页

## 本地预览

直接打开 `index.html` 即可预览。也可以使用任意静态服务器托管当前目录。

## Cloudflare Pages 部署

1. 将本目录推送到 Git 仓库。
2. 在 Cloudflare Pages 中连接仓库。
3. 构建命令留空。
4. 输出目录填写 `/` 或保持默认根目录。
5. 部署。

## 文件结构

```text
.
├── index.html
├── checkin.html
├── goals.html
├── stats.html
├── 404.html
├── styles.css
├── app.js
├── assets/
│   ├── checkin-visual.svg
│   └── user-avatar.svg
├── _headers
└── README.md
```
