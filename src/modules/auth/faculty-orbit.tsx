import Image from "next/image";
import type { CSSProperties } from "react";

import styles from "./faculty-orbit.module.css";
import { buildOrbitPlanets, RING_RADII_PX, schoolLogoPath, trailGradient, type OrbitPlanet } from "./orbit";

const PLANET_SIZES_PX = [56, 60, 64];
const RING_ALPHAS = [0.34, 0.28, 0.22];
const TRAIL_COLOR = "rgb(31 95 174 / 0.9)";
const LOGO_FILL = 0.7;
const SUN_LOGO_PX = 88;

type CssVars = CSSProperties & Record<`--${string}`, string | number>;

/** 9 logo khoa bay trên 3 quỹ đạo quanh logo trường; chỉ để trang trí nên ẩn với trình đọc màn hình. */
export function FacultyOrbit() {
  const planets = buildOrbitPlanets();
  const sunLogo = schoolLogoPath();

  return (
    <div className={styles.scene} aria-hidden>
      <div className={styles.glow} />
      {RING_RADII_PX.map((radius, ring) => (
        <Ring key={radius} ring={ring} radius={radius} planets={planets.filter((planet) => planet.ring === ring)} />
      ))}
      <div className={styles.sun}>
        {sunLogo && <Image src={sunLogo} alt="" width={SUN_LOGO_PX} height={SUN_LOGO_PX} unoptimized />}
      </div>
    </div>
  );
}

function Ring({ ring, radius, planets }: { ring: number; radius: number; planets: OrbitPlanet[] }) {
  const size = PLANET_SIZES_PX[ring];
  const planeStyle: CssVars = { "--radius": `${radius}px`, "--size": `${size}px`, "--ring-alpha": RING_ALPHAS[ring] };

  return (
    <div className={styles.plane} style={planeStyle}>
      <div className={styles.ring}>
        <div className={styles.trail} style={{ background: trailGradient(planets, TRAIL_COLOR) }} />
        {planets.map((planet) => (
          <div key={planet.unitId} className={styles.slot} style={{ "--angle": `${planet.angleDeg}deg` } as CssVars}>
            <div className={styles.face}>
              <PlanetMark planet={planet} size={Math.round(size * LOGO_FILL)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlanetMark({ planet, size }: { planet: OrbitPlanet; size: number }) {
  if (!planet.logoPath) return <span className={styles.monogram}>{planet.monogram}</span>;
  return <Image src={planet.logoPath} alt="" width={size} height={size} unoptimized className="object-contain" />;
}
