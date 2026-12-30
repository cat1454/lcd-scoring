/**
 * Danh sách đơn vị và logo. Ảnh nằm trong public/logos, thu về tối đa 256px.
 *
 * Tra cứu ngày 25/12/2026, bổ sung ngày 30/12/2026.
 * - logoUrl: logo của chính đơn vị đó; để trống ("") khi chưa tìm thấy.
 * - facultyLogoUrl: logo của KHOA (không phải của LCĐ), chỉ để tham khảo, có thể dùng tạm.
 * - Danh sách 9 LCĐ, mỗi khoa một LCĐ, tên theo 9 khoa sau sáp nhập ngày 20/8/2026
 *   (danh bạ dut.udn.vn/Danhba/id/53). Nhóm đã xác nhận đủ 9 LCĐ ngày 25/12/2026.
 */

export type LogoStatus = "found" | "not_found";

export interface Unit {
  id: string;
  name: string;
  kind: "truong" | "doan-truong" | "lcd";
  logoUrl: string;
  logoStatus: LogoStatus;
  /** Trang đã đọc khi tìm logo. */
  logoSourcePage: string;
  facultyLogoUrl?: string;
  facultyLogoSourcePage?: string;
  note?: string;
}

export const units: Unit[] = [
  {
    id: "dhbk",
    name: "Trường Đại học Bách khoa – Đại học Đà Nẵng",
    kind: "truong",
    logoUrl: "/logos/dhbk.svg",
    logoStatus: "found",
    logoSourcePage: "https://vi.wikipedia.org/wiki/T%E1%BA%ADp_tin:Tr%C6%B0%E1%BB%9Dng_%C4%90%E1%BA%A1i_h%E1%BB%8Dc_B%C3%A1ch_khoa%2C_%C4%90%E1%BA%A1i_h%E1%BB%8Dc_%C4%90%C3%A0_N%E1%BA%B5ng.svg",
    note: "Bản SVG trên Wikipedia tiếng Việt, đã đối chiếu khớp logo trên dut.udn.vn.",
  },
  {
    id: "doan-truong",
    name: "Đoàn Thanh niên Trường Đại học Bách khoa",
    kind: "doan-truong",
    logoUrl: "/logos/doan-tncs.png",
    logoStatus: "found",
    logoSourcePage: "https://doanthanhnien.vn/",
    note: "Dùng huy hiệu Đoàn TNCS Hồ Chí Minh.",
  },
  {
    id: "lcd-cntt",
    name: "Liên chi đoàn khoa Công nghệ Thông tin",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://cntt.dut.udn.vn",
    facultyLogoUrl: "/logos/khoa-cong-nghe-thong-tin.png",
    facultyLogoSourcePage: "https://cntt.dut.udn.vn",
    note: "Trang khoa không có trang hay logo Đoàn.",
  },
  {
    id: "lcd-cokhi",
    name: "Liên chi đoàn khoa Cơ khí",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "http://cokhi.dut.udn.vn",
    facultyLogoUrl: "/logos/khoa-co-khi.png",
    facultyLogoSourcePage: "https://www.youtube.com/@cokhibkdn",
    note: "Lấy từ kênh YouTube của khoa vì trang khoa chỉ có logo dạng dải ngang.",
  },
  {
    id: "lcd-ckgtnl",
    name: "Liên chi đoàn khoa Cơ khí Giao thông và Năng lượng",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "http://dut.udn.vn/KhoaCKGT",
    facultyLogoUrl: "/logos/khoa-co-khi-giao-thong-nang-luong.png",
    facultyLogoSourcePage: "https://www.facebook.com/khoacokhigiaothongnangluong",
    note: "Lấy từ Facebook của khoa, đã cắt bỏ nền đen quanh logo tròn.",
  },
  {
    id: "lcd-dien",
    name: "Liên chi đoàn khoa Điện",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://dien.dut.udn.vn",
    facultyLogoUrl: "/logos/khoa-dien.png",
    facultyLogoSourcePage: "https://www.youtube.com/@khoaien-dut5166",
    note: "Lấy từ kênh YouTube của khoa vì bản trên trang khoa chỉ 128px.",
  },
  {
    id: "lcd-dt-ai",
    name: "Liên chi đoàn khoa Điện tử và Trí tuệ nhân tạo",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://ete.dut.udn.vn/sinh-vien/doan-thanh-nien.html",
    facultyLogoUrl: "/logos/khoa-dien-tu-tri-tue-nhan-tao.png",
    facultyLogoSourcePage: "https://www.facebook.com/khoadtvttnt.bkdn",
    note: "Lấy từ Facebook của khoa vì bản trên trang khoa chỉ 95px.",
  },
  {
    id: "lcd-hmtkhss",
    name: "Liên chi đoàn khoa Hóa, Môi trường và Khoa học sự sống",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://khmts.dut.udn.vn",
    facultyLogoUrl: "/logos/khoa-hoa-moi-truong-su-song.png",
    facultyLogoSourcePage: "https://khmts.dut.udn.vn",
    note: "Logo khoa Hóa trước sáp nhập, trang khoa mang tên mới vẫn dùng.",
  },
  {
    id: "lcd-kientruc",
    name: "Liên chi đoàn khoa Kiến trúc",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "http://dut.udn.vn/KhoaKientruc",
    facultyLogoUrl: "/logos/khoa-kien-truc.png",
    facultyLogoSourcePage: "https://www.youtube.com/@kientrucbkdn7760",
    note: "Lấy từ kênh YouTube của khoa vì trang khoa chỉ có logo dạng dải ngang.",
  },
  {
    id: "lcd-qldacn",
    name: "Liên chi đoàn khoa Quản lý Dự án và Công nghiệp",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "http://fpm.dut.udn.vn",
    facultyLogoUrl: "/logos/khoa-quan-ly-du-an-cong-nghiep.png",
    facultyLogoSourcePage: "https://www.facebook.com/fpm.udn.vn",
    note: "Lấy từ Facebook của khoa, có tên mới của khoa.",
  },
  {
    id: "lcd-xaydung",
    name: "Liên chi đoàn khoa Xây dựng",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://xaydung.dut.udn.vn/chuyen-muc/doan-thanh-nien-hoi-sv-6c2c8/",
    facultyLogoUrl: "/logos/dhbk.svg",
    facultyLogoSourcePage: "http://xaydung.dut.udn.vn",
    note: "Tạm dùng logo trường như trang khoa; khoa mới sáp nhập, chưa có logo riêng.",
  },
];

/** Đường dẫn logo của đơn vị; LCĐ chưa có logo riêng thì dùng logo khoa. */
export function findLogoPath(unitId: string): string | undefined {
  const unit = units.find(({ id }) => id === unitId);
  return unit?.logoUrl || unit?.facultyLogoUrl;
}
