import { expect, it } from "vitest";

import type { LcdAccount } from "./lcd-accounts";
import { searchAccounts } from "./search";

const account = (unitName: string, username: string): LcdAccount => ({
  id: username, unitId: username, unitName, username, driveFolderUrl: null, lastLoginAt: null,
});
const accounts = [account("LCĐ khoa Điện", "lcd.dien"), account("LCĐ khoa Cơ khí", "lcd.ck")];

it.each([
  ["", ["lcd.dien", "lcd.ck"]],
  ["dien", ["lcd.dien"]],
  [" ĐIỆN ", ["lcd.dien"]],
  ["co khi", ["lcd.ck"]],
  ["lcd.ck", ["lcd.ck"]],
  ["LCĐ", ["lcd.dien", "lcd.ck"]],
  ["xây dựng", []],
])("tìm %j", (query, expected) => {
  expect(searchAccounts(accounts, query).map(({ username }) => username)).toEqual(expected);
});
