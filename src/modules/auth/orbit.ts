import { findLogoPath, units } from "@/config/units";

/** Bán kính ba quỹ đạo, từ trong ra ngoài. */
export const RING_RADII_PX = [228, 302, 380] as const;
/** Cỡ logo khoa trên từng quỹ đạo. */
export const PLANET_SIZES_PX = [56, 60, 64] as const;
export const SUN_SIZE_PX = 112;
/** Tỉ lệ ép dọc vòng tròn thành elip, bằng cos(66 độ): quỹ đạo như nhìn chếch từ trên xuống. */
export const ORBIT_SQUASH = 0.4067;

const SCHOOL_UNIT_ID = "dhbk";
const ANGLE_STEP_DEG = 360 / 9;
const UNIT_NAME_PREFIX = /^Liên chi đoàn khoa\s+/i;
const MONOGRAM_MAX_LETTERS = 3;
const SKIPPED_WORDS = new Set(["và"]);
const TRAIL_LENGTH_DEG = 70;

export interface OrbitPlanet {
  unitId: string;
  name: string;
  /** Quỹ đạo 0, 1, 2 tính từ trong ra. */
  ring: number;
  /** Góc ban đầu trên quỹ đạo; 9 khoa cách đều 40 độ nên không đè lên nhau. */
  angleDeg: number;
  /** Không có khi LCĐ chỉ tạm dùng logo trường; khi đó hiện chữ viết tắt. */
  logoPath?: string;
  monogram: string;
}

/** Chữ viết tắt từ tên khoa, ví dụ "Liên chi đoàn khoa Xây dựng" thành "XD". */
export function toMonogram(unitName: string): string {
  return unitName
    .replace(UNIT_NAME_PREFIX, "")
    .split(/[\s,]+/)
    .filter((word) => word && !SKIPPED_WORDS.has(word.toLowerCase()))
    .slice(0, MONOGRAM_MAX_LETTERS)
    .map((word) => word[0].toLocaleUpperCase("vi"))
    .join("");
}

export function schoolLogoPath(): string | undefined {
  return findLogoPath(SCHOOL_UNIT_ID);
}

/** Xếp 9 LCĐ lên 3 quỹ đạo, xen kẽ từng quỹ đạo để các logo rải đều quanh logo trường. */
export function buildOrbitPlanets(): OrbitPlanet[] {
  const schoolLogo = schoolLogoPath();
  return units
    .filter(({ kind }) => kind === "lcd")
    .map((unit, index) => {
      const logoPath = findLogoPath(unit.id);
      return {
        unitId: unit.id,
        name: unit.name,
        ring: index % RING_RADII_PX.length,
        angleDeg: index * ANGLE_STEP_DEG,
        logoPath: logoPath && logoPath !== schoolLogo ? logoPath : undefined,
        monogram: toMonogram(unit.name),
      };
    });
}

/**
 * Vệt sáng đuôi sau mỗi logo trên một quỹ đạo, vẽ bằng conic-gradient (0 độ ở hướng 12 giờ).
 * Gốc của gradient đặt ngay sau đầu một vệt để không vệt nào vắt qua 0 độ.
 */
export function trailGradient(planets: OrbitPlanet[], color: string): string {
  const transparent = `color-mix(in srgb, ${color} 0%, transparent)`;
  const heads = planets.map(({ angleDeg }) => (angleDeg + 90) % 360);
  const origin = (Math.min(...heads) + 1) % 360;
  const stops = heads
    .map((head) => (head - origin + 360) % 360)
    .sort((a, b) => a - b)
    .flatMap((head) => [`${transparent} ${head - TRAIL_LENGTH_DEG}deg`, `${color} ${head}deg`, `${transparent} ${head + 0.5}deg`]);
  return `conic-gradient(from ${origin}deg, ${transparent} 0deg, ${stops.join(", ")}, ${transparent} 360deg)`;
}
