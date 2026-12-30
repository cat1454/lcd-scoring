import type {
  Activity,
  ActivityPeriod,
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
  self_organized: { evidence: EVENT_EVIDENCE },
  participation: { evidence: [] },
};

/** Ba cột chữ lặp lại ở nhiều điều kiện, chép từ file bộ tiêu chí. */
const EVENT_TEXT = {
  resultRequirement:
    "Có kế hoạch (đã được Đoàn trường phê duyệt), báo cáo tổng kết, bài viết trên Fanpage Liên Chi đoàn",
  evidenceRequirement:
    "Kế hoạch (đã được Đoàn trường phê duyệt), báo cáo tổng kết, bài viết trên Fanpage Liên Chi đoàn",
};
const PARTICIPATION_TEXT = {
  resultRequirement:
    "- Tham gia hoạt động do Đoàn trường tổ chức: Tham gia theo đúng số lượng điều động\n- Liên Chi đoàn tự tổ chức: Có kế hoạch (đã được Đoàn trường phê duyệt), báo cáo tổng kết, bài viết trên Fanpage Liên Chi đoàn",
  evidenceRequirement:
    "- Tham gia hoạt động do Đoàn trường tổ chức: Không yêu cầu minh chứng.\n- Liên Chi đoàn tự tổ chức: Kế hoạch (đã được Đoàn trường phê duyệt), báo cáo tổng kết, bài viết trên Fanpage Liên Chi đoàn",
};
const passFailText = (points: number) => `- Đạt điều kiện: ${points} điểm\n- Không đạt điều kiện: 0 điểm`;
const participationText = (organized: number, joined: number) =>
  `- Liên Chi đoàn tự tổ chức: ${organized} điểm.\n- Liên Chi đoàn tham gia đủ số lượng điều động: ${joined} điểm\n- Không đạt điều kiện: 0 điểm`;

export const SAMPLE_ACTIVITY_PERIOD: ActivityPeriod = { startsOn: "2026-09-01", endsOn: "2027-07-31" };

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
  Partial<Omit<Condition, "code" | "kind" | "number" | "title" | "maxPoints" | "entry">> & {
    entry?: Partial<ConditionEntry>;
  };

function condition(code: string, { entry, ...rest }: SampleCondition): Condition {
  return {
    code,
    kind: "condition",
    number: code.split(".ND")[1],
    requiresDeclaration: true,
    requiredEvidence: [],
    countsActivityOnce: true,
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
            resultRequirement:
              "Liên Chi đoàn thực hiện triển khai đăng bài trên fanpage, không đăng quá 1 bài/tuần (nếu vượt số lượng 1 bài/tuần thì chỉ tính 1 bài)",
            evidenceRequirement: "- Đường link bài đăng\n- Yêu cầu có logo Đại học Đà Nẵng và logo Đoàn.",
            scoringRuleText: "- Đủ từ 05 bài: 5 điểm.\n- Từ 02 đến 04 bài: 2 điểm.\n- Dưới 02 bài: 0 điểm",
            requiredEvidence: ["fanpage_link"],
            entry: {
              selfScore: 5,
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
            resultRequirement: "Liên Chi đoàn tổng hợp minh chứng số lượng Đoàn viên hoàn thành.",
            evidenceRequirement: "Đường link tổng hợp hình ảnh hoàn thành bài viết nộp về văn phòng Đoàn Trường đúng hạn.",
            scoringRuleText: "- Đạt 100%: 3 điểm.\n- Từ 70%: 2 điểm\n- Từ 50%: 1 điểm\n- Không đạt yêu cầu: 0 điểm",
            requiredEvidence: ["completion_summary"],
            entry: { selfScore: 2, links: [driveLink("completion_summary", "nghi-quyet")] },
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
            ...PARTICIPATION_TEXT,
            scoringRuleText: passFailText(3),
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
            ...PARTICIPATION_TEXT,
            scoringRuleText: participationText(3, 2),
            activityStartsOn: "2027-07-20",
            activityEndsOn: "2027-07-27",
            modes: PARTICIPATION_MODES,
          }),
          condition("TC1.ND3.3", {
            title: "Tổ chức ít nhất 01 hoạt động về nguồn, gặp mặt truyền thống, thăm cựu Thanh niên xung phong",
            maxPoints: 3,
            ...EVENT_TEXT,
            scoringRuleText: passFailText(3),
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
            ...PARTICIPATION_TEXT,
            scoringRuleText: participationText(3, 2),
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
            ...EVENT_TEXT,
            scoringRuleText: "- Tổ chức lần 1: 1 điểm\n- Tổ chức lần 2: 1 điểm\n- Tổ chức lần 3: 2 điểm\n- Tổ chức lần 4: 2 điểm",
            requiredEvidence: EVENT_EVIDENCE,
          }),
          condition("TC2.ND6.4", {
            title: "Liên Chi đoàn tổ chức Chương trình Tình nguyện mùa đông hoặc Xuân Tình nguyện",
            maxPoints: 10,
            resultRequirement: EVENT_TEXT.resultRequirement,
            evidenceRequirement:
              "1. Kế hoạch triển khai;\n2. Báo cáo kết quả\n3. Đường link hoặc hình ảnh (nêu rõ ngày, tháng, năm, địa điểm, nội dung)",
            scoringRuleText: "- Có tổ chức: 10 điểm;\n- Không tổ chức: 0",
            requiredEvidence: ["approved_plan", "summary_report", "link_or_photo"],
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
            ...EVENT_TEXT,
            scoringRuleText: passFailText(4),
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
            ...PARTICIPATION_TEXT,
            scoringRuleText: participationText(4, 2),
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
            countsActivityOnce: false,
            resultRequirement: "Liên Chi đoàn khai danh sách hoạt động (tên, ngày tổ chức) có điểm danh trên BK UNION HUB.",
            evidenceRequirement: "Không yêu cầu hình ảnh. Đoàn trường đối chiếu dữ liệu điểm danh trên BK UNION HUB.",
            scoringRuleText: "- Dưới 5 hoạt động: 0 điểm\n- 5 hoạt động: 10 điểm\n- Từ 6 hoạt động trở lên: 15 điểm",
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
            resultRequirement: "Danh sách đoàn viên ưu tú giới thiệu cho Đảng đã được Chi bộ thông qua",
            evidenceRequirement: "Danh sách đoàn viên ưu tú giới thiệu cho Đảng có xác nhận từ Chi bộ",
            scoringRuleText: "- Đạt: 3 điểm.\n- Không đạt: 0 điểm.",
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
            resultRequirement: "Link bài đăng triển khai cuộc thi của Liên chi đoàn",
            evidenceRequirement:
              "- Link bài đăng triển khai cuộc thi của Liên chi đoàn\n- Đoàn trường sẽ chủ động lấy số liệu đánh giá",
            requiredEvidence: ["fanpage_link"],
          }),
        ],
      },
    ],
  },
];
