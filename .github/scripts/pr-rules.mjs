import { SCOPES, TYPES } from "./scopes.mjs";

const FREE_TEXT_SECTIONS = ["Thay đổi", "Ngoài phạm vi", "Cách kiểm tra", "Ảnh màn hình"];
const CHECKLIST_SECTION = "Tự kiểm tra";
const CHECKLIST_SIZE = 4;
const RELEASE_SECTIONS = ["Thay đổi", "Cách kiểm tra"];

export const RELEASE_BRANCH = "main";
const WORK_BRANCH = "develop";

const BRANCH = new RegExp(`^(${TYPES.join("|")})/[a-z0-9]+(-[a-z0-9]+)*$`);
const TITLE = new RegExp(`^(${TYPES.join("|")})\\((${SCOPES.join("|")})\\): \\S.*$`);
const ISSUE_LINK = /\b(?:closes|refs)\s+#(\d+)/gi;
const CO_AUTHOR = /co-authored-by:/i;
const AI_CREDIT = /generated (?:with|by)\b.*\b(?:claude|copilot|chatgpt|codex|cursor|gemini|ai)\b/i;
const MENTION = /(?:^|[^\w@/.])@[a-z\d][a-z\d-]*/i;

const stripComments = (text) => text.replace(/<!--[\s\S]*?-->/g, "");
const stripCode = (text) => text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
const stripBullets = (text) => text.replace(/^\s*(?:[-*]|\d+\.)(?=\s|$)/gm, "");

function parseSections(body) {
  const parts = stripComments(body.replace(/\r\n/g, "\n")).split(/^## +/m).slice(1);
  return new Map(
    parts.map((part) => {
      const [heading, ...content] = part.split("\n");
      return [heading.trim(), content.join("\n").trim()];
    }),
  );
}

function checkAttribution(label, text) {
  const errors = [];
  if (CO_AUTHOR.test(text)) errors.push(`${label}: bỏ dòng Co-Authored-By.`);
  if (AI_CREDIT.test(text)) errors.push(`${label}: bỏ dòng ghi công cụ AI.`);
  if (MENTION.test(stripCode(text))) errors.push(`${label}: không tag người (@tên).`);
  return errors;
}

function checkIssue(section = "") {
  const issues = new Set([...section.matchAll(ISSUE_LINK)].map((match) => match[1]));
  return issues.size === 1 ? [] : ['Mục "Issue": cần đúng một "Closes #số" hoặc "Refs #số".'];
}

function checkModule(section = "", titleScope) {
  if (!SCOPES.includes(section)) return [`Mục "Module": ghi đúng một tên trong ${SCOPES.join(", ")}.`];
  if (titleScope && section !== titleScope) return ['Mục "Module" phải trùng với module ở tiêu đề PR.'];
  return [];
}

function checkChecklist(section = "") {
  const done = section.match(/^\s*- \[x\]/gim)?.length ?? 0;
  const open = section.match(/^\s*- \[ \]/gm)?.length ?? 0;
  return open === 0 && done >= CHECKLIST_SIZE ? [] : [`Mục "${CHECKLIST_SECTION}": tick đủ ${CHECKLIST_SIZE} ô.`];
}

function checkFilled(sections, names) {
  return names
    .filter((name) => !stripBullets(sections.get(name) ?? "").trim())
    .map((name) => `Mục "${name}" đang trống.`);
}

/** PR phát hành gom nhiều issue, module; từng PR con đã được kiểm tra khi vào develop. */
function checkRelease({ title, body, branch }) {
  return [
    ...(branch === WORK_BRANCH ? [] : [`Chỉ ${WORK_BRANCH} được mở PR vào ${RELEASE_BRANCH}; đổi nhánh đích sang ${WORK_BRANCH}.`]),
    ...checkFilled(parseSections(body), RELEASE_SECTIONS),
    ...checkAttribution("Tiêu đề và nội dung PR", `${title}\n${stripComments(body)}`),
  ];
}

/** Trả về danh sách lỗi; rỗng nghĩa là PR đạt. */
export function checkPullRequest({ title, body, branch, base, commits }) {
  if (base === RELEASE_BRANCH) return checkRelease({ title, body, branch });

  const sections = parseSections(body);
  const titleMatch = title.match(TITLE);

  return [
    ...(base === WORK_BRANCH ? [] : [`Nhánh đích phải là ${WORK_BRANCH}.`]),
    ...(titleMatch ? [] : ['Tiêu đề phải có dạng "<type>(<module>): <mô tả>", ví dụ "feat(auth): thêm đăng nhập".']),
    ...(BRANCH.test(branch) ? [] : ['Tên nhánh phải có dạng "<type>/<issue>-<module>-<việc>", chữ thường không dấu.']),
    ...checkIssue(sections.get("Issue")),
    ...checkModule(sections.get("Module"), titleMatch?.[2]),
    ...checkFilled(sections, FREE_TEXT_SECTIONS),
    ...checkChecklist(sections.get(CHECKLIST_SECTION)),
    ...checkAttribution("Tiêu đề và nội dung PR", `${title}\n${stripComments(body)}`),
    ...commits.flatMap(({ sha, message }) => checkAttribution(`Commit ${sha.slice(0, 7)}`, message)),
  ];
}
