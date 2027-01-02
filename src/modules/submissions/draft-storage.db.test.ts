import "dotenv/config";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createAccounts, createTestDatabase, createYear, type Database, points, type Year } from "@/prisma/test-database";

import { listItems } from "./completeness";
import { type ActivityDraft, adoptSavedIds, type DeclarationDraft } from "./declaration";
import { getDeclarationVersion } from "./declaration-version";
import { readDossierContents } from "./dossier-contents";
import { runOnDossier, saveDeclaration, saveScores, writeEntry } from "./draft-storage";
import { pickChangedScores } from "./self-scoring";
import type { ConditionEntry } from "./types";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
/** Mục của test-database: hai mục thường và một mục chấm theo hình thức. */
const FIRST = "TC1.ND1.1";
const SECOND = "TC1.ND1.2";
const BY_MODE = "TC1.ND1.4";
const REPORT = "Báo cáo tổng kết";

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;
const accountIds: Record<string, string> = {};
/** Mỗi test một năm học riêng, năm sau lớn hơn năm trước nên luôn là năm mới nhất. */
let startYear = 2100;
let year: Year;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  schoolUnionId = await createAccounts(db);
  for (const { id, unitId } of await db.orm.public.Account.where({ role: "lcd" }).all()) accountIds[unitId!] = id;
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

beforeEach(async () => {
  if (!adminUrl) return;
  startYear += 1;
  year = await createYear(db, startYear);
  await db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id }).updateFirst(finalization());
});

const finalization = () => ({ finalizedAt: new Date(), finalizedById: schoolUnionId });
const owner = (unitId: string) => ({ unitId, accountId: accountIds[unitId], schoolYear: year.period.schoolYear });
/** lcd-cntt đã có hồ sơ, lcd-xaydung thì chưa. */
const OPENED = "lcd-cntt";
const UNOPENED = "lcd-xaydung";

const link = (name: string, evidenceNames = [REPORT]) => ({ url: `https://drive.google.com/${name}`, evidenceNames });
const activity = (changes: Partial<ActivityDraft> = {}): ActivityDraft => ({
  id: "new-1", name: "Hành trình về địa chỉ đỏ", heldOn: "2126-10-12", postUrl: "", ...changes,
});
const draft = (changes: Partial<DeclarationDraft> = {}): DeclarationDraft => ({ links: [link("bao-cao")], activities: [], ...changes });

/** Mặc định như vừa mở màn rồi lưu ngay. */
const declare = async (code: string, changes?: Partial<DeclarationDraft>, unitId = OPENED) =>
  declareFrom(await readEntry(code, unitId), code, changes, unitId);
/** Lưu từ màn đang mở với bản kê khai `opened`. */
const declareFrom = (opened: ConditionEntry, code: string, changes?: Partial<DeclarationDraft>, unitId = OPENED) =>
  saveDeclaration(db, owner(unitId), code, { ...draft(changes), openedVersion: getDeclarationVersion(opened) });
const score = (scores: Record<string, string>, unitId = OPENED) => saveScores(db, owner(unitId), scores);

async function readEntry(code: string, unitId = OPENED): Promise<ConditionEntry> {
  const contents = await readDossierContents(db, unitId);
  return listItems(contents!).find((item) => item.code === code)!.entry;
}

const listDossiers = (unitId: string) => db.orm.public.Dossier.where({ periodId: year.period.id, unitId }).all();
const listSubmissions = () => db.orm.public.EntrySubmission.where({ dossierId: year.dossiers.cntt.id }).all();
const listActivities = () => db.orm.public.Activity.where({ dossierId: year.dossiers.cntt.id }).all();

/** Gửi mọi bản nháp của lcd-cntt mà không cần nhập điểm; `isWithdrawn` là gửi rồi rút. */
async function submitDrafts({ isWithdrawn = false } = {}) {
  const dossierId = year.dossiers.cntt.id;
  const { id } = await db.orm.public.DossierSubmission.create({
    dossierId, round: 1, boardConfirmed: true, submittedById: accountIds[OPENED],
    ...(isWithdrawn && { withdrawnAt: new Date(), withdrawnById: accountIds[OPENED], withdrawalReason: "Sửa minh chứng" }),
  });
  await db.orm.public.EntrySubmission.where({ dossierId }).updateAll({ dossierSubmissionId: id });
  await db.orm.public.DossierEntry.where({ dossierId }).updateAll({ status: isWithdrawn ? "not_submitted" : "submitted" });
}

describe.skipIf(!adminUrl)("mở hồ sơ", () => {
  it("tạo ở lần lưu đầu, lần sau dùng lại", async () => {
    await declare(FIRST, {}, UNOPENED);
    await declare(SECOND, {}, UNOPENED);

    expect(await listDossiers(UNOPENED)).toMatchObject([{ criteriaSetId: year.criteriaSet.id }]);
  });

  it("hai lần lưu cùng lúc chỉ tạo một hồ sơ và giữ đủ cả hai", async () => {
    await Promise.all([declare(FIRST, {}, UNOPENED), declare(SECOND, {}, UNOPENED)]);

    expect(await listDossiers(UNOPENED)).toHaveLength(1);
    expect((await readEntry(FIRST, UNOPENED)).links).toHaveLength(1);
    expect((await readEntry(SECOND, UNOPENED)).links).toHaveLength(1);
  });

  it("lưu đúng lúc Đoàn trường đang chốt thì chờ rồi dùng phiên bản mới", async () => {
    let saving: Promise<unknown> = Promise.resolve();
    const versionTwo = await db.transaction(async (tx) => {
      await tx.orm.public.EvaluationPeriod.where({ id: year.period.id }).forUpdate().first();
      saving = declare(FIRST, {}, UNOPENED).catch((error: Error) => error.message);
      await new Promise((resolve) => setTimeout(resolve, 200));
      return tx.orm.public.CriteriaSet.create({
        periodId: year.period.id, version: 2, bonusCap: points(1), ...finalization(),
      });
    });

    // Bản mới trong test không có điều kiện nào, nên bị từ chối chứng tỏ đã xét theo bản mới.
    expect(versionTwo.version).toBe(2);
    expect(await saving).toMatch(/không kê khai điều kiện này/);
    expect(await listDossiers(UNOPENED)).toEqual([]);
  });

  it("dữ liệu bị từ chối thì không tạo hồ sơ", async () => {
    await expect(declare(FIRST, { links: [{ ...link("x"), url: "https://evil.com" }] }, UNOPENED)).rejects.toThrow(/không phải Google Drive/);
    expect(await listDossiers(UNOPENED)).toEqual([]);
  });

  it("chưa chốt bộ tiêu chí thì từ chối kèm lý do", async () => {
    await db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id }).updateFirst({ finalizedAt: null, finalizedById: null });
    await expect(declareFrom({ links: [], activities: [] }, FIRST, {}, UNOPENED)).rejects.toThrow(/chưa chốt bộ tiêu chí/);
  });
});

describe.skipIf(!adminUrl)("lưu kê khai", () => {
  it("trả về đúng phần vừa lưu, đọc lại vẫn thế", async () => {
    const saved = await declare(FIRST, { links: [link("a"), link("b", [])], activities: [activity({ postUrl: "https://facebook.com/1" })] });

    expect(saved).toEqual({
      links: [link("a"), link("b", [])],
      activities: [{ id: expect.stringMatching(/^[0-9a-f-]{36}$/), name: "Hành trình về địa chỉ đỏ", heldOn: "2126-10-12", postUrl: "https://facebook.com/1" }],
    });
    expect(await readEntry(FIRST)).toEqual(saved);
  });

  it("lưu lại thì sửa chính bản nháp đó, bỏ link và hoạt động đã xóa", async () => {
    await declare(FIRST, { links: [link("a"), link("b")], activities: [activity()] });
    const [kept] = await db.orm.public.EvidenceLink.where({ url: link("b").url }).all();
    await declare(FIRST, { links: [link("b", []), link("c")] });

    expect(await listSubmissions()).toHaveLength(1);
    expect(await readEntry(FIRST)).toEqual({ links: [link("b", []), link("c")], activities: [] });
    expect(await db.orm.public.EvidenceLink.where({ id: kept.id }).first()).toMatchObject({ addedAt: kept.addedAt });
    expect(await listActivities()).toEqual([]);
  });

  it("đổi hình thức thì giữ điểm tự chấm đã nhập", async () => {
    await declare(BY_MODE, { participationMode: "self_organized", links: [link("ke-hoach", ["Kế hoạch đã duyệt"])] });
    await score({ [BY_MODE]: "3" });
    await declare(BY_MODE, { participationMode: "joined" });

    expect(await readEntry(BY_MODE)).toEqual({ participationMode: "joined", links: [], activities: [], selfScore: 3 });
  });

  it("không ghi nhật ký", async () => {
    const count = async () => (await db.orm.public.AuditLog.all()).length;
    const before = await count();
    await declare(FIRST, {}, UNOPENED);
    expect(await count()).toBe(before);
  });

  it("không đụng tới hồ sơ của đơn vị khác, kể cả khi gửi mã hoạt động của họ", async () => {
    const { activities: [theirs] } = await declare(FIRST, { activities: [activity()] });
    const mine = await declare(FIRST, { activities: [activity({ id: theirs.id, name: "Đổi tên" })] }, UNOPENED);

    expect(mine.activities[0].id).not.toBe(theirs.id);
    expect((await readEntry(FIRST)).activities).toEqual([theirs]);
  });
});

describe.skipIf(!adminUrl)("hai người cùng mở một điều kiện", () => {
  let opened: ConditionEntry;

  beforeEach(async () => {
    opened = await declare(FIRST);
  });

  it("người lưu sau bị từ chối, phần người trước còn nguyên", async () => {
    const saved = await declareFrom(opened, FIRST, { links: [link("bao-cao"), link("nguoi-truoc")], activities: [activity()] });

    await expect(declareFrom(opened, FIRST, { links: [link("nguoi-sau")] })).rejects.toThrow(
      /^Phần kê khai của điều kiện 1\.1 đã được sửa sau khi màn này mở.*tải lại trang/,
    );
    expect(await readEntry(FIRST)).toEqual(saved);
  });

  it("lưu cùng lúc thì chỉ một người lưu được, kể cả khi chưa có hồ sơ", async () => {
    const blank = await readEntry(FIRST, UNOPENED);
    for (const [from, unitId] of [[opened, OPENED], [blank, UNOPENED]] as const) {
      const results = await Promise.allSettled(
        ["a", "b"].map((name) => declareFrom(from, FIRST, { links: [link(name)] }, unitId)),
      );
      expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
      expect((await readEntry(FIRST, unitId)).links).toHaveLength(1);
    }
  });

  it("người kia chỉ lưu điểm hoặc sửa điều kiện khác thì vẫn lưu được", async () => {
    await score({ [FIRST]: "2" });
    await declare(SECOND);
    await declareFrom(opened, FIRST, { links: [link("moi")] });

    expect(await readEntry(FIRST)).toMatchObject({ links: [link("moi")], selfScore: 2 });
  });

  it("lưu được rồi mà mất trả lời của máy chủ thì bấm lưu lại không báo trùng, không tạo thêm hoạt động", async () => {
    const changes = { links: [link("moi"), link("bao-cao")], activities: [activity()] };
    const saved = await declareFrom(opened, FIRST, changes);

    expect(await declareFrom(opened, FIRST, changes)).toEqual(saved);
    expect(await listActivities()).toHaveLength(1);
  });
});

describe.skipIf(!adminUrl)("màn mở từ năm học cũ", () => {
  it("không lưu kê khai và điểm vào hồ sơ năm mới, kể cả khi năm mới chưa chốt bộ tiêu chí", async () => {
    const oldOwner = owner(OPENED);
    const oldEntry = await declare(FIRST);
    startYear += 1;
    year = await createYear(db, startYear);

    const reason = `Màn này mở từ năm học ${oldOwner.schoolYear}, nay đã sang năm học ${year.period.schoolYear}. Tải lại trang rồi làm tiếp.`;
    const input = { ...draft(), openedVersion: getDeclarationVersion(oldEntry) };
    await expect(saveDeclaration(db, oldOwner, FIRST, input)).rejects.toThrow(reason);
    await expect(saveScores(db, oldOwner, { [FIRST]: "3" })).rejects.toThrow(reason);
    await db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id }).updateFirst(finalization());
    await expect(saveDeclaration(db, oldOwner, FIRST, input)).rejects.toThrow(reason);
    expect(await listSubmissions()).toEqual([]);
  });
});

describe.skipIf(!adminUrl)("sửa tiếp trong lúc đang lưu", () => {
  it("lưu lại vẫn chỉ một hoạt động, kể cả khi đã gắn ở điều kiện khác", async () => {
    const sent = [activity()];
    const saved = await declare(FIRST, { activities: sent });
    const edited = adoptSavedIds([activity({ postUrl: "https://facebook.com/1" })], sent, saved.activities);
    await declare(SECOND, { activities: [activity({ id: saved.activities[0].id })] });

    await declareFrom(saved, FIRST, { activities: edited });

    expect(await listActivities()).toMatchObject([{ id: saved.activities[0].id, postUrl: "https://facebook.com/1" }]);
  });
});

describe.skipIf(!adminUrl)("hoạt động dùng chung", () => {
  let shared: { id: string };

  beforeEach(async () => {
    [shared] = (await declare(FIRST, { activities: [activity()] })).activities;
  });

  it("gắn thêm vẫn là một bản ghi, không ghi đè tên và ngày, chỉ bổ sung link còn trống", async () => {
    await declare(SECOND, { activities: [{ id: shared.id, name: "Tên khác", heldOn: "2126-11-01", postUrl: "https://facebook.com/1" }] });

    const expected = { id: shared.id, name: "Hành trình về địa chỉ đỏ", heldOn: "2126-10-12", postUrl: "https://facebook.com/1" };
    expect((await readEntry(FIRST)).activities).toEqual([expected]);
    expect((await readEntry(SECOND)).activities).toEqual([expected]);
    expect(await listActivities()).toHaveLength(1);

    await declare(SECOND, { activities: [{ ...expected, postUrl: "https://facebook.com/2" }] });
    expect((await readEntry(FIRST)).activities).toEqual([expected]);
  });

  it("chỉ gắn một nơi thì sửa được, và gỡ ở một nơi không mất ở nơi kia", async () => {
    await declare(FIRST, { activities: [activity({ id: shared.id, name: "Tên đã sửa" })] });
    await declare(SECOND, { activities: [activity({ id: shared.id, name: "Tên đã sửa" })] });
    await declare(FIRST, { activities: [] });

    expect((await readEntry(SECOND)).activities).toMatchObject([{ id: shared.id, name: "Tên đã sửa" }]);
  });
});

describe.skipIf(!adminUrl)("lưu điểm tự chấm", () => {
  beforeEach(async () => {
    await declare(FIRST);
    await declare(SECOND);
  });

  it("lưu được khi còn ô trống, giữ nguyên phần kê khai; xóa trống thì bỏ điểm", async () => {
    await score({ [FIRST]: "0", [SECOND]: "" });
    expect(await readEntry(FIRST)).toEqual({ links: [link("bao-cao")], activities: [], selfScore: 0 });
    expect((await readEntry(SECOND)).selfScore).toBeUndefined();

    await score({ [FIRST]: " " });
    expect((await readEntry(FIRST)).selfScore).toBeUndefined();
    expect(await listSubmissions()).toHaveLength(2);
  });

  it("hai người cùng mở màn, mỗi người sửa một ô thì giữ đủ điểm của cả hai", async () => {
    const opened = listItems((await readDossierContents(db, OPENED))!);
    await score(pickChangedScores(opened, { [FIRST]: "2" }));
    await score(pickChangedScores(opened, { [SECOND]: "5" }));

    expect((await readEntry(FIRST)).selfScore).toBe(2);
    expect((await readEntry(SECOND)).selfScore).toBe(5);
  });

  it("một điểm sai thì không lưu điểm nào", async () => {
    await expect(score({ [FIRST]: "3", [SECOND]: "6" })).rejects.toThrow("Điều kiện 1.2: Vượt điểm tối đa là 5.");
    expect((await readEntry(FIRST)).selfScore).toBeUndefined();
  });

  it("từ chối điểm của điều kiện chưa đủ minh chứng", async () => {
    await expect(score({ "TC1.ND1.3": "1" })).rejects.toThrow(/không khớp với phần đã kê khai/);
  });
});

describe.skipIf(!adminUrl)("phần đã gửi", () => {
  let before: ConditionEntry;

  beforeEach(async () => {
    before = await declare(FIRST, { activities: [activity()] });
  });

  it("không sửa được minh chứng và điểm", async () => {
    await submitDrafts();

    await expect(declare(FIRST, { links: [] })).rejects.toThrow("Mục này đã nộp rồi.");
    await expect(score({ [FIRST]: "3" })).rejects.toThrow(/không khớp với phần đã kê khai/);
    expect(await readEntry(FIRST)).toEqual(before);
  });

  it("điều kiện khác vẫn kê khai và nhập điểm được", async () => {
    await submitDrafts();
    await declare(SECOND);
    await score({ [SECOND]: "5" });

    expect((await readEntry(SECOND)).selfScore).toBe(5);
  });

  it("gắn hoạt động đã gửi vào điều kiện khác thì không đổi nội dung đã gửi", async () => {
    await submitDrafts();
    await declare(SECOND, { activities: [{ ...activity(), id: before.activities[0].id, postUrl: "https://facebook.com/1" }] });

    expect(await readEntry(FIRST)).toEqual(before);
    expect((await readEntry(SECOND)).activities).toMatchObject([{ postUrl: "https://facebook.com/1" }]);
  });

  it("rút về rồi sửa thì tạo lần nộp mới, giữ nguyên lần đã gửi", async () => {
    await submitDrafts({ isWithdrawn: true });
    await declare(FIRST, { links: [link("moi")], activities: [activity({ id: before.activities[0].id, name: "Tên mới" })] });

    const submissions = await listSubmissions();
    expect(submissions.map(({ round, dossierSubmissionId }) => [round, dossierSubmissionId !== null]).sort()).toEqual([[1, true], [2, false]]);
    expect(await readEntry(FIRST)).toMatchObject({ links: [link("moi")], activities: [{ name: "Tên mới" }] });
    expect((await listActivities()).map(({ name }) => name).sort()).toEqual(["Hành trình về địa chỉ đỏ", "Tên mới"]);
    expect(await db.orm.public.EvidenceLink.where({ url: link("bao-cao").url, entrySubmissionId: submissions.find(({ round }) => round === 1)!.id }).all()).toHaveLength(1);
  });
});

describe.skipIf(!adminUrl)("nơi gọi quên xét trạng thái", () => {
  const rewrite = () =>
    runOnDossier(db, owner(OPENED), (context) => {
      const condition = context.items.find(({ code }) => code === FIRST)!;
      return writeEntry(context, condition, { links: [], activities: [] });
    });

  it.each(["submitted", "scored", "approved", "locked"] as const)("không ghi đè mục đang là %s", async (status) => {
    const before = await declare(FIRST);
    await submitDrafts();
    const scoring = status === "submitted" ? {} : { officialScore: points(1), scoredById: schoolUnionId, scoredAt: new Date() };
    await db.orm.public.DossierEntry.where({ dossierId: year.dossiers.cntt.id }).updateAll({ status, ...scoring });

    await expect(rewrite()).rejects.toThrow("Điều kiện 1.1 đã nộp hoặc đã chấm nên không sửa được.");
    expect(await readEntry(FIRST)).toEqual(before);
    expect(await listSubmissions()).toHaveLength(1);
  });

  it("mục bị trả lại thì vẫn ghi được", async () => {
    await declare(FIRST);
    await submitDrafts();
    await db.orm.public.DossierEntry.where({ dossierId: year.dossiers.cntt.id }).updateAll({ status: "needs_supplement" });

    await rewrite();
    expect((await readEntry(FIRST)).links).toEqual([]);
  });
});
