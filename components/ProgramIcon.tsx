import type { CSSProperties } from "react";
import type { ProgramIconName } from "@/lib/content";

type Props = { name: ProgramIconName };

const positions: Record<ProgramIconName, string> = {
  theater: "0% 0%",
  gift: "50% 0%",
  craft: "100% 0%",
  cooking: "0% 100%",
  games: "50% 100%",
  story: "100% 100%",
};

export default function ProgramIcon({ name }: Props) {
  const style = { backgroundPosition: positions[name] } as CSSProperties;
  return <span className={`program-art program-art-${name}`} style={style} aria-hidden="true" />;
}
