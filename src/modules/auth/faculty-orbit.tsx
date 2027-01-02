import Image from "next/image";
import type { CSSProperties } from "react";

import styles from "./faculty-orbit.module.css";
import {
  buildOrbitPlanets,
  ORBIT_SQUASH,
  PLANET_SIZES_PX,
  RING_RADII_PX,
  schoolLogoPath,
  SUN_SIZE_PX,
  trailGradient,
  type OrbitPlanet,
} from "./orbit";

const RING_ALPHAS = [0.34, 0.28, 0.22];
const TRAIL_COLOR = "rgb(31 95 174 / 0.9)";
const LOGO_FILL = 0.7;
const SUN_LOGO_PX = Math.round(SUN_SIZE_PX * 0.78);

type CssVars = CSSProperties & Record<`--${string}`, string | number>;

const SCENE_STYLE: CssVars = { "--squash": ORBIT_SQUASH, "--sun-size": `${SUN_SIZE_PX}px` };

/**
 * 9 logo khoa bay trên 3 quỹ đạo quanh logo trường; chỉ để trang trí nên ẩn với trình đọc màn hình.
 * Vẽ theo lớp từ dưới lên: đường quỹ đạo và vệt sáng, logo trường, rồi logo khoa, để không đường nào đè lên logo.
 */
export function FacultyOrbit() {
  const planets = buildOrbitPlanets();
  const sunLogo = schoolLogoPath();
  const rings = RING_RADII_PX.map((radius, ring) => ({
    ring,
    radius,
    planets: planets.filter((planet) => planet.ring === ring),
  }));

  return (
    <div className={styles.scene} style={SCENE_STYLE} aria-hidden>
      <div className={styles.glow} />
      {rings.map((props) => (
        <Track key={props.radius} {...props} />
      ))}
      <div className={styles.sun}>
        {sunLogo && <Image src={sunLogo} alt="" width={SUN_LOGO_PX} height={SUN_LOGO_PX} unoptimized />}
      </div>
      {rings.map((props) => (
        <Planets key={props.radius} {...props} />
      ))}
    </div>
  );
}

interface RingProps {
  ring: number;
  radius: number;
  planets: OrbitPlanet[];
}

function planeStyle({ ring, radius }: RingProps): CssVars {
  return { "--radius": `${radius}px`, "--size": `${PLANET_SIZES_PX[ring]}px`, "--ring-alpha": RING_ALPHAS[ring] };
}

function Track(props: RingProps) {
  return (
    <div className={styles.plane} style={planeStyle(props)}>
      <div className={`${styles.spin} ${styles.track}`}>
        <div className={styles.trail} style={{ background: trailGradient(props.planets, TRAIL_COLOR) }} />
      </div>
    </div>
  );
}

function Planets(props: RingProps) {
  const logoSize = Math.round(PLANET_SIZES_PX[props.ring] * LOGO_FILL);
  return (
    <div className={styles.plane} style={planeStyle(props)}>
      <div className={styles.spin}>
        {props.planets.map((planet) => (
          <div key={planet.unitId} className={styles.slot} style={{ "--angle": `${planet.angleDeg}deg` } as CssVars}>
            <div className={styles.face}>
              <PlanetMark planet={planet} size={logoSize} />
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
