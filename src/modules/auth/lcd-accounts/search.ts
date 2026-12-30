import type { LcdAccount } from "./lcd-accounts";

/** Lọc theo tên LCĐ hoặc tên đăng nhập, không phân biệt hoa thường và dấu. */
export function searchAccounts(accounts: LcdAccount[], query: string): LcdAccount[] {
  const keyword = normalize(query);
  return accounts.filter(({ unitName, username }) => normalize(`${unitName} ${username}`).includes(keyword));
}

function normalize(text: string): string {
  return text.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replaceAll("đ", "d");
}
