import type { LcdAccount } from "./lcd-accounts";

/** Lọc theo tên hoặc tên đăng nhập, không phân biệt hoa thường và dấu; gõ tắt "LCĐ" cũng tìm được. */
export function searchAccounts(accounts: LcdAccount[], query: string): LcdAccount[] {
  const keyword = normalize(query);
  return accounts.filter(({ unitName, username }) => {
    const shortName = unitName.replace("Liên chi đoàn", "LCĐ");
    return normalize(`${unitName} ${shortName} ${username}`).includes(keyword);
  });
}

function normalize(text: string): string {
  return text.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replaceAll("đ", "d");
}
