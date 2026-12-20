import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

// Both the README and the site must use the same unmodified codes.
// Keep this module server-only. Only the image paths are rendered into HTML.
const channels = [
  {
    id: "personal",
    label: "联系我们",
    title: "微信联系袋鼠帝",
    detail: "项目反馈、内容合作，欢迎来聊。",
    filename: "wechat-personal-qr.jpg",
    type: "image/jpeg",
    alt: "袋鼠帝个人微信二维码",
    width: 888,
    height: 1131,
  },
  {
    id: "group",
    label: "交流群",
    title: "仓颉 Skill 交流群",
    detail: "加入企微群，分享用法、案例和新作品。",
    filename: "wecom-cangjie-group-qr.png",
    type: "image/png",
    alt: "仓颉 Skill 企业微信交流群二维码",
    width: 396,
    height: 396,
  },
] as const;

export const contacts = channels.map((channel) => {
  const file = resolve(process.cwd(), "../assets", channel.filename);
  const version = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 12);
  return { ...channel, file, href: `/contact/${channel.filename}?v=${version}` };
});
