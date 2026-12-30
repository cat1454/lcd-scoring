import Image from "next/image";

import { findLogoPath } from "@/config/units";
import { cn } from "@/lib/utils";

/** Khớp với cỡ lớn nhất đang dùng; kích thước hiển thị do `className` quyết định. */
const LOGO_SIZE_PX = 40;

interface UnitLogoProps {
  unitId: string;
  className?: string;
}

/** Logo đứng cạnh tên đơn vị nên để trống `alt`, tránh trình đọc màn hình đọc tên hai lần. */
export function UnitLogo({ unitId, className }: UnitLogoProps) {
  const logoPath = findLogoPath(unitId);
  if (!logoPath) return null;

  return (
    <Image
      src={logoPath}
      alt=""
      width={LOGO_SIZE_PX}
      height={LOGO_SIZE_PX}
      unoptimized
      className={cn("shrink-0 object-contain", className)}
    />
  );
}
