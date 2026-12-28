import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { checkPullRequest } from "./pr-rules.mjs";

const template = readFileSync(new URL("../pull_request_template.md", import.meta.url), "utf8");

const validBody = `## Issue
Closes #12

## Module
auth

## Thay đổi
- Thêm đăng nhập bằng tên và mật khẩu.

## Ngoài phạm vi
Không

## Cách kiểm tra
1. Đăng nhập sai mật khẩu, thấy báo lỗi.

## Ảnh màn hình
Không đổi giao diện

## Tự kiểm tra
- [x] Một
- [x] Hai
- [x] Ba
- [x] Bốn
`;

const validPr = {
  title: "feat(auth): thêm đăng nhập",
  body: validBody,
  branch: "feat/12-auth-login",
  base: "develop",
  commits: [{ sha: "abcdef123456", message: "feat: thêm đăng nhập" }],
};

const errorsFor = (changes) => checkPullRequest({ ...validPr, ...changes });

function assertSingleError(changes, pattern) {
  const errors = errorsFor(changes);
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(errors[0], pattern);
}

test("PR hợp lệ thì không có lỗi, kể cả khi xuống dòng kiểu CRLF", () => {
  assert.deepEqual(errorsFor({}), []);
  assert.deepEqual(errorsFor({ body: validBody.replaceAll("\n", "\r\n") }), []);
});

test("mẫu PR chưa điền thì mọi mục đều bị báo", () => {
  const errors = errorsFor({ body: template }).join("\n");
  for (const name of ["Issue", "Module", "Thay đổi", "Ngoài phạm vi", "Cách kiểm tra", "Ảnh màn hình", "Tự kiểm tra"]) {
    assert.match(errors, new RegExp(`Mục "${name}"`));
  }
});

test("body trống bị chặn", () => assert.ok(errorsFor({ body: "" }).length > 0));

test("tiêu đề thiếu module bị chặn", () => assertSingleError({ title: "feat: thêm đăng nhập" }, /Tiêu đề/));

test("module khác tiêu đề bị chặn", () =>
  assertSingleError({ body: validBody.replace("## Module\nauth", "## Module\nreview") }, /trùng/));

test("nhánh có dấu hoặc chữ hoa bị chặn", () => {
  assertSingleError({ branch: "feat/12-đăng-nhập" }, /nhánh/);
  assertSingleError({ branch: "feat/12-Auth-Login" }, /nhánh/);
});

test("PR phải vào develop, chỉ develop được vào main", () => {
  assertSingleError({ base: "feat/9-ui-layout" }, /Nhánh đích/);
  assertSingleError({ base: "main" }, /Chỉ develop/);
});

test("PR phát hành không cần issue, module, nhưng vẫn phải ghi thay đổi và không tag người", () => {
  const release = { base: "main", branch: "develop", title: "Phát hành mốc 1" };
  const body = "## Thay đổi\n- Đăng nhập\n\n## Cách kiểm tra\n1. Đăng nhập thử\n";
  assert.deepEqual(errorsFor({ ...release, body }), []);
  assertSingleError({ ...release, body: body.replace("- Đăng nhập", "-") }, /Mục "Thay đổi"/);
  assertSingleError({ ...release, body: `${body}Nhờ @someone xem` }, /tag/);
});

test("Refs được chấp nhận, hai issue thì không", () => {
  assert.deepEqual(errorsFor({ body: validBody.replace("Closes #12", "Refs #12") }), []);
  assertSingleError({ body: validBody.replace("Closes #12", "Closes #12, closes #13") }, /Issue/);
});

test("ô chưa tick bị chặn", () => assertSingleError({ body: validBody.replace("- [x] Bốn", "- [ ] Bốn") }, /tick/));

test("đồng tác giả và công cụ AI trong commit bị chặn", () => {
  const commit = (message) => ({ commits: [{ sha: "abcdef123456", message }] });
  assertSingleError(commit("feat: x\n\nCo-Authored-By: A <a@b.c>"), /Commit abcdef1.*Co-Authored-By/);
  assertSingleError(commit("feat: x\n\nGenerated with Claude Code"), /công cụ AI/);
});

test("tag người bị chặn, email và tên gói trong code thì không", () => {
  assertSingleError({ body: validBody.replace("Không\n", "Nhờ @someone xem\n") }, /tag/);
  assert.deepEqual(errorsFor({ body: validBody.replace("Không\n", "Bỏ `@prisma/client`, a@b.vn\n") }), []);
});
