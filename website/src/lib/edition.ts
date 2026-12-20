import { getEntrypointCount, getOutputMode, type RegistryEntry } from "./catalog";
import { exampleQuestions } from "../press/edition";

// Only editorial copy lives here. All counts, destination URLs and names come from the registry.
const choices = [
  {
    slug: "viral-copywriting-skill",
    label: "写作",
    action: "WRITE",
    medium: "书籍",
    task: "给仓颉写个标题，让收藏了视频却没空看的人想点开。",
    query: exampleQuestions[1],
  },
  {
    slug: "cognitive-dividend-skill",
    label: "思考",
    action: "THINK",
    medium: "书籍",
    task: "每天都很忙，为什么没产出？帮我找出注意力花在哪儿了。",
    query:
      "请用《认知红利》中的注意力管理方法，帮我找出每天很忙却没有产出的原因。先问我昨天的时间分配，再给一条明天就能试的建议。",
  },
  {
    slug: "1000-true-fans-skill",
    label: "连接",
    action: "CONNECT",
    medium: "书籍",
    task: "读者有了，却没人愿意付费。帮我看看卡在哪一步。",
    query: "请用《1000个铁粉》的四度模型，帮我诊断读者不少却没有人付费的原因。先问我最关键的三个问题。",
  },
  {
    slug: "ai-for-everyone-skill",
    label: "决策",
    action: "DECIDE",
    medium: "视频课程",
    task: "客服每天要做的事里，哪一项适合先交给 AI？",
    query:
      "请用 AI for Everyone 的 automate-task 方法，把客服的工作拆成具体任务，判断哪一项适合先用 AI 试点。",
  },
];

export function makeEdition(entries: RegistryEntry[]) {
  return choices.map((item) => {
    const source = entries.find(({ slug }) => slug === item.slug);
    if (!source) throw new Error("Missing featured registry entry: " + item.slug);
    return {
      ...item,
      name: source.name.replace(/\s+Skill$/, "").replace("1000 个", "1000个"),
      count: getEntrypointCount(source),
      unit: getOutputMode(source) === "legacy-pack" ? "Skills" : "入口",
    };
  });
}
export type Feature = ReturnType<typeof makeEdition>[number];

export function packQuestion(entry: RegistryEntry) {
  return (
    choices.find(({ slug }) => slug === entry.slug)?.query ??
    "请用「" +
      entry.name +
      "」帮我" +
      entry.use_cases[0] +
      "。请先问清具体情境和限制，再选出合适的方法，说明适用边界，给出第一步行动。"
  );
}
