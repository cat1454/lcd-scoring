import {
  KIEU_CHAM_DIEM,
  type KetQuaKiemTra,
  type KieuChamDiem,
  type LoiKiemTra,
  type ThamSoChamDiem,
} from "./types";
import {
  checkNonEmptyString,
  checkNumber,
  checkOptionalCachGopDot,
  checkOptionalNonEmptyString,
  checkOptionalString,
  checkPositiveInteger,
  checkStringArray,
  checkTierList,
  checkToanTuNguong,
  isPlainObject,
  joinPath,
  pushError,
} from "./validate-helpers";

type RuleValidator = (raw: Record<string, unknown>, errors: LoiKiemTra[]) => void;

function validateK1(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  checkNumber(raw.diem, "diem", errors, "nonNegative");
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateK2(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  const tran = checkNumber(raw.tran, "tran", errors, "nonNegative");
  checkTierList(raw.bac, "bac", errors, tran);
  if (raw.luatDem !== undefined) {
    if (!isPlainObject(raw.luatDem)) {
      pushError(errors, "luatDem", "Luật đếm phải là một đối tượng.");
    } else if (raw.luatDem.toiDaMoiTuan !== undefined) {
      checkPositiveInteger(raw.luatDem.toiDaMoiTuan, "luatDem.toiDaMoiTuan", errors);
    }
  }
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateK3(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  const tran = checkNumber(raw.tran, "tran", errors, "nonNegative");
  checkNonEmptyString(raw.tuSo, "tuSo", errors);
  checkNonEmptyString(raw.mauSo, "mauSo", errors);
  checkOptionalCachGopDot(raw.cachGopNhieuDot, "cachGopNhieuDot", errors);
  checkTierList(raw.bac, "bac", errors, tran);
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateK4SubK3(
  sub: Record<string, unknown>,
  path: string,
  parentTran: number | undefined,
  errors: LoiKiemTra[],
): void {
  checkNonEmptyString(sub.tuSo, joinPath(path, "tuSo"), errors);
  checkNonEmptyString(sub.mauSo, joinPath(path, "mauSo"), errors);
  checkOptionalCachGopDot(sub.cachGopNhieuDot, joinPath(path, "cachGopNhieuDot"), errors);
  let effectiveCap = parentTran;
  if (sub.tran !== undefined) {
    const subTran = checkNumber(sub.tran, joinPath(path, "tran"), errors, "nonNegative");
    if (subTran !== undefined && parentTran !== undefined && subTran > parentTran) {
      pushError(
        errors,
        joinPath(path, "tran"),
        `Trần quy tắc con (${subTran}) không được vượt trần của hình thức (${parentTran}).`,
      );
    }
    if (subTran !== undefined) {
      effectiveCap = parentTran !== undefined ? Math.min(subTran, parentTran) : subTran;
    }
  }
  checkTierList(sub.bac, joinPath(path, "bac"), errors, effectiveCap);
}

function validateK4SubRule(
  item: unknown,
  path: string,
  parentTran: number | undefined,
  errors: LoiKiemTra[],
): void {
  if (!isPlainObject(item)) {
    pushError(errors, path, "Cấu hình hình thức tham gia phải là một đối tượng.");
    return;
  }
  checkStringArray(item.minhChung, joinPath(path, "minhChung"), errors, true);
  checkOptionalString(item.ghiChu, joinPath(path, "ghiChu"), errors);
  if (item.kieu === "DAT_KHONG_DAT") {
    const diem = checkNumber(item.diem, joinPath(path, "diem"), errors, "nonNegative");
    if (diem !== undefined && parentTran !== undefined && diem > parentTran) {
      pushError(
        errors,
        joinPath(path, "diem"),
        `Điểm hình thức (${diem}) không được vượt trần (${parentTran}).`,
      );
    }
    return;
  }
  if (item.kieu === "BAC_THEO_TY_LE") {
    validateK4SubK3(item, path, parentTran, errors);
    return;
  }
  const msg =
    item.kieu === "THEO_HINH_THUC"
      ? "Không cho phép lồng kiểu THEO_HINH_THUC trong THEO_HINH_THUC."
      : "Kiểu quy tắc con chỉ hỗ trợ DAT_KHONG_DAT hoặc BAC_THEO_TY_LE.";
  pushError(errors, joinPath(path, "kieu"), msg);
}

function validateK4(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  const tran = checkNumber(raw.tran, "tran", errors, "nonNegative");
  if (!isPlainObject(raw.hinhThuc)) {
    pushError(errors, "hinhThuc", "Danh sách hình thức phải là một đối tượng không rỗng.");
  } else {
    const entries = Object.entries(raw.hinhThuc);
    if (entries.length === 0) {
      pushError(errors, "hinhThuc", "Phải có ít nhất một hình thức tham gia.");
    }
    for (const [key, value] of entries) {
      const subPath = joinPath("hinhThuc", key);
      if (key.trim().length === 0) {
        pushError(errors, "hinhThuc", "Mã/tên hình thức không được rỗng.");
      }
      validateK4SubRule(value, subPath, tran, errors);
    }
  }
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateK5Group(
  item: unknown,
  path: string,
  tran: number | undefined,
  errors: LoiKiemTra[],
): void {
  if (!isPlainObject(item)) {
    pushError(errors, path, "Mỗi nhóm quy mô phải là một đối tượng.");
    return;
  }
  if (!isPlainObject(item.dieuKien)) {
    pushError(errors, joinPath(path, "dieuKien"), "Điều kiện ngưỡng phải là một đối tượng.");
  } else {
    checkToanTuNguong(item.dieuKien.toanTu, joinPath(path, "dieuKien.toanTu"), errors);
    checkNumber(item.dieuKien.nguong, joinPath(path, "dieuKien.nguong"), errors, "positive");
  }
  checkTierList(item.bac, joinPath(path, "bac"), errors, tran);
}

function validateK5(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  const tran = checkNumber(raw.tran, "tran", errors, "nonNegative");
  if (!isPlainObject(raw.phanNhom)) {
    pushError(errors, "phanNhom", "Cấu hình phân nhóm phải là một đối tượng.");
  } else {
    checkNonEmptyString(raw.phanNhom.thuocTinh, "phanNhom.thuocTinh", errors);
    checkNonEmptyString(raw.phanNhom.ngayChot, "phanNhom.ngayChot", errors);
  }
  checkOptionalNonEmptyString(raw.tuSo, "tuSo", errors);
  checkOptionalNonEmptyString(raw.mauSo, "mauSo", errors);
  if (!Array.isArray(raw.nhom) || raw.nhom.length === 0) {
    pushError(errors, "nhom", "Danh sách nhóm quy mô phải là mảng không rỗng.");
  } else {
    for (let i = 0; i < raw.nhom.length; i += 1) {
      validateK5Group(raw.nhom[i], `nhom[${i}]`, tran, errors);
    }
  }
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateK6(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  checkNumber(raw.tran, "tran", errors, "nonNegative");
  if (!Array.isArray(raw.diemTheoLan) || raw.diemTheoLan.length === 0) {
    pushError(errors, "diemTheoLan", "Danh sách điểm theo lần phải là mảng không rỗng.");
  } else {
    for (let i = 0; i < raw.diemTheoLan.length; i += 1) {
      checkNumber(raw.diemTheoLan[i], `diemTheoLan[${i}]`, errors, "nonNegative");
    }
  }
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateK7TheoLoai(value: unknown, errors: LoiKiemTra[]): void {
  if (!isPlainObject(value)) {
    pushError(errors, "diemTheoLoai", "Bảng đơn giá theo loại phải là một đối tượng không rỗng.");
    return;
  }
  const entries = Object.entries(value);
  if (entries.length === 0) {
    pushError(errors, "diemTheoLoai", "Phải có ít nhất một loại mục.");
    return;
  }
  for (const [key, unitScore] of entries) {
    if (key.trim().length === 0) {
      pushError(errors, "diemTheoLoai", "Tên loại mục không được rỗng.");
    }
    checkNumber(unitScore, joinPath("diemTheoLoai", key), errors, "positive");
  }
}

function validateK7(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  checkNumber(raw.tran, "tran", errors, "nonNegative");
  const hasChung = raw.diemMoiMuc !== undefined;
  const hasTheoLoai = raw.diemTheoLoai !== undefined;
  if (!hasChung && !hasTheoLoai) {
    pushError(errors, "diemMoiMuc", "Phải khai báo đúng một trong hai: diemMoiMuc hoặc diemTheoLoai.");
  } else if (hasChung && hasTheoLoai) {
    pushError(errors, "diemTheoLoai", "Không được khai báo đồng thời cả diemMoiMuc và diemTheoLoai.");
  } else if (hasChung) {
    checkNumber(raw.diemMoiMuc, "diemMoiMuc", errors, "positive");
  } else {
    validateK7TheoLoai(raw.diemTheoLoai, errors);
  }
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateK8(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  const tran = checkNumber(raw.tran, "tran", errors, "nonNegative");
  const isMax = raw.cachGop === "max";
  if (raw.cachGop !== "max" && raw.cachGop !== "sum") {
    pushError(errors, "cachGop", "Cách gộp hạng giải phải là max hoặc sum.");
  }
  if (!isPlainObject(raw.diemHang)) {
    pushError(errors, "diemHang", "Bảng điểm các hạng phải là một đối tượng.");
  } else {
    const ranks = ["nhat", "nhi", "ba", "kk"] as const;
    for (const rank of ranks) {
      const score = checkNumber(raw.diemHang[rank], `diemHang.${rank}`, errors, "nonNegative");
      if (isMax && score !== undefined && tran !== undefined && score > tran) {
        pushError(
          errors,
          `diemHang.${rank}`,
          `Điểm hạng ${rank} (${score}) không được vượt trần (${tran}) ở chế độ max.`,
        );
      }
    }
  }
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateK9(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  const tran = checkNumber(raw.tran, "tran", errors, "nonNegative");
  if (!Array.isArray(raw.muc) || raw.muc.length === 0) {
    pushError(errors, "muc", "Danh sách mức định tính phải là mảng không rỗng.");
  } else {
    const seenCodes = new Set<string>();
    for (let i = 0; i < raw.muc.length; i += 1) {
      const item = raw.muc[i];
      const path = `muc[${i}]`;
      if (!isPlainObject(item)) {
        pushError(errors, path, "Mỗi mức định tính phải là một đối tượng.");
        continue;
      }
      const ma = checkNonEmptyString(item.ma, `${path}.ma`, errors);
      if (ma !== undefined) {
        const normalized = ma.trim();
        if (seenCodes.has(normalized)) {
          pushError(errors, `${path}.ma`, `Trùng mã mức "${normalized}".`);
        } else {
          seenCodes.add(normalized);
        }
      }
      checkNonEmptyString(item.moTa, `${path}.moTa`, errors);
      const diem = checkNumber(item.diem, `${path}.diem`, errors, "nonNegative");
      if (diem !== undefined && tran !== undefined && diem > tran) {
        pushError(errors, `${path}.diem`, `Điểm mức (${diem}) không được vượt trần (${tran}).`);
      }
    }
  }
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateK10(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  checkNumber(raw.diemTruMoiLan, "diemTruMoiLan", errors, "positive");
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

function validateNhapTrucTiep(raw: Record<string, unknown>, errors: LoiKiemTra[]): void {
  checkNumber(raw.tran, "tran", errors, "nonNegative");
  checkOptionalString(raw.ghiChu, "ghiChu", errors);
}

const RULE_VALIDATORS: Record<KieuChamDiem, RuleValidator> = {
  DAT_KHONG_DAT: validateK1,
  BAC_THEO_SO_LUONG: validateK2,
  BAC_THEO_TY_LE: validateK3,
  THEO_HINH_THUC: validateK4,
  BAC_THEO_QUY_MO: validateK5,
  DIEM_THEO_LAN: validateK6,
  MOI_MUC_CO_TRAN: validateK7,
  THEO_HANG_GIAI: validateK8,
  MUC_DINH_TINH: validateK9,
  TRU_DIEM_VI_PHAM: validateK10,
  NHAP_TRUC_TIEP: validateNhapTrucTiep,
};

function isKieuChamDiem(value: unknown): value is KieuChamDiem {
  return typeof value === "string" && KIEU_CHAM_DIEM.includes(value as KieuChamDiem);
}

/**
 * Kiểm tra tính hợp lệ của tham số quy tắc chấm điểm (K1–K10 và Nhập điểm trực tiếp).
 * Trả về kết quả discriminated union với kiểu đã thu hẹp hoặc danh sách lỗi tiếng Việt.
 */
export function kiemTraThamSoChamDiem(input: unknown): KetQuaKiemTra<ThamSoChamDiem> {
  if (!isPlainObject(input)) {
    return {
      hopLe: false,
      loi: [{ duongDan: "", thongBao: "Tham số chấm điểm phải là một đối tượng JSON." }],
    };
  }
  if (!isKieuChamDiem(input.kieu)) {
    return {
      hopLe: false,
      loi: [{ duongDan: "kieu", thongBao: "Kiểu quy tắc chấm điểm không hợp lệ." }],
    };
  }
  const errors: LoiKiemTra[] = [];
  RULE_VALIDATORS[input.kieu](input, errors);
  if (errors.length > 0) {
    return { hopLe: false, loi: errors };
  }
  return { hopLe: true, duLieu: input as unknown as ThamSoChamDiem };
}
