import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT = join(import.meta.dirname, "backup.sh");

/** pg_dump giả in nội dung bản sao lưu; rclone giả ghi lại lời gọi và báo lỗi khi gặp chuỗi RCLONE_FAIL_ON. */
const FAKE_DOCKER = `#!/usr/bin/env bash
echo "dump"
`;
const FAKE_RCLONE = `#!/usr/bin/env bash
echo "rclone $*" >> "$CALLS"
if [[ -n "\${RCLONE_FAIL_ON:-}" && "$*" == *"$RCLONE_FAIL_ON"* ]]; then exit 1; fi
`;

let root: string;

function writeExecutable(path: string, content: string) {
  writeFileSync(path, content);
  chmodSync(path, 0o755);
}

function runBackup({ dotenv, env = {}, args = [] }: { dotenv?: string; env?: Record<string, string>; args?: string[] } = {}) {
  if (dotenv !== undefined) writeFileSync(join(root, ".env"), dotenv);
  const callsFile = join(root, "calls.txt");
  const parentEnv = { ...process.env };
  delete parentEnv.OFFSITE_REMOTE;
  const result = spawnSync("bash", [join(root, "scripts/backup.sh"), ...args], {
    encoding: "utf8",
    env: { ...parentEnv, PATH: `${join(root, "bin")}:${process.env.PATH}`, CALLS: callsFile, ...env },
  });
  const calls = existsSync(callsFile) ? readFileSync(callsFile, "utf8").trim().split("\n") : [];
  const dumps = readdirSync(join(root, "backups")).filter((name) => name.endsWith(".dump"));
  return { calls, dumps, output: result.stdout + result.stderr, status: result.status };
}

// Script chỉ chạy trên máy Ubuntu.
describe.skipIf(process.platform === "win32")("sao lưu CSDL", () => {
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "lcd-backup-"));
    mkdirSync(join(root, "bin"));
    mkdirSync(join(root, "scripts"));
    copyFileSync(SCRIPT, join(root, "scripts/backup.sh"));
    writeExecutable(join(root, "bin/docker"), FAKE_DOCKER);
    writeExecutable(join(root, "bin/rclone"), FAKE_RCLONE);
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("chưa có OFFSITE_REMOTE thì chỉ sao lưu trong máy và nhắc", () => {
    const { calls, dumps, output, status } = runBackup({ dotenv: "DB_PASSWORD=x\n" });
    expect(status).toBe(0);
    expect(dumps).toHaveLength(1);
    expect(calls).toEqual([]);
    expect(output).toContain("Chưa chép ra ngoài máy");
  });

  it("có OFFSITE_REMOTE thì chép bản mới lên rồi mới xóa bản quá 30 ngày trên remote", () => {
    const { calls, dumps, status } = runBackup({ dotenv: 'OFFSITE_REMOTE="lcd-sao-luu:"\n' });
    expect(status).toBe(0);
    expect(calls).toEqual([
      `rclone copyto backups/${dumps[0]} lcd-sao-luu:${dumps[0]}`,
      "rclone delete lcd-sao-luu: --max-depth 1 --min-age 30d --include lcd_*.dump",
    ]);
  });

  it("remote có thư mục thì thêm dấu / trước tên file, dòng cuối trong .env được dùng", () => {
    const { calls, dumps } = runBackup({ dotenv: "OFFSITE_REMOTE=cu:\nOFFSITE_REMOTE=lcd-drive:sao-luu/\n" });
    expect(calls[0]).toBe(`rclone copyto backups/${dumps[0]} lcd-drive:sao-luu/${dumps[0]}`);
  });

  it("biến môi trường được ưu tiên hơn .env", () => {
    const { calls } = runBackup({ dotenv: "OFFSITE_REMOTE=cu:\n", env: { OFFSITE_REMOTE: "moi:" } });
    expect(calls[0]).toMatch(/ moi:lcd_/);
  });

  it("chép lỗi thì báo lỗi, giữ bản trong máy và không xóa gì trên remote", () => {
    const { calls, dumps, output, status } = runBackup({
      dotenv: "OFFSITE_REMOTE=lcd-sao-luu:\n",
      env: { RCLONE_FAIL_ON: "copyto" },
    });
    expect(status).not.toBe(0);
    expect(dumps).toHaveLength(1);
    expect(calls).toHaveLength(1);
    expect(output).toContain("LỖI: chưa chép được");
  });

  it("--local-only thì không chép ra ngoài dù có OFFSITE_REMOTE", () => {
    const { calls, dumps, status } = runBackup({ dotenv: "OFFSITE_REMOTE=lcd-sao-luu:\n", args: ["--local-only"] });
    expect(status).toBe(0);
    expect(dumps).toHaveLength(1);
    expect(calls).toEqual([]);
  });

  it("xóa bản cũ lỗi thì báo lỗi nhưng bản mới đã lên", () => {
    const { calls, output, status } = runBackup({
      dotenv: "OFFSITE_REMOTE=lcd-sao-luu:\n",
      env: { RCLONE_FAIL_ON: "delete" },
    });
    expect(status).not.toBe(0);
    expect(calls).toHaveLength(2);
    expect(output).toContain("bản mới đã chép xong");
  });
});
