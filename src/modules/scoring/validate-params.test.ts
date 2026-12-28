import { expect, test } from "vitest";
import { kiemTraThamSoChamDiem } from "./index";
import type { ThamSoK4, ThamSoK5 } from "./index";

function expectInvalidPaths(input: unknown, expectedPaths: string[]): void {
  const result = kiemTraThamSoChamDiem(input);
  expect(result.hopLe).toBe(false);
  if (result.hopLe) return;
  const actualPaths = result.loi.map((e) => e.duongDan);
  for (const path of expectedPaths) {
    expect(actualPaths).toContain(path);
  }
}

test("từ chối đầu vào không phải đối tượng hoặc sai kieu", () => {
  expectInvalidPaths(null, [""]);
  expectInvalidPaths([], [""]);
  expectInvalidPaths("DAT_KHONG_DAT", [""]);
  expectInvalidPaths({}, ["kieu"]);
  expectInvalidPaths({ kieu: "KHONG_TON_TAI" }, ["kieu"]);
});

test("K1 DAT_KHONG_DAT hợp lệ và các ca lỗi tiêu biểu", () => {
  const ok = kiemTraThamSoChamDiem({ kieu: "DAT_KHONG_DAT", diem: 5 });
  expect(ok.hopLe).toBe(true);
  if (ok.hopLe && ok.duLieu.kieu === "DAT_KHONG_DAT") {
    expect(ok.duLieu.diem).toBe(5);
  }
  expect(kiemTraThamSoChamDiem({ kieu: "DAT_KHONG_DAT", diem: 0 }).hopLe).toBe(true);
  expectInvalidPaths({ kieu: "DAT_KHONG_DAT" }, ["diem"]);
  expectInvalidPaths({ kieu: "DAT_KHONG_DAT", diem: "5" }, ["diem"]);
  expectInvalidPaths({ kieu: "DAT_KHONG_DAT", diem: Number.NaN }, ["diem"]);
  expectInvalidPaths({ kieu: "DAT_KHONG_DAT", diem: Number.POSITIVE_INFINITY }, ["diem"]);
  expectInvalidPaths({ kieu: "DAT_KHONG_DAT", diem: -1 }, ["diem"]);
  expectInvalidPaths({ kieu: "DAT_KHONG_DAT", diem: 5, ghiChu: 123 }, ["ghiChu"]);
});

test("K2 BAC_THEO_SO_LUONG biểu diễn được 1.1, 14.6 (C1) và thưởng SV5T (L10)", () => {
  const nd1_1 = {
    kieu: "BAC_THEO_SO_LUONG",
    tran: 5,
    luatDem: { toiDaMoiTuan: 1 },
    bac: [
      { tu: 5, diem: 5 },
      { tu: 2, den: 5, diem: 2 },
      { tu: 0, den: 2, diem: 0 },
    ],
  };
  const nd14_6 = {
    kieu: "BAC_THEO_SO_LUONG",
    tran: 15,
    bac: [
      { tu: 6, diem: 15 },
      { bang: 5, diem: 10 },
      { tu: 0, den: 5, diem: 0 },
    ],
  };
  const sv5t = {
    kieu: "BAC_THEO_SO_LUONG",
    tran: 7,
    bac: [
      { tu: 1, den: 4, baoGomDen: true, diem: 7 },
      { bang: 0, diem: 0 },
    ],
  };
  expect(kiemTraThamSoChamDiem(nd1_1).hopLe).toBe(true);
  expect(kiemTraThamSoChamDiem(nd14_6).hopLe).toBe(true);
  expect(kiemTraThamSoChamDiem(sv5t).hopLe).toBe(true);
});

test("K2 từ chối bảng bậc rỗng, điểm vượt trần và toiDaMoiTuan không nguyên dương", () => {
  expectInvalidPaths({ kieu: "BAC_THEO_SO_LUONG", tran: 5, bac: [] }, ["bac"]);
  expectInvalidPaths(
    { kieu: "BAC_THEO_SO_LUONG", tran: 5, bac: [{ tu: 1, diem: 6 }] },
    ["bac[0].diem"],
  );
  expectInvalidPaths(
    { kieu: "BAC_THEO_SO_LUONG", tran: 5, bac: [{ tu: 1, diem: 2 }], luatDem: "sai" },
    ["luatDem"],
  );
  for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    expectInvalidPaths(
      {
        kieu: "BAC_THEO_SO_LUONG",
        tran: 5,
        bac: [{ tu: 1, diem: 2 }],
        luatDem: { toiDaMoiTuan: bad },
      },
      ["luatDem.toiDaMoiTuan"],
    );
  }
});

test("BacDiem từ chối bậc rỗng, tu >= den, xung đột bang và cờ biên không có biên", () => {
  const wrap = (bac: unknown[]) => ({ kieu: "BAC_THEO_SO_LUONG", tran: 10, bac });
  expectInvalidPaths(wrap([{ diem: 5 }]), ["bac[0]"]);
  expectInvalidPaths(wrap([{ tu: 10, den: 10, diem: 5 }]), ["bac[0].tu"]);
  expectInvalidPaths(wrap([{ tu: 12, den: 10, diem: 5 }]), ["bac[0].tu"]);
  expectInvalidPaths(wrap([{ bang: 5, tu: 5, diem: 5 }]), ["bac[0].tu"]);
  expectInvalidPaths(wrap([{ bang: 5, den: 6, diem: 5 }]), ["bac[0].den"]);
  expectInvalidPaths(wrap([{ bang: 5, baoGomTu: true, diem: 5 }]), ["bac[0].baoGomTu"]);
  expectInvalidPaths(wrap([{ bang: 5, baoGomDen: false, diem: 5 }]), ["bac[0].baoGomDen"]);
  expectInvalidPaths(wrap([{ den: 5, baoGomTu: true, diem: 5 }]), ["bac[0].baoGomTu"]);
  expectInvalidPaths(wrap([{ tu: 5, baoGomDen: true, diem: 5 }]), ["bac[0].baoGomDen"]);
  expectInvalidPaths(wrap([{ tu: -1, diem: 5 }]), ["bac[0].tu"]);
  expectInvalidPaths(wrap([{ tu: Number.NaN, diem: 5 }]), ["bac[0].tu"]);
});

test("K3 BAC_THEO_TY_LE hỗ trợ nhiều đợt và biên tỷ lệ vượt 100%", () => {
  const ok = kiemTraThamSoChamDiem({
    kieu: "BAC_THEO_TY_LE",
    tuSo: "so_tham_gia",
    mauSo: "tong_doan_vien",
    cachGopNhieuDot: "trung_binh",
    tran: 10,
    bac: [
      { tu: 120, diem: 10 },
      { tu: 100, den: 120, diem: 8 },
      { tu: 80, den: 100, diem: 5 },
    ],
  });
  expect(ok.hopLe).toBe(true);
});

test("K3 từ chối chuỗi rỗng, cách gộp sai và điểm vượt trần", () => {
  expectInvalidPaths(
    {
      kieu: "BAC_THEO_TY_LE",
      tuSo: "   ",
      mauSo: "",
      cachGopNhieuDot: "sai",
      tran: 5,
      bac: [{ tu: 50, diem: 6 }],
    },
    ["tuSo", "mauSo", "cachGopNhieuDot", "bac[0].diem"],
  );
});

test("K4 THEO_HINH_THUC chấp nhận minhChung rỗng và trần con <= trần cha", () => {
  const ok = kiemTraThamSoChamDiem({
    kieu: "THEO_HINH_THUC",
    tran: 12,
    hinhThuc: {
      tu_to_chuc: { kieu: "DAT_KHONG_DAT", diem: 12, minhChung: ["ke_hoach_da_duyet"] },
      tham_gia: {
        kieu: "BAC_THEO_TY_LE",
        tuSo: "so_tham_gia",
        mauSo: "so_dieu_dong",
        tran: 10,
        minhChung: [],
        bac: [{ tu: 80, diem: 10 }],
      },
    },
  });
  expect(ok.hopLe).toBe(true);
});

test("K4 từ chối lồng K4 trong K4, hinhThuc rỗng, minhChung chứa chuỗi rỗng và vượt trần", () => {
  expectInvalidPaths({ kieu: "THEO_HINH_THUC", tran: 10, hinhThuc: {} }, ["hinhThuc"]);
  expectInvalidPaths(
    {
      kieu: "THEO_HINH_THUC",
      tran: 10,
      hinhThuc: {
        long_nhau: {
          kieu: "THEO_HINH_THUC",
          tran: 10,
          minhChung: [],
          hinhThuc: {},
        },
      },
    },
    ["hinhThuc.long_nhau.kieu"],
  );
  expectInvalidPaths(
    {
      kieu: "THEO_HINH_THUC",
      tran: 10,
      hinhThuc: {
        tu_to_chuc: { kieu: "DAT_KHONG_DAT", diem: 12, minhChung: ["  "] },
        tham_gia: {
          kieu: "BAC_THEO_TY_LE",
          tuSo: "a",
          mauSo: "b",
          tran: 11,
          minhChung: [],
          bac: [{ tu: 50, diem: 11 }],
        },
      },
    },
    [
      "hinhThuc.tu_to_chuc.diem",
      "hinhThuc.tu_to_chuc.minhChung[0]",
      "hinhThuc.tham_gia.tran",
      "hinhThuc.tham_gia.bac[0].diem",
    ],
  );
});

test("K5 BAC_THEO_QUY_MO kiểm tra phân nhóm, ngưỡng > 0, toán tử và bảng bậc", () => {
  expectInvalidPaths(
    {
      kieu: "BAC_THEO_QUY_MO",
      tran: 5,
      phanNhom: { thuocTinh: "", ngayChot: "  " },
      tuSo: " ",
      nhom: [],
    },
    ["phanNhom.thuocTinh", "phanNhom.ngayChot", "tuSo", "nhom"],
  );
  expectInvalidPaths(
    {
      kieu: "BAC_THEO_QUY_MO",
      tran: 5,
      phanNhom: { thuocTinh: "so_doan_vien", ngayChot: "ngay_mo_ky" },
      nhom: [
        {
          dieuKien: { toanTu: "==", nguong: 0 },
          bac: [{ tu: 10, diem: 6 }],
        },
      ],
    },
    ["nhom[0].dieuKien.toanTu", "nhom[0].dieuKien.nguong", "nhom[0].bac[0].diem"],
  );
});

test("K6 DIEM_THEO_LAN hợp lệ cho 6.1 và từ chối mảng rỗng hoặc số âm", () => {
  expect(
    kiemTraThamSoChamDiem({
      kieu: "DIEM_THEO_LAN",
      diemTheoLan: [1, 1, 2, 2],
      tran: 6,
    }).hopLe,
  ).toBe(true);
  expectInvalidPaths({ kieu: "DIEM_THEO_LAN", diemTheoLan: [], tran: 6 }, ["diemTheoLan"]);
  expectInvalidPaths(
    { kieu: "DIEM_THEO_LAN", diemTheoLan: [1, -2, Number.NaN], tran: -1 },
    ["tran", "diemTheoLan[1]", "diemTheoLan[2]"],
  );
});

test("K7 MOI_MUC_CO_TRAN hợp lệ với đúng 1 chế độ đơn giá và từ chối thiếu/trùng", () => {
  expect(
    kiemTraThamSoChamDiem({ kieu: "MOI_MUC_CO_TRAN", diemMoiMuc: 5, tran: 10 }).hopLe,
  ).toBe(true);
  expect(
    kiemTraThamSoChamDiem({
      kieu: "MOI_MUC_CO_TRAN",
      diemTheoLoai: { ca_nhan: 2, doi: 4 },
      tran: 8,
    }).hopLe,
  ).toBe(true);
  expectInvalidPaths({ kieu: "MOI_MUC_CO_TRAN", tran: 10 }, ["diemMoiMuc"]);
  expectInvalidPaths(
    { kieu: "MOI_MUC_CO_TRAN", diemMoiMuc: 2, diemTheoLoai: { ca_nhan: 2 }, tran: 10 },
    ["diemTheoLoai"],
  );
  expectInvalidPaths(
    { kieu: "MOI_MUC_CO_TRAN", diemMoiMuc: 0, tran: 10 },
    ["diemMoiMuc"],
  );
  expectInvalidPaths(
    { kieu: "MOI_MUC_CO_TRAN", diemTheoLoai: {}, tran: 10 },
    ["diemTheoLoai"],
  );
  expectInvalidPaths(
    { kieu: "MOI_MUC_CO_TRAN", diemTheoLoai: { " ": 0 }, tran: 10 },
    ["diemTheoLoai", "diemTheoLoai. "],
  );
});

test("K8 THEO_HANG_GIAI hợp lệ cho max/sum và kiểm tra vượt trần ở chế độ max", () => {
  expect(
    kiemTraThamSoChamDiem({
      kieu: "THEO_HANG_GIAI",
      diemHang: { nhat: 10, nhi: 7, ba: 5, kk: 3 },
      cachGop: "max",
      tran: 10,
    }).hopLe,
  ).toBe(true);
  expect(
    kiemTraThamSoChamDiem({
      kieu: "THEO_HANG_GIAI",
      diemHang: { nhat: 5, nhi: 4, ba: 3, kk: 2 },
      cachGop: "sum",
      tran: 15,
    }).hopLe,
  ).toBe(true);
  expectInvalidPaths(
    {
      kieu: "THEO_HANG_GIAI",
      diemHang: { nhat: 12, nhi: 7, ba: -1, kk: 3 },
      cachGop: "max",
      tran: 10,
    },
    ["diemHang.nhat", "diemHang.ba"],
  );
  expectInvalidPaths(
    {
      kieu: "THEO_HANG_GIAI",
      diemHang: { nhat: 5, nhi: 4, ba: 3, kk: 2 },
      cachGop: "avg",
      tran: 10,
    },
    ["cachGop"],
  );
});

test("K9 MUC_DINH_TINH hợp lệ cho 9.1 (C4) và từ chối trùng mã, rỗng, vượt trần", () => {
  expect(
    kiemTraThamSoChamDiem({
      kieu: "MUC_DINH_TINH",
      tran: 3,
      muc: [
        { ma: "co_ket_qua", moTa: "Có hoạt động thực tế và kết quả kiểm chứng", diem: 3 },
        { ma: "tren_giay_to", moTa: "Chỉ có kế hoạch, thư ngỏ hoặc bài chia sẻ", diem: 2 },
      ],
    }).hopLe,
  ).toBe(true);
  expectInvalidPaths({ kieu: "MUC_DINH_TINH", tran: 3, muc: [] }, ["muc"]);
  expectInvalidPaths(
    {
      kieu: "MUC_DINH_TINH",
      tran: 3,
      muc: [
        { ma: "muc_1", moTa: "Mức 1", diem: 4 },
        { ma: " muc_1 ", moTa: "  ", diem: 2 },
      ],
    },
    ["muc[0].diem", "muc[1].ma", "muc[1].moTa"],
  );
});

test("K10 TRU_DIEM_VI_PHAM hợp lệ theo Q6 và từ chối điểm trừ <= 0", () => {
  expect(
    kiemTraThamSoChamDiem({
      kieu: "TRU_DIEM_VI_PHAM",
      diemTruMoiLan: 2,
      ghiChu: "Trừ 2 điểm/lần khi không triệu tập theo yêu cầu",
    }).hopLe,
  ).toBe(true);
  expectInvalidPaths({ kieu: "TRU_DIEM_VI_PHAM", diemTruMoiLan: 0 }, ["diemTruMoiLan"]);
  expectInvalidPaths({ kieu: "TRU_DIEM_VI_PHAM", diemTruMoiLan: -2 }, ["diemTruMoiLan"]);
  expectInvalidPaths(
    { kieu: "TRU_DIEM_VI_PHAM", diemTruMoiLan: Number.POSITIVE_INFINITY },
    ["diemTruMoiLan"],
  );
});

test("NHAP_TRUC_TIEP hợp lệ và từ chối tran âm hoặc sai kiểu", () => {
  expect(kiemTraThamSoChamDiem({ kieu: "NHAP_TRUC_TIEP", tran: 10 }).hopLe).toBe(true);
  expect(
    kiemTraThamSoChamDiem({ kieu: "NHAP_TRUC_TIEP", tran: 0, ghiChu: "Tùy chỉnh" }).hopLe,
  ).toBe(true);
  expectInvalidPaths({ kieu: "NHAP_TRUC_TIEP", tran: -1 }, ["tran"]);
  expectInvalidPaths({ kieu: "NHAP_TRUC_TIEP", tran: Number.NaN, ghiChu: 1 }, ["tran", "ghiChu"]);
});

test("mẫu chuẩn điều kiện 18.1 (L4) theo tài liệu phân tích yêu cầu đạt kiểm tra", () => {
  const mau18_1: ThamSoK5 = {
    kieu: "BAC_THEO_QUY_MO",
    tran: 5,
    phanNhom: { thuocTinh: "so_doan_vien", ngayChot: "ngay_mo_ky" },
    tuSo: "so_doan_vien_tham_gia",
    mauSo: "so_doan_vien",
    nhom: [
      {
        dieuKien: { toanTu: ">=", nguong: 1000 },
        bac: [
          { tu: 10, diem: 5 },
          { tu: 5, den: 10, diem: 3 },
          { tu: 1, den: 5, diem: 2 },
          { tu: 0, den: 1, diem: 0 },
        ],
      },
      {
        dieuKien: { toanTu: "<", nguong: 1000 },
        bac: [
          { tu: 20, diem: 5 },
          { tu: 10, den: 20, diem: 3 },
          { tu: 5, den: 10, diem: 2 },
          { tu: 0, den: 5, diem: 0 },
        ],
      },
    ],
    ghiChu: "tu bao gồm, den không bao gồm (mục 8)",
  };
  const result = kiemTraThamSoChamDiem(mau18_1);
  expect(result.hopLe).toBe(true);
});

test("mẫu chuẩn điều kiện 6.3 (L3) theo tài liệu phân tích yêu cầu đạt kiểm tra", () => {
  const mau6_3: ThamSoK4 = {
    kieu: "THEO_HINH_THUC",
    tran: 12,
    hinhThuc: {
      tu_to_chuc: {
        kieu: "DAT_KHONG_DAT",
        diem: 12,
        minhChung: ["ke_hoach_da_duyet", "bao_cao_tong_ket", "link_fanpage"],
      },
      tham_gia: {
        kieu: "BAC_THEO_TY_LE",
        tuSo: "so_tham_gia",
        mauSo: "so_dieu_dong",
        minhChung: [],
        bac: [
          { tu: 100, baoGomTu: false, diem: 10 },
          { bang: 100, diem: 12 },
          { tu: 70, den: 100, diem: 5 },
          { tu: 50, den: 70, diem: 3 },
        ],
      },
    },
  };
  const result = kiemTraThamSoChamDiem(mau6_3);
  expect(result.hopLe).toBe(true);
});
