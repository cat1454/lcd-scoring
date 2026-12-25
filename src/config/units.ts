/**
 * Danh sách đơn vị và link logo (nhúng bằng link, không sao chép ảnh).
 *
 * Tra cứu ngày 25/12/2026 trên các trang chính thức của trường và khoa.
 * - logoUrl: logo của chính đơn vị đó; để trống ("") khi chưa tìm thấy trên nguồn chính thức.
 * - facultyLogoUrl: logo của KHOA (không phải của LCĐ), chỉ để tham khảo, có thể dùng tạm.
 * - Danh sách 9 LCĐ giả định mỗi khoa một LCĐ, tên theo 9 khoa sau sáp nhập ngày 20/8/2026
 *   (danh bạ dut.udn.vn/Danhba/id/53). Chưa có văn bản của Đoàn trường liệt kê LCĐ: cần xác nhận.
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
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://dut.udn.vn/",
    note: "Trang chủ không có thẻ ảnh logo (đầu trang chỉ có chữ DHBK). Khoa Xây dựng dùng ảnh tên logo-dut, xem LCĐ Xây dựng.",
  },
  {
    id: "doan-truong",
    name: "Đoàn Thanh niên Trường Đại học Bách khoa",
    kind: "doan-truong",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://doanthanhnien.dut.udn.vn",
    note: "Trang là ứng dụng BK UNION HUB, không đọc được ảnh logo từ nội dung trang.",
  },
  {
    id: "lcd-cntt",
    name: "LCĐ khoa Công nghệ Thông tin",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://cntt.dut.udn.vn",
    facultyLogoUrl: "https://cntt.dut.udn.vn/_next/image?url=%2Fimages%2Flogo.jpeg&w=128&q=75",
    facultyLogoSourcePage: "https://cntt.dut.udn.vn",
    note: "Trang khoa không có trang hay logo Đoàn.",
  },
  {
    id: "lcd-cokhi",
    name: "LCĐ khoa Cơ khí",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "http://cokhi.dut.udn.vn",
    facultyLogoUrl: "https://cokhi.dut.udn.vn/s3-media/site/logo-cokhi.png",
    facultyLogoSourcePage: "http://cokhi.dut.udn.vn",
    note: "Khoa có mục Đoàn TN - Hội SV nhưng trang đó không mở được khi tra cứu.",
  },
  {
    id: "lcd-ckgtnl",
    name: "LCĐ khoa Cơ khí Giao thông và Năng lượng",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "http://dut.udn.vn/KhoaCKGT",
    note: "Trang khoa không có logo khoa hay logo Đoàn.",
  },
  {
    id: "lcd-dien",
    name: "LCĐ khoa Điện",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://dien.dut.udn.vn",
    facultyLogoUrl: "https://dien.dut.udn.vn/s3-media/site/logo_zjzMxkx.png",
    facultyLogoSourcePage: "https://dien.dut.udn.vn",
  },
  {
    id: "lcd-dt-ai",
    name: "LCĐ khoa Điện tử và Trí tuệ nhân tạo",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://ete.dut.udn.vn/sinh-vien/doan-thanh-nien.html",
    note: "Trang khoa (ete.dut.udn.vn) chỉ có logo ghi tên cũ KHOA ĐIỆN TỬ VIỄN THÔNG, nên không dùng.",
  },
  {
    id: "lcd-hmtkhss",
    name: "LCĐ khoa Hóa, Môi trường và Khoa học sự sống",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://khmts.dut.udn.vn",
    note: "Trang khoa không cho đọc tự động khi tra cứu.",
  },
  {
    id: "lcd-kientruc",
    name: "LCĐ khoa Kiến trúc",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "http://dut.udn.vn/KhoaKientruc",
    note: "Trang khoa không có logo khoa hay logo Đoàn.",
  },
  {
    id: "lcd-qldacn",
    name: "LCĐ khoa Quản lý Dự án và Công nghiệp",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "http://fpm.dut.udn.vn",
    note: "Trang khoa không cho đọc tự động khi tra cứu.",
  },
  {
    id: "lcd-xaydung",
    name: "LCĐ khoa Xây dựng",
    kind: "lcd",
    logoUrl: "",
    logoStatus: "not_found",
    logoSourcePage: "https://xaydung.dut.udn.vn/chuyen-muc/doan-thanh-nien-hoi-sv-6c2c8/",
    facultyLogoUrl: "https://xaydung.dut.udn.vn/s3-media/site/logo-dut_gVtpE0U.jpg",
    facultyLogoSourcePage: "http://xaydung.dut.udn.vn",
    note: "Ảnh có chú thích KHOA XÂY DỰNG nhưng tên file là logo-dut, có thể là logo trường.",
  },
];
