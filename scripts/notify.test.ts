import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT = join(import.meta.dirname, "notify.sh");

/** curl giả: ghi từng tham số một dòng; CURL_FAILS thì báo lỗi như khi mất mạng. */
const FAKE_CURL = `#!/usr/bin/env bash
printf '%s\\n' "$@" > "$CALLS"
if [[ -n "\${CURL_FAILS:-}" ]]; then echo "curl: (6) Could not resolve host" >&2; exit 6; fi
`;

let root: string;

function runNotify(message: string, { dotenv = "", env = {} }: { dotenv?: string; env?: Record<string, string> } = {}) {
  writeFileSync(join(root, ".env"), dotenv);
  const callsFile = join(root, "calls.txt");
  const parentEnv = { ...process.env };
  delete parentEnv.ALERT_URL;
  const result = spawnSync("bash", [join(root, "scripts/notify.sh"), message], {
    encoding: "utf8",
    env: { ...parentEnv, PATH: `${join(root, "bin")}:${process.env.PATH}`, CALLS: callsFile, ...env },
  });
  const curlArgs = existsSync(callsFile) ? readFileSync(callsFile, "utf8").trim().split("\n") : undefined;
  return { curlArgs, stdout: result.stdout, stderr: result.stderr, status: result.status };
}

describe.skipIf(process.platform === "win32")("gửi cảnh báo", () => {
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "lcd-notify-"));
    mkdirSync(join(root, "bin"));
    mkdirSync(join(root, "scripts"));
    copyFileSync(SCRIPT, join(root, "scripts/notify.sh"));
    writeFileSync(join(root, "bin/curl"), FAKE_CURL);
    chmodSync(join(root, "bin/curl"), 0o755);
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("chưa có ALERT_URL thì chỉ in ra, không gọi mạng", () => {
    const { curlArgs, stdout, status } = runNotify("Sao lưu lỗi");
    expect(status).toBe(0);
    expect(curlArgs).toBeUndefined();
    expect(stdout).toMatch(/^\[lcd-scoring trên .+\] Sao lưu lỗi\n$/);
  });

  it("có ALERT_URL thì gửi nội dung trong trường text tới đúng địa chỉ", () => {
    const url = "https://api.telegram.org/bot123:abc/sendMessage?chat_id=-100";
    const { curlArgs, status } = runNotify("Cập nhật lỗi ở bước build", { dotenv: `ALERT_URL="${url}"\n` });
    expect(status).toBe(0);
    expect(curlArgs?.at(-1)).toBe(url);
    expect(curlArgs).toContain("--data-urlencode");
    expect(curlArgs?.find((arg) => arg.startsWith("text="))).toMatch(/\] Cập nhật lỗi ở bước build$/);
  });

  it("gửi không được thì báo lỗi nhưng vẫn thoát mã 0", () => {
    const { stderr, status } = runNotify("x", { env: { ALERT_URL: "https://example.invalid/", CURL_FAILS: "1" } });
    expect(status).toBe(0);
    expect(stderr).toContain("Không gửi được cảnh báo");
  });
});
