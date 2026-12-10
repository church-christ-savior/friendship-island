import type { CSSProperties } from "react";
import type { ProgramIconName } from "@/lib/content";

type Props = { name: ProgramIconName };

const positions: Record<ProgramIconName, { x: string; y: string; offsetX: number; offsetY: number }> = {
  theater: { x: "0%", y: "0%", offsetX: -4, offsetY: 0 },
  gift: { x: "50%", y: "0%", offsetX: -2, offsetY: -1 },
  craft: { x: "100%", y: "0%", offsetX: 1, offsetY: -3 },
  cooking: { x: "0%", y: "100%", offsetX: 0, offsetY: -1 },
  games: { x: "50%", y: "100%", offsetX: -3, offsetY: -1 },
  story: { x: "100%", y: "100%", offsetX: 1, offsetY: -1 },
};

export default function ProgramIcon({ name }: Props) {
  const { x, y, offsetX, offsetY } = positions[name];
  const adjust = (position: string, offset: number) =>
    offset === 0 ? position : `calc(${position} ${offset > 0 ? "+" : "-"} ${Math.abs(offset)}px)`;
  const style = {
    backgroundPosition: `${adjust(x, offsetX)} ${adjust(y, offsetY)}`,
    ...(name === "games" ? { clipPath: "inset(0 7px 0 0)" } : {}),
  } as CSSProperties;
  return <span className="program-art" style={style} aria-hidden="true" />;
}
