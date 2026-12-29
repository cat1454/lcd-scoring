import type {
  Activity,
  Condition,
  ConditionEntry,
  Criterion,
  EvidenceCode,
  EvidenceLink,
  ParticipationMode,
} from "./types";

/**
 * Dữ liệu giả cho màn LCĐ, chỉ gồm một phần bộ tiêu chí 2026–2027.
 * Tên tiêu chí, điều kiện, điểm lấy từ docs/bo-tieu-chi/; phần kê khai là bịa.
 */

const EVENT_EVIDENCE: EvidenceCode[] = ["approved_plan", "summary_report", "fanpage_link"];

const PARTICIPATION_MODES: Record<string, ParticipationMode> = {
  participation: { evidence: [] },
  self_organized: { evidence: EVENT_EVIDENCE },
};

const driveLink = (evidenceName: EvidenceCode, id: string): EvidenceLink => ({
  evidenceNames: [evidenceName],
  url: `https://drive.google.com/file/d/mau-${id}/view`,
});

const driveFolder = (evidenceNames: EvidenceCode[], id: string): EvidenceLink => ({
  evidenceNames,
  url: `https://drive.google.com/drive/folders/mau-${id}`,
});

const activity = (id: string, name: string, heldOn: string, hasPost = false): Activity => ({
  id,
  name,
  heldOn,
  ...(hasPost && { postUrl: `https://www.facebook.com/lcd-mau/posts/${id}` }),
});

type SampleCondition = Pick<Condition, "title" | "maxPoints"> &
  Partial<Pick<Condition, "requiredEvidence" | "modes" | "requiresDeclaration">> & {
    entry?: Partial<ConditionEntry>;
  };

function condition(code: string, { entry, ...rest }: SampleCondition): Condition {
  return {
    code,
    number: code.split(".ND")[1],
    requiresDeclaration: true,
    requiredEvidence: [],
    ...rest,
    entry: { links: [], activities: [], ...entry },
  };
}

export const SAMPLE_CRITERIA: Criterion[] = [
  {
    code: "TC1",
    number: 1,
    title: "Công tác giáo dục",
    sections: [
      {
        code: "TC1.ND1",
        number: 1,
        title: "Học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh",
        conditions: [
          condition("TC1.ND1.1", {
            title:
              "Mỗi Liên Chi đoàn thực hiện viết ít nhất 05 bài viết về tấm gương thanh niên học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh hoặc tin tốt, chuyện đẹp trên trang tin điện tử hoặc fanpage của đơn vị (không tính tin, bài về hoạt động)",
            maxPoints: 5,
            requiredEvidence: ["fanpage_link"],
            entry: {
              activities: ["2026-09-14", "2026-09-28", "2026-10-12", "2026-11-02", "2026-11-23"].map(
                (heldOn, index) => activity(`bai-${index + 1}`, `Gương người tốt số ${index + 1}`, heldOn, true),
              ),
            },
          }),
        ],
      },
      {
        code: "TC1.ND2",
        number: 2,
        title: "Công tác giáo dục chính trị, tư tưởng",
        conditions: [
          condition("TC1.ND2.1", {
            title:
              "100% cán bộ đoàn, đoàn viên hoàn thành kiểm tra việc nghiên cứu, học tập, quán triệt nghị quyết trên App Thanh niên Việt Nam",
            maxPoints: 3,
            requiredEvidence: ["completion_summary"],
            entry: { links: [driveLink("completion_summary", "nghi-quyet")] },
          }),
          condition("TC1.ND2.2", {
            title: "Chia sẻ tin, bài theo triển khai của Văn phòng Đoàn Trường",
            maxPoints: 3,
            requiresDeclaration: false,
          }),
        ],
      },
      {
        code: "TC1.ND3",
        number: 3,
        title: "Công tác giáo dục truyền thống",
        conditions: [
          condition("TC1.ND3.1", {
            title: "Tham gia hoặc tổ chức ít nhất 01 hành trình về \"Địa chỉ đỏ\"",
            maxPoints: 3,
            modes: PARTICIPATION_MODES,
            entry: {
              participationMode: "self_organized",
              links: [driveLink("approved_plan", "ke-hoach-31"), driveLink("summary_report", "bao-cao-31")],
              activities: [activity("dia-chi-do", "Hành trình về địa chỉ đỏ", "2026-11-15", true)],
            },
          }),
          condition("TC1.ND3.2", {
            title: "Tham gia hoặc tự tổ chức hoạt động kỷ niệm Ngày Thương binh liệt sỹ 27/7/2027",
            maxPoints: 3,
            modes: PARTICIPATION_MODES,
          }),
          condition("TC1.ND3.3", {
            title: "Tổ chức ít nhất 01 hoạt động về nguồn, gặp mặt truyền thống, thăm cựu Thanh niên xung phong",
            maxPoints: 3,
            requiredEvidence: EVENT_EVIDENCE,
            entry: { links: [driveLink("approved_plan", "ke-hoach-33")] },
          }),
        ],
      },
      {
        code: "TC1.ND4",
        number: 4,
        title: "Công tác giáo dục đạo đức, lối sống văn hóa",
        conditions: [
          condition("TC1.ND4.1", {
            title: "Tự tổ chức hoặc tham gia ít nhất 01 hoạt động nâng cao văn hoá đọc",
            maxPoints: 3,
            modes: PARTICIPATION_MODES,
            entry: { participationMode: "participation" },
          }),
        ],
      },
    ],
  },
  {
    code: "TC2",
    number: 2,
    title: "Tổ chức phong trào hành động cách mạng của thanh niên",
    sections: [
      {
        code: "TC2.ND6",
        number: 6,
        title: "Phong trào thanh niên tình nguyện",
        conditions: [
          condition("TC2.ND6.1", {
            title: "Đồng loạt tổ chức Ngày Chủ nhật xanh theo chỉ đạo của Đoàn Trường",
            maxPoints: 6,
            requiredEvidence: EVENT_EVIDENCE,
          }),
        ],
      },
      {
        code: "TC2.ND7",
        number: 7,
        title: "Phong trào Tuổi trẻ sáng tạo",
        conditions: [
          condition("TC2.ND7.1", {
            title: "Vận động đoàn viên tham gia cuộc thi ý tưởng sáng tạo",
            maxPoints: 5,
            requiresDeclaration: false,
          }),
        ],
      },
    ],
  },
  {
    code: "TC3",
    number: 3,
    title: "Các chương trình đồng hành với thanh niên",
    sections: [
      {
        code: "TC3.ND11",
        number: 11,
        title: "Đồng hành với thanh niên rèn luyện và phát triển kỹ năng trong cuộc sống",
        conditions: [
          condition("TC3.ND11.2", {
            title: "Tổ chức hoạt động rèn luyện thể lực, thể dục thể thao cho sinh viên",
            maxPoints: 4,
            requiredEvidence: EVENT_EVIDENCE,
            entry: {
              links: [driveFolder(["approved_plan", "summary_report"], "giai-bong-da")],
              activities: [activity("giai-bong-da", "Giải bóng đá sinh viên", "2026-12-06", true)],
            },
          }),
        ],
      },
    ],
  },
  {
    code: "TC4",
    number: 4,
    title: "Công tác quốc tế thanh niên",
    sections: [
      {
        code: "TC4.ND12",
        number: 12,
        title: "Tổ chức các hoạt động hỗ trợ cán bộ đoàn, đoàn viên, thanh thiếu nhi trong hội nhập quốc tế",
        conditions: [
          condition("TC4.ND12.1", {
            title: "Tự tổ chức hoặc tham gia các hoạt động nâng cao năng lực ngoại ngữ và hội nhập quốc tế",
            maxPoints: 4,
            modes: PARTICIPATION_MODES,
          }),
        ],
      },
    ],
  },
  {
    code: "TC5",
    number: 5,
    title:
      "Công tác xây dựng tổ chức Đoàn, mở rộng mặt trận đoàn kết, tập hợp thanh niên; Đoàn tham gia xây dựng Đảng",
    sections: [
      {
        code: "TC5.ND14",
        number: 14,
        title: "Công tác đoàn viên",
        conditions: [
          condition("TC5.ND14.1", {
            title: "100% đoàn viên trưởng thành đoàn được thể hiện thông tin trên Phần mềm Quản lý đoàn viên",
            maxPoints: 3,
            requiresDeclaration: false,
          }),
          condition("TC5.ND14.6", {
            title: "Sử dụng BK UNION HUB để quản lý và điểm danh đoàn viên từ 05 hoạt động trở lên",
            maxPoints: 15,
            entry: {
              activities: [
                activity("chao-tan-sinh-vien", "Chào tân sinh viên", "2026-09-20"),
                activity("hien-mau", "Hiến máu tình nguyện", "2026-10-18"),
              ],
            },
          }),
        ],
      },
      {
        code: "TC5.ND16",
        number: 16,
        title: "Công tác Đoàn tham gia xây dựng Đảng",
        conditions: [
          condition("TC5.ND16.1", {
            title: "Hoàn thành công tác giới thiệu Đoàn viên ưu tú cho Đảng năm học 2026–2027",
            maxPoints: 3,
            requiredEvidence: ["confirmed_member_list"],
          }),
        ],
      },
    ],
  },
  {
    code: "TC6",
    number: 6,
    title: "Công tác thông tin phục vụ chỉ đạo, điều hành",
    sections: [
      {
        code: "TC6.ND17",
        number: 17,
        title: "Công tác thông tin phục vụ chỉ đạo, điều hành",
        conditions: [
          condition("TC6.ND17.1", {
            title: "Trích nộp đoàn phí năm học 2026–2027 đúng quy định",
            maxPoints: 3,
            requiresDeclaration: false,
          }),
        ],
      },
    ],
  },
  {
    code: "TC7",
    number: 7,
    title: "Tham gia các chương trình do Đoàn TN - Hội SV ĐHĐN, TP Đà Nẵng, Trung ương tổ chức",
    sections: [
      {
        code: "TC7.ND18",
        number: 18,
        title: "Triển khai các chương trình của Đoàn TN - Hội SV ĐHĐN",
        conditions: [
          condition("TC7.ND18.1", {
            title: "Tham gia cuộc thi có vòng thi online (đoàn viên, sinh viên tham gia cá nhân)",
            maxPoints: 5,
            requiredEvidence: ["fanpage_link"],
          }),
        ],
      },
    ],
  },
];
