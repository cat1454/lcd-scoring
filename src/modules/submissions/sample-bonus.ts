import type { BonusGroup, Condition, ConditionEntry } from "./types";

/**
 * Dữ liệu giả cho phần điểm thưởng 2026–2027.
 * Chữ và cấu hình của 14 mục lấy từ docs/bo-tieu-chi/; phần kê khai là bịa.
 */

type SampleBonus = Pick<Condition, "title" | "maxPoints" | "scoringRuleText"> &
  Partial<Pick<Condition, "requiredEvidence" | "countsActivityOnce" | "evidenceRequirement">> & {
    entry?: Partial<ConditionEntry>;
  };

const NO_EVIDENCE_TEXT = "Không yêu cầu Liên Chi đoàn đăng tải minh chứng.";
const LINK_OR_PHOTO_TEXT = "Đường link bài đăng, hình ảnh minh chứng.";
const FINALIST_TEXT = "Quyết định công nhận kết quả cuộc thi, đường link bài đăng, hình ảnh minh chứng.";

/** Mục không ghi loại minh chứng là mục Đoàn trường tự nhập số liệu. */
function bonus(number: number, { entry, requiredEvidence, ...rest }: SampleBonus): Condition {
  return {
    code: `DT${number}`,
    kind: "bonus",
    number: String(number),
    requiresDeclaration: requiredEvidence !== undefined,
    requiredEvidence: requiredEvidence ?? [],
    evidenceRequirement: requiredEvidence ? LINK_OR_PHOTO_TEXT : NO_EVIDENCE_TEXT,
    countsActivityOnce: false,
    ...rest,
    entry: { links: [], activities: [], ...entry },
  };
}

const driveFile = (id: string, ...evidenceNames: string[]) => ({
  evidenceNames,
  url: `https://drive.google.com/file/d/mau-${id}/view`,
});

const BONUS_ITEMS: Condition[] = [
  bonus(1, {
    title:
      "Liên Chi đoàn phối hợp Đoàn Trường ĐHBK - ĐHĐN tổ chức các hoạt động theo kế hoạch năm học, trong đó bao gồm các chương trình đặc thù do Ban Giám hiệu Nhà trường giao. (Mỗi hoạt động được cộng 5 điểm, tối đa không vượt quá 10 điểm cho các hoạt động tổ chức.)",
    maxPoints: 10,
    scoringRuleText: "Mỗi hoạt động phối hợp tổ chức: 5 điểm",
    countsActivityOnce: true,
  }),
  bonus(2, {
    title: "Tổ chức hoạt động mang tính \"Đổi mới sáng tạo và Khởi nghiệp\"",
    maxPoints: 21,
    evidenceRequirement:
      "1. Kế hoạch triển khai đã được đoàn trường phê duyệt;\n2. Báo cáo kết quả\n3. Đường link hoặc hình ảnh (nêu rõ ngày, tháng, năm, địa điểm, nội dung)",
    scoringRuleText: "Mỗi hoạt động : 7 điểm",
    requiredEvidence: ["approved_plan", "summary_report", "link_or_photo"],
    countsActivityOnce: true,
    entry: { links: [driveFile("ke-hoach-khoi-nghiep", "approved_plan")] },
  }),
  bonus(3, {
    title: "Liên Chi đoàn điều động đủ quân số Đoàn trường yêu cầu",
    maxPoints: 10,
    scoringRuleText:
      "Dựa trên sheet theo dõi triệu tập của Đoàn trường:\n- Đủ 100%: 10 điểm\n- Đạt 70% đến dưới 100%: 7 điểm\n- Đạt 50% đến dưới 70%: 5 điểm\n- Đạt 30% đến dưới 50%: 3 điểm\n- Dưới 30%: 0 điểm\nLưu ý: Trừ 02 điểm/ lần đối với các Liên chi Đoàn không thực hiện triệu tập theo yêu cầu của Đoàn Trường. Sau mỗi hoạt động triệu tập, Đoàn trường gửi danh sách cho các Liên chi Đoàn xác nhận lại.",
  }),
  bonus(4, {
    title: "Giấy khen, bằng khen cá nhân/ tập thể do Trung ương Đoàn cấp",
    maxPoints: 9,
    scoringRuleText: "Mỗi giấy khen hoặc bằng khen: 3 điểm",
    requiredEvidence: ["link_or_photo"],
    entry: { selfScore: 3, links: [driveFile("bang-khen", "link_or_photo")] },
  }),
  bonus(5, {
    title: "Giấy khen, bằng khen cá nhân/ tập thể do Thành Đoàn TP Đà Nẵng cấp",
    maxPoints: 8,
    scoringRuleText: "Mỗi giấy khen hoặc bằng khen: 2 điểm",
    requiredEvidence: ["link_or_photo"],
  }),
  bonus(6, {
    title: "Giấy khen, bằng khen cá nhân/ tập thể do Đoàn ĐHĐN cấp",
    maxPoints: 8,
    scoringRuleText: "Mỗi giấy khen hoặc bằng khen: 1 điểm",
    requiredEvidence: ["link_or_photo"],
  }),
  bonus(7, {
    title:
      "Tập thể Liên Chi đoàn đạt giải các cuộc thi cấp Đoàn trường tổ chức với quy mô lớn như: Hội trại, BK SmartCampus,… (chỉ tính điểm thành tích cao nhất)",
    maxPoints: 10,
    scoringRuleText: "Nhất: 10 điểm\nNhì: 7 điểm\nBa: 5 điểm\nKK: 3 điểm",
    requiredEvidence: ["link_or_photo"],
    entry: { links: [driveFile("giai-nhi-hoi-trai", "link_or_photo")] },
  }),
  bonus(8, {
    title:
      "Liên chi đoàn có các cá nhân, đội thi đạt giải các cuộc thi theo kế hoạch của Đoàn trường ban hành (VD: BK English,…)",
    maxPoints: 15,
    evidenceRequirement: "Danh sách tham gia kèm minh chứng đạt giải (đi kèm ngày tháng rõ ràng)",
    scoringRuleText: "Nhất: 5 điểm\nNhì: 4 điểm\nBa: 3 điểm\nKK: 2 điểm\n(đối với mỗi cuộc thi)",
    requiredEvidence: ["participant_list", "award_proof"],
  }),
  bonus(9, {
    title: "Tập thể Liên Chi đoàn đạt giải các cuộc thi còn lại do cấp Đoàn trường tổ chức.",
    maxPoints: 15,
    scoringRuleText: "Nhất: 4 điểm\nNhì: 3 điểm\nBa: 2 điểm\nKK: 1 điểm",
    requiredEvidence: ["link_or_photo"],
  }),
  bonus(10, {
    title: "Liên chi đoàn có sinh viên đạt danh hiệu Sinh viên 5 tốt cấp Trường.",
    maxPoints: 9,
    scoringRuleText:
      "- Từ 10 sinh viên đạt giải trở lên: 9 điểm.\n- Từ 5 - 9 sinh viên đạt giải: 6 điểm.\n- Dưới 5 sinh viên đạt giải: 0 điểm",
  }),
  bonus(11, {
    title: "Liên chi đoàn có sinh viên đạt danh hiệu Sinh viên 5 tốt cấp ĐHĐN, Thành phố.",
    maxPoints: 15,
    scoringRuleText:
      "- Từ 10 sinh viên đạt giải trở lên: 15 điểm.\n- Từ 5 - 9 sinh viên đạt giải: 10 điểm.\n- Từ 1 - 4 sinh viên đạt giải: 7 điểm.\n- Không có sinh viên đạt giải: 0 điểm",
  }),
  bonus(12, {
    title:
      "Liên chi đoàn có sinh viên đạt danh hiệu Sinh viên 5 tốt và giải thưởng Sao tháng giêng cấp Trung ương",
    maxPoints: 15,
    scoringRuleText: "- Mỗi sinh viên đạt danh hiệu: 7 điểm",
  }),
  bonus(13, {
    title:
      "Liên chi đoàn có đội thi vào vòng Chung kết cuộc thi Khởi nghiệp công nghệ sinh viên cấp ĐHĐN, Thành Đoàn",
    maxPoints: 15,
    evidenceRequirement: FINALIST_TEXT,
    scoringRuleText: "- Mỗi đội 5 điểm",
    requiredEvidence: ["result_decision", "link_or_photo"],
  }),
  bonus(14, {
    title:
      "Liên chi đoàn có đội thi vào vòng Chung kết các cuộc thi khác (ngoài những cuộc thi được đề xuất phía trên, bao gồm: Thi ấn phẩm truyền thông, thi nét đẹp sinh viên,...) do ĐHĐN, Thành Đoàn tổ chức",
    maxPoints: 8,
    evidenceRequirement: FINALIST_TEXT,
    scoringRuleText: "- Mỗi cá nhân 2 điểm (trường hợp thi theo đội: mỗi đội 4 điểm)",
    requiredEvidence: ["result_decision", "link_or_photo"],
  }),
];

export const SAMPLE_BONUS: BonusGroup = { items: BONUS_ITEMS, cap: 168 };
