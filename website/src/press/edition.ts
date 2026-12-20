export const REPOSITORY = "https://github.com/kangarooking/cangjie-skill";
export const INSTALL =
  "请从 " +
  REPOSITORY +
  " 的最新正式 Release 安装完整的 cangjie-skill 通用包。请先核对仓库说明、安装包和校验值，检查当前 Agent 的 Skills 目录及同名冲突，保留脚本和模板。遇到覆盖本地修改或需要额外权限时先问我。安装后请自检，并告诉我如何用自己的材料试一次。";
export const TRY =
  "请用 cangjie-skill 蒸馏我提供的这份材料。找出可复用的方法，给出原文依据、执行步骤和适用边界，再生成可调用的 Skill。最后，换一个我没提供过的场景测试它。";
export const exampleInputs = [
  {
    name: "书籍",
    obj: 0,
    lines: ["书读完就忘？", "把书里的方法做成 Skill。"],
    who: "读者常常读完一本书，却想不起怎么把书里的方法用在工作中。",
  },
  {
    name: "视频",
    obj: 3,
    lines: ["视频收藏了就吃灰？", "把它变成 AI 能用的 Skill。"],
    who: "读者收藏了很多教程视频，却从来没用过里面的方法。",
  },
  {
    name: "播客",
    obj: 7,
    lines: ["播客听完就忘？", "让 AI 照着嘉宾的步骤做。"],
    who: "读者听完一场很有启发的播客访谈，过后却记不住嘉宾分享的具体步骤。",
  },
];
export const exampleQuestions = exampleInputs.map(
  ({ who }) =>
    "请用《爆款文案》的实用锦囊标题法，为仓颉 Skill 拟 3 个标题。" +
    who +
    "请写清具体苦恼和解决办法，不要虚构数字。",
);

// Atlas coordinates in the original transparent photographic plate (1448 × 1086).
export const objects = [
  [35, 96, 353, 210],
  [440, 62, 221, 295],
  [737, 85, 298, 243],
  [1071, 73, 348, 245],
  [73, 412, 267, 251],
  [425, 411, 266, 266],
  [780, 419, 227, 252],
  [1093, 383, 292, 301],
  [34, 749, 327, 272],
  [391, 754, 318, 263],
  [779, 718, 215, 325],
  [1117, 742, 277, 293],
] as const;

export const pieces = [
  {
    name: "书籍",
    caption: "从一本书里，读出方法。",
    sub: "READ   /   BOOK",
    x: 820,
    y: 147,
    w: 225,
    target: "point",
    input: 0,
  },
  {
    name: "钢笔",
    caption: "从一篇文章，学会写作。",
    sub: "WRITE   /   ESSAY",
    x: 1002,
    y: 210,
    w: 118,
    target: "point",
    input: 0,
  },
  {
    name: "磁带",
    caption: "留下访谈里的经验。",
    sub: "RECORD   /   TALK",
    x: 1120,
    y: 316,
    w: 172,
    target: "point",
    input: 2,
  },
  {
    name: "视频",
    caption: "从一段字幕里，找到步骤。",
    sub: "WATCH   /   VIDEO",
    x: 1162,
    y: 477,
    w: 213,
    target: "point",
    input: 1,
  },
  {
    name: "回形针",
    caption: "把相关的方法连起来。",
    sub: "INDEX   /   LIBRARY",
    x: 1078,
    y: 614,
    w: 114,
    target: "library",
  },
  {
    name: "回车键",
    caption: "在你的 Agent 上安装仓颉。",
    sub: "INSTALL   /   AGENT",
    x: 978,
    y: 731,
    w: 124,
    target: "install",
  },
  {
    name: "用",
    caption: "按下「用」，打开技能库。",
    sub: "EXPLORE   /   SKILLS",
    x: 825,
    y: 808,
    w: 115,
    target: "bloom",
  },
  {
    name: "耳机",
    caption: "听一次，把经验留下来。",
    sub: "LISTEN   /   AUDIO",
    x: 657,
    y: 753,
    w: 156,
    target: "point",
    input: 2,
  },
  {
    name: "纸飞机",
    caption: "分享你的技能包。",
    sub: "CONTRIBUTE   /   SHARE",
    x: 546,
    y: 646,
    w: 166,
    target: "submit",
  },
  {
    name: "邮票",
    caption: "去看更多好方法。",
    sub: "BROWSE   /   PACKS",
    x: 484,
    y: 520,
    w: 153,
    target: "library",
  },
  {
    name: "播客",
    caption: "从一段对话里，听见经验。",
    sub: "LISTEN   /   PODCAST",
    x: 532,
    y: 367,
    w: 110,
    target: "point",
    input: 2,
  },
  {
    name: "钥匙",
    caption: "学会蒸馏第一份材料。",
    sub: "GET STARTED   /   GUIDE",
    x: 628,
    y: 223,
    w: 119,
    target: "guide",
  },
];

export const pipeline = [
  ["读懂原文", "理清材料的结构、观点和适用场景，写出内容概览。"],
  ["提取方法", "分别提取框架、原则、案例、反例和术语。"],
  ["三重验证", "核对原文依据，判断能否执行，以及能给任务带来什么帮助。"],
  ["写成能力卡", "给每个方法写清触发条件、执行步骤和适用边界。"],
  ["关联知识", "标出哪些方法互相依赖、可以组合，哪些容易混淆。"],
  ["压力测试", "换场景出题，加入不该触发的反例，检验用得对不对。"],
  ["编译交付", "从同一份能力卡生成单入口 Skill 或紧凑技能包，附带摘要和校验结果。"],
];
