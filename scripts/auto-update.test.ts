import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT = join(import.meta.dirname, "auto-update.sh");
const GIT_IDENTITY = ["-c", "user.name=test", "-c", "user.email=test@example.com"];

/** Lệnh giả: ghi lại lời gọi; docker báo lỗi (FAIL_ON) hoặc giết script như lúc mất điện (KILL_ON) khi gặp chuỗi đó. */
const FAKE_DOCKER = `#!/usr/bin/env bash
echo "docker $*" >> "$CALLS"
if [[ -n "\${FAIL_ON:-}" && "$*" == *"$FAIL_ON"* ]]; then exit 1; fi
if [[ -n "\${KILL_ON:-}" && "$*" == *"$KILL_ON"* ]]; then kill -9 "$PPID"; exit 1; fi
if [[ "$*" == "compose config --services" ]]; then echo "$SERVICES"; fi
`;
const FAKE_CURL = `#!/usr/bin/env bash
echo "$CI_RESPONSE"
`;
/** Đồng hồ giả: giờ hiện tại lấy từ FAKE_HOUR, các cách gọi khác dùng date thật. */
const FAKE_DATE = `#!/usr/bin/env bash
if [[ "$1" == "+%H" && -n "\${FAKE_HOUR:-}" ]]; then echo "$FAKE_HOUR"; exit 0; fi
exec /bin/date "$@"
`;
const FAKE_BACKUP = `echo "backup" >> "$CALLS"
[[ -z "\${BACKUP_FAILS:-}" ]]
`;

const ciResponse = (status: string, conclusion: string | null) =>
  JSON.stringify({ check_runs: [{ id: 2, status, conclusion }] });
const CI_PASSED = ciResponse("completed", "success");

let root: string;
let server: string;
let author: string;

const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", [...GIT_IDENTITY, ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

function writeExecutable(path: string, content: string) {
  writeFileSync(path, content);
  chmodSync(path, 0o755);
}

function pushNewVersion(name: string): string {
  writeFileSync(join(author, "version.txt"), name);
  git(author, "add", ".");
  git(author, "commit", "-qm", name);
  git(author, "push", "-q", "origin", "develop");
  return git(author, "rev-parse", "HEAD");
}

function runUpdate({ args = [], env = {} }: { args?: string[]; env?: Record<string, string> } = {}) {
  const callsFile = join(root, "calls.txt");
  rmSync(callsFile, { force: true });
  const result = spawnSync("bash", [join(server, "scripts/auto-update.sh"), ...args], {
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${join(root, "bin")}:${process.env.PATH}`,
      CALLS: callsFile,
      CI_RESPONSE: CI_PASSED,
      SERVICES: "db migrate web",
      ...env,
    },
  });
  const calls = existsSync(callsFile) ? readFileSync(callsFile, "utf8").trim().split("\n") : [];
  return { calls, output: result.stdout, status: result.status };
}

// Script chỉ chạy trên máy Ubuntu; máy Windows không có flock.
describe.skipIf(process.platform === "win32")("tự cập nhật web", () => {
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "lcd-update-"));
    author = join(root, "author");
    server = join(root, "server");
    mkdirSync(join(root, "bin"));
    writeExecutable(join(root, "bin/docker"), FAKE_DOCKER);
    writeExecutable(join(root, "bin/curl"), FAKE_CURL);
    writeExecutable(join(root, "bin/date"), FAKE_DATE);

    git(root, "init", "-q", "--bare", "-b", "develop", "origin.git");
    git(root, "clone", "-q", "origin.git", "author");
    git(author, "switch", "-qC", "develop");
    mkdirSync(join(author, "scripts"));
    copyFileSync(SCRIPT, join(author, "scripts/auto-update.sh"));
    writeFileSync(join(author, "scripts/backup.sh"), FAKE_BACKUP);
    pushNewVersion("v1");
    git(root, "clone", "-q", "origin.git", "server");
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("không làm gì khi đang ở bản mới nhất", () => {
    expect(runUpdate()).toEqual({ calls: [], output: "", status: 0 });
  });

  it("CI xanh thì build, sao lưu, cập nhật bảng rồi mới thay web", () => {
    const target = pushNewVersion("v2");
    const { calls, status } = runUpdate();
    expect(status).toBe(0);
    expect(calls).toEqual([
      "docker compose build --quiet",
      "backup",
      "docker compose run --rm -T migrate",
      "docker compose up -d --wait",
      "docker compose config --services",
      "docker image prune -f --filter label=com.docker.compose.project=lcd-scoring",
    ]);
    expect(git(server, "rev-parse", "HEAD")).toBe(target);
  });

  it("có dịch vụ nginx thì tạo lại để nhận cấu hình mới", () => {
    pushNewVersion("v2");
    const { calls } = runUpdate({ env: { SERVICES: "db migrate web nginx tunnel" } });
    expect(calls).toContain("docker compose up -d --force-recreate --no-deps --wait nginx");
  });

  it.each([
    ["đang chạy", ciResponse("in_progress", null)],
    ["chưa bắt đầu", JSON.stringify({ check_runs: [] })],
    ["hỏng", ciResponse("completed", "failure")],
    ["bị hủy", ciResponse("completed", "cancelled")],
    [
      "lượt cũ xanh nhưng lượt mới hỏng",
      JSON.stringify({
        check_runs: [
          { id: 1, status: "completed", conclusion: "success" },
          { id: 2, status: "completed", conclusion: "failure" },
        ],
      }),
    ],
  ])("CI %s thì giữ nguyên bản cũ", (_case, response) => {
    const current = git(server, "rev-parse", "HEAD");
    pushNewVersion("v2");
    expect(runUpdate({ env: { CI_RESPONSE: response } }).calls).toEqual([]);
    expect(git(server, "rev-parse", "HEAD")).toBe(current);
  });

  it.each([
    ["build", "build"],
    ["run --rm", "cập nhật bảng"],
  ])("lỗi khi chạy %s thì không thay web và ghi lại bước lỗi", (failOn, step) => {
    pushNewVersion("v2");
    const { calls, output, status } = runUpdate({ env: { FAIL_ON: failOn } });
    expect(status).not.toBe(0);
    expect(calls.some((call) => call.includes("up -d"))).toBe(false);
    expect(output).toContain(`LỖI ở bước "${step}"`);
  });

  it("sao lưu lỗi thì không đụng tới bảng và web", () => {
    pushNewVersion("v2");
    const { calls, output } = runUpdate({ env: { BACKUP_FAILS: "1" } });
    expect(calls).toEqual(["docker compose build --quiet", "backup"]);
    expect(output).toContain('LỖI ở bước "sao lưu"');
  });

  it("bản bị lỗi chỉ chạy lại khi có --retry", () => {
    pushNewVersion("v2");
    runUpdate({ env: { FAIL_ON: "build" } });
    expect(runUpdate().calls).toEqual([]);
    expect(runUpdate({ args: ["--retry"] }).calls).toContain("docker compose up -d --wait");
  });

  it("nginx không chạy được cấu hình mới thì báo lỗi", () => {
    pushNewVersion("v2");
    const { output, status } = runUpdate({ env: { SERVICES: "web nginx tunnel", FAIL_ON: "--wait nginx" } });
    expect(status).not.toBe(0);
    expect(output).toContain('LỖI ở bước "chạy bản mới"');
  });

  it("bị ngắt giữa chừng thì lượt sau tự làm lại đủ các bước", () => {
    pushNewVersion("v2");
    runUpdate({ env: { KILL_ON: "up -d" } });
    // Máy vừa bật lại, chưa có mạng.
    renameSync(join(root, "origin.git"), join(root, "offline.git"));
    expect(runUpdate().calls).toEqual([]);
    renameSync(join(root, "offline.git"), join(root, "origin.git"));
    expect(runUpdate().calls).toEqual(expect.arrayContaining(["backup", "docker compose up -d --wait"]));
    expect(runUpdate().calls).toEqual([]);
  });

  it("làm xong bản dở dù bản mới hơn chưa qua CI", () => {
    const interrupted = pushNewVersion("v2");
    runUpdate({ env: { KILL_ON: "up -d" } });
    pushNewVersion("v3");
    const { calls } = runUpdate({ env: { CI_RESPONSE: ciResponse("completed", "failure") } });
    expect(calls).toContain("docker compose up -d --wait");
    expect(git(server, "rev-parse", "HEAD")).toBe(interrupted);
  });

  it("không chạy khi có người đang giữ khóa để thao tác tay", () => {
    pushNewVersion("v2");
    const update = `bash '${join(server, "scripts/auto-update.sh")}' --retry`;
    const holdLockAndRun = `exec 9> .git/auto-update.lock; flock 9; ${update} 9>&-`;
    const { status, stdout } = spawnSync("bash", ["-c", holdLockAndRun], { cwd: server, encoding: "utf8" });
    expect(status).toBe(1);
    expect(stdout).toContain("Đang có lượt cập nhật hoặc thao tác tay khác");
  });

  it("mất mạng thì bỏ lượt này, lượt sau thử lại", () => {
    pushNewVersion("v2");
    const { calls, output } = runUpdate({ env: { CI_RESPONSE: "không phải JSON" } });
    expect(calls).toEqual([]);
    expect(output).toBe("Không kiểm tra được bản mới, lượt sau thử lại.\n");
    expect(runUpdate().calls).toContain("docker compose up -d --wait");
  });

  describe("nhánh theo UPDATE_BRANCH", () => {
    beforeEach(() => {
      git(author, "push", "-q", "origin", "HEAD:main");
      git(server, "fetch", "-q", "origin", "main");
      git(server, "switch", "-q", "-c", "main", "origin/main");
      writeFileSync(join(server, ".env"), "DB_PASSWORD=x\nUPDATE_BRANCH=main\n");
    });

    it("máy theo main thì bỏ qua bản mới của develop", () => {
      pushNewVersion("v2");
      expect(runUpdate().calls).toEqual([]);
    });

    it("máy theo main thì cập nhật khi main có bản mới", () => {
      pushNewVersion("v2");
      git(author, "push", "-q", "origin", "develop:main");
      expect(runUpdate().calls).toContain("docker compose up -d --wait");
      expect(git(server, "rev-parse", "HEAD")).toBe(git(author, "rev-parse", "HEAD"));
    });

    it("biến môi trường được ưu tiên hơn .env", () => {
      git(server, "switch", "-q", "develop");
      pushNewVersion("v2");
      expect(runUpdate({ env: { UPDATE_BRANCH: "develop" } }).calls).toContain("docker compose up -d --wait");
    });
  });

  it("UPDATE_BRANCH không phải develop hay main thì báo lỗi, không cập nhật", () => {
    writeFileSync(join(server, ".env"), 'UPDATE_BRANCH="release"\n');
    pushNewVersion("v2");
    const { calls, output, status } = runUpdate();
    expect(status).toBe(1);
    expect(calls).toEqual([]);
    expect(output).toContain('UPDATE_BRANCH="release" không hợp lệ');
  });

  describe("khung giờ UPDATE_HOURS", () => {
    beforeEach(() => writeFileSync(join(server, ".env"), "UPDATE_HOURS=22-6\n"));

    it.each(["14", "06", "21"])("lúc %s giờ thì bỏ qua lượt", (hour) => {
      pushNewVersion("v2");
      expect(runUpdate({ env: { FAKE_HOUR: hour } }).calls).toEqual([]);
    });

    it.each(["22", "23", "00", "03", "05"])("lúc %s giờ thì cập nhật", (hour) => {
      pushNewVersion("v2");
      expect(runUpdate({ env: { FAKE_HOUR: hour } }).calls).toContain("docker compose up -d --wait");
    });

    it("khung giờ trong ngày (9-17) cũng tính đúng", () => {
      writeFileSync(join(server, ".env"), "UPDATE_HOURS=9-17\n");
      pushNewVersion("v2");
      expect(runUpdate({ env: { FAKE_HOUR: "08" } }).calls).toEqual([]);
      expect(runUpdate({ env: { FAKE_HOUR: "09" } }).calls).toContain("docker compose up -d --wait");
    });

    it("--now chạy ngay ngoài khung giờ", () => {
      pushNewVersion("v2");
      expect(runUpdate({ args: ["--now"], env: { FAKE_HOUR: "14" } }).calls).toContain("docker compose up -d --wait");
    });

    it("bản dở vẫn được làm xong ngoài khung giờ", () => {
      pushNewVersion("v2");
      runUpdate({ env: { FAKE_HOUR: "23", KILL_ON: "up -d" } });
      expect(runUpdate({ env: { FAKE_HOUR: "14" } }).calls).toContain("docker compose up -d --wait");
    });

    it("sai dạng thì báo lỗi và không cập nhật", () => {
      writeFileSync(join(server, ".env"), "UPDATE_HOURS=toi\n");
      pushNewVersion("v2");
      const { calls, output } = runUpdate({ env: { FAKE_HOUR: "23" } });
      expect(calls).toEqual([]);
      expect(output).toContain('UPDATE_HOURS="toi" không đúng dạng');
    });
  });

  it("không tự cập nhật khi vừa quay lui bằng tay", () => {
    git(server, "switch", "-q", "--detach", "HEAD");
    pushNewVersion("v2");
    expect(runUpdate().calls).toEqual([]);
  });
});
