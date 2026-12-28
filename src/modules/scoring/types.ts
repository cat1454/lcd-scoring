/**
 * Định nghĩa kiểu dữ liệu thuần JSON cho tham số 10 kiểu quy tắc chấm điểm (K1–K10)
 * và kiểu Nhập điểm trực tiếp.
 *
 * Tất cả trường đều đặt tên theo quy ước camelCase, không dùng kiểu phi JSON
 * (Function, RegExp, Map, Set, Date, Infinity). Biên trên mở dùng `den?: number`.
 */

export const KIEU_CHAM_DIEM = [
  "DAT_KHONG_DAT",
  "BAC_THEO_SO_LUONG",
  "BAC_THEO_TY_LE",
  "THEO_HINH_THUC",
  "BAC_THEO_QUY_MO",
  "DIEM_THEO_LAN",
  "MOI_MUC_CO_TRAN",
  "THEO_HANG_GIAI",
  "MUC_DINH_TINH",
  "TRU_DIEM_VI_PHAM",
  "NHAP_TRUC_TIEP",
] as const;

export type KieuChamDiem = (typeof KIEU_CHAM_DIEM)[number];

/**
 * Một bậc điểm dùng chung cho K2 (số lượng), K3 (tỷ lệ %) và K5 (quy mô đơn vị).
 *
 * Quy ước mặc định khi tính điểm:
 * - `baoGomTu` mặc định là `true` (tính cả biên dưới: `[tu, ...`).
 * - `baoGomDen` mặc định là `false` (không tính biên trên: `..., den)`).
 * - Nếu giá trị đầu vào không khớp bất kỳ bậc nào trong bảng, điểm được tính là `0`.
 * - Biên trên mở để trống `den` (`undefined`), không dùng `Infinity`.
 * - Mốc bằng chính xác dùng `bang` và không đi kèm `tu`/`den`/`baoGomTu`/`baoGomDen`.
 */
export interface BacDiem {
  tu?: number;
  den?: number;
  baoGomTu?: boolean;
  baoGomDen?: boolean;
  bang?: number;
  diem: number;
}

/** K1: Đạt / không đạt. */
export interface ThamSoK1 {
  kieu: "DAT_KHONG_DAT";
  diem: number;
  ghiChu?: string;
}

/** Luật đếm bổ sung cho K2 (ví dụ giới hạn 1 bài/tuần cho điều kiện 1.1). */
export interface LuatDemSoLuong {
  toiDaMoiTuan?: number;
}

/** K2: Bậc theo số lượng. */
export interface ThamSoK2 {
  kieu: "BAC_THEO_SO_LUONG";
  bac: BacDiem[];
  luatDem?: LuatDemSoLuong;
  tran: number;
  ghiChu?: string;
}

/** Cách gộp nhiều đợt cho K3 (ví dụ trung bình cộng tỷ lệ của nhiều nghị quyết ở 2.1). */
export type CachGopNhieuDot = "trung_binh" | "tong_hop" | "min" | "max";

/** K3: Bậc theo tỷ lệ %. Không giới hạn biên <= 100 để hỗ trợ mức vượt 100% (như 6.3). */
export interface ThamSoK3 {
  kieu: "BAC_THEO_TY_LE";
  tuSo: string;
  mauSo: string;
  cachGopNhieuDot?: CachGopNhieuDot;
  bac: BacDiem[];
  tran: number;
  ghiChu?: string;
}

/** Quy tắc con kiểu K1 trong một hình thức tham gia của K4. */
export interface HinhThucK1 {
  kieu: "DAT_KHONG_DAT";
  diem: number;
  minhChung: string[];
  ghiChu?: string;
}

/** Quy tắc con kiểu K3 trong một hình thức tham gia của K4 (phục vụ kết hợp K4 + K3 như 6.3). */
export interface HinhThucK3 {
  kieu: "BAC_THEO_TY_LE";
  tuSo: string;
  mauSo: string;
  cachGopNhieuDot?: CachGopNhieuDot;
  bac: BacDiem[];
  tran?: number;
  minhChung: string[];
  ghiChu?: string;
}

/** Quy tắc con không đệ quy cho từng hình thức của K4 (cấm lồng K4 trong K4). */
export type HinhThucThamGia = HinhThucK1 | HinhThucK3;

/** K4: Theo hình thức tham gia (tên/mã hình thức là chuỗi không rỗng tùy cấu hình). */
export interface ThamSoK4 {
  kieu: "THEO_HINH_THUC";
  tran: number;
  hinhThuc: Record<string, HinhThucThamGia>;
  ghiChu?: string;
}

export type ToanTuNguong = ">=" | ">" | "<=" | "<";

/** Điều kiện ngưỡng phân nhóm quy mô có cấu trúc. */
export interface DieuKienNguong {
  toanTu: ToanTuNguong;
  nguong: number;
}

/** Cấu hình thuộc tính và mốc chốt để phân nhóm đơn vị (ví dụ `so_doan_vien`, `ngay_mo_ky`). */
export interface CauHinhPhanNhom {
  thuocTinh: string;
  ngayChot: string;
}

/** Một nhóm quy mô kèm bảng bậc điểm riêng trong K5. */
export interface NhomQuyMo {
  dieuKien: DieuKienNguong;
  bac: BacDiem[];
}

/** K5: Bậc theo quy mô đơn vị (ví dụ điều kiện 18.1). */
export interface ThamSoK5 {
  kieu: "BAC_THEO_QUY_MO";
  tran: number;
  phanNhom: CauHinhPhanNhom;
  tuSo?: string;
  mauSo?: string;
  nhom: NhomQuyMo[];
  ghiChu?: string;
}

/** K6: Điểm theo lần thứ (cộng dồn, cắt ở trần; ví dụ 6.1: `[1, 1, 2, 2]`). */
export interface ThamSoK6 {
  kieu: "DIEM_THEO_LAN";
  diemTheoLan: number[];
  tran: number;
  ghiChu?: string;
}

/** K7 dùng đơn giá chung cho mọi mục. */
export interface ThamSoK7DonGiaChung {
  kieu: "MOI_MUC_CO_TRAN";
  diemMoiMuc: number;
  diemTheoLoai?: never;
  tran: number;
  ghiChu?: string;
}

/** K7 dùng bảng đơn giá theo loại mục (tên loại là chuỗi không rỗng tùy cấu hình). */
export interface ThamSoK7TheoLoai {
  kieu: "MOI_MUC_CO_TRAN";
  diemMoiMuc?: never;
  diemTheoLoai: Record<string, number>;
  tran: number;
  ghiChu?: string;
}

/** K7: Mỗi mục × điểm, có trần (bắt buộc chọn đúng 1 trong 2 cách cấu hình đơn giá). */
export type ThamSoK7 = ThamSoK7DonGiaChung | ThamSoK7TheoLoai;

export interface DiemTheoHang {
  nhat: number;
  nhi: number;
  ba: number;
  kk: number;
}

export type CachGopHangGiai = "max" | "sum";

/** K8: Theo hạng giải (Nhất, Nhì, Ba, Khuyến khích). */
export interface ThamSoK8 {
  kieu: "THEO_HANG_GIAI";
  diemHang: DiemTheoHang;
  cachGop: CachGopHangGiai;
  tran: number;
  ghiChu?: string;
}

export interface MucDinhTinh {
  ma: string;
  moTa: string;
  diem: number;
}

/** K9: Mức định tính do cán bộ thẩm định chọn (ví dụ 9.1). */
export interface ThamSoK9 {
  kieu: "MUC_DINH_TINH";
  muc: MucDinhTinh[];
  tran: number;
  ghiChu?: string;
}

/** K10: Trừ điểm mỗi lần vi phạm (theo Q6, không tự thêm danh mục lỗi hay trường thừa). */
export interface ThamSoK10 {
  kieu: "TRU_DIEM_VI_PHAM";
  diemTruMoiLan: number;
  ghiChu?: string;
}

/** Nhập điểm trực tiếp (dự phòng cho quy tắc mới chưa mô hình hóa). */
export interface ThamSoNhapTrucTiep {
  kieu: "NHAP_TRUC_TIEP";
  tran: number;
  ghiChu?: string;
}

export type ThamSoChamDiem =
  | ThamSoK1
  | ThamSoK2
  | ThamSoK3
  | ThamSoK4
  | ThamSoK5
  | ThamSoK6
  | ThamSoK7
  | ThamSoK8
  | ThamSoK9
  | ThamSoK10
  | ThamSoNhapTrucTiep;

export interface LoiKiemTra {
  duongDan: string;
  thongBao: string;
}

export type KetQuaKiemTra<T> =
  | { hopLe: true; duLieu: T }
  | { hopLe: false; loi: LoiKiemTra[] };
