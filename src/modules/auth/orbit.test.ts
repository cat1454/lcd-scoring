import { describe, expect, it } from "vitest";

import {
  buildOrbitPlanets,
  ORBIT_SQUASH,
  PLANET_SIZES_PX,
  RING_RADII_PX,
  schoolLogoPath,
  SUN_SIZE_PX,
  toMonogram,
  trailGradient,
} from "./orbit";

describe("toMonogram", () => {
  it("lấy chữ đầu của tên khoa, bỏ phần Liên chi đoàn khoa", () => {
    expect(toMonogram("Liên chi đoàn khoa Xây dựng")).toBe("XD");
  });

  it("bỏ chữ và, dấu phẩy, tối đa 3 chữ", () => {
    expect(toMonogram("Liên chi đoàn khoa Hóa, Môi trường và Khoa học sự sống")).toBe("HMT");
    expect(toMonogram("Liên chi đoàn khoa Điện")).toBe("Đ");
  });
});

describe("buildOrbitPlanets", () => {
  const planets = buildOrbitPlanets();

  it("xếp đủ 9 LCĐ, mỗi quỹ đạo 3 khoa", () => {
    expect(planets).toHaveLength(9);
    for (const ring of RING_RADII_PX.keys()) {
      expect(planets.filter((planet) => planet.ring === ring)).toHaveLength(3);
    }
  });

  it("các khoa cách nhau 40 độ để logo không đè lên nhau", () => {
    const angles = planets.map(({ angleDeg }) => angleDeg).sort((a, b) => a - b);
    expect(angles).toEqual([0, 40, 80, 120, 160, 200, 240, 280, 320]);
  });

  it("LCĐ chỉ tạm dùng logo trường thì hiện chữ viết tắt, không lặp logo trường", () => {
    const xayDung = planets.find(({ unitId }) => unitId === "lcd-xaydung");
    expect(xayDung?.logoPath).toBeUndefined();
    expect(xayDung?.monogram).toBe("XD");
    expect(planets.filter(({ logoPath }) => logoPath === schoolLogoPath())).toHaveLength(0);
    expect(planets.filter(({ logoPath }) => logoPath)).toHaveLength(8);
  });
});

describe("trailGradient", () => {
  it("góc các điểm dừng tăng dần, không vệt nào vắt qua 0 độ", () => {
    for (const ring of RING_RADII_PX.keys()) {
      const gradient = trailGradient(buildOrbitPlanets().filter((planet) => planet.ring === ring), "#1f5fae");
      const angles = [...gradient.matchAll(/ (-?[\d.]+)deg/g)].slice(1).map((match) => Number(match[1]));
      expect(angles).toEqual([...angles].sort((a, b) => a - b));
      expect(Math.min(...angles)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("kích thước quỹ đạo", () => {
  it("logo khoa ở quỹ đạo trong không chạm logo trường khi đi qua phía trên, phía dưới", () => {
    const innerHalfHeight = RING_RADII_PX[0] * ORBIT_SQUASH;
    expect(innerHalfHeight).toBeGreaterThan(SUN_SIZE_PX / 2 + PLANET_SIZES_PX[0] / 2);
  });

  it("logo hai quỹ đạo kề nhau không chạm nhau ở hai đầu elip", () => {
    for (let ring = 1; ring < RING_RADII_PX.length; ring++) {
      const gap = RING_RADII_PX[ring] - RING_RADII_PX[ring - 1];
      expect(gap).toBeGreaterThan((PLANET_SIZES_PX[ring] + PLANET_SIZES_PX[ring - 1]) / 2);
    }
  });
});
