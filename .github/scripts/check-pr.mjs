// Chạy trong GitHub Actions: đọc PR qua API rồi áp các luật ở pr-rules.mjs.
import { checkPullRequest, RELEASE_BRANCH } from "./pr-rules.mjs";

const PAGE_SIZE = 100;
const MAX_CHANGED_LINES = 400;
const GENERATED_FILES = new Set(["package-lock.json", "src/prisma/contract.json", "src/prisma/contract.d.ts"]);

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Thiếu biến môi trường ${name}`);
  return value;
}

const token = requireEnv("GITHUB_TOKEN");
const pullUrl = `${requireEnv("GITHUB_API_URL")}/repos/${requireEnv("GITHUB_REPOSITORY")}/pulls/${requireEnv("PR_NUMBER")}`;

async function getJson(url) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
  });
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${url}`);
  return response.json();
}

async function getAllPages(url) {
  const items = [];
  for (let page = 1; ; page += 1) {
    const batch = await getJson(`${url}?per_page=${PAGE_SIZE}&page=${page}`);
    items.push(...batch);
    if (batch.length < PAGE_SIZE) return items;
  }
}

const pull = await getJson(pullUrl);
const [commits, files] = await Promise.all([getAllPages(`${pullUrl}/commits`), getAllPages(`${pullUrl}/files`)]);

const changedLines = files
  .filter((file) => !GENERATED_FILES.has(file.filename))
  .reduce((total, file) => total + file.changes, 0);
if (pull.base.ref !== RELEASE_BRANCH && changedLines > MAX_CHANGED_LINES) {
  console.log(`::warning::PR đổi ${changedLines} dòng, nên dưới ${MAX_CHANGED_LINES}. Ghi lý do trong mục Thay đổi.`);
}

const errors = checkPullRequest({
  title: pull.title,
  body: pull.body ?? "",
  branch: pull.head.ref,
  base: pull.base.ref,
  commits: commits.map(({ sha, commit }) => ({ sha, message: commit.message })),
});
for (const error of errors) console.log(`::error::${error}`);
if (errors.length > 0) process.exit(1);
console.log("PR đạt mọi yêu cầu.");
