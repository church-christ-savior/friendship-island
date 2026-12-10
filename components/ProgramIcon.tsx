import type { ProgramIconName } from "@/lib/content";

type Props = { name: ProgramIconName };

export default function ProgramIcon({ name }: Props) {
  const common = {
    viewBox: "0 0 64 64",
    width: 52,
    height: 52,
    fill: "none",
    "aria-hidden": true as const,
  };

  switch (name) {
    case "theater":
      return <svg {...common}><path d="M8 14h48v7H8z" fill="#F3C94B"/><path d="M11 21h42v32H11z" fill="#FFF3D6"/><path d="M11 21h12v32H11c5-8 5-23 0-32Zm42 0H41v32h12c-5-8-5-23 0-32Z" fill="#D9484D"/><path d="M23 21c2 8 2 23 0 32m18-32c-2 8-2 23 0 32" stroke="#B52F41" strokeWidth="3"/><path d="m32 28 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L32 28Z" fill="#F3C94B"/></svg>;
    case "gift":
      return <svg {...common}><path d="M10 27h44v28H10z" fill="#3F78C5"/><path d="M7 21h50v10H7z" fill="#F2C84B"/><path d="M28 21h9v34h-9z" fill="#E34B4B"/><path d="M32 21c-14 0-18-11-10-12 5 0 9 7 10 12Zm0 0c14 0 18-11 10-12-5 0-9 7-10 12Z" fill="#53A66B" stroke="#348352" strokeWidth="2"/><path d="M15 38h8m18 0h8" stroke="#8FC4F4" strokeWidth="3" strokeLinecap="round"/></svg>;
    case "craft":
      return <svg {...common}><path d="M34 9 55 18 39 55 18 46z" fill="#82C4F2"/><path d="m34 9 8 3-16 37-8-3z" fill="#F6D66E"/><path d="m14 17 8 8-7 8-8-8z" fill="#E65555"/><circle cx="11" cy="21" r="5" fill="#FFF3D6" stroke="#355F9C" strokeWidth="3"/><circle cx="20" cy="30" r="5" fill="#FFF3D6" stroke="#355F9C" strokeWidth="3"/><path d="m44 45 10 10" stroke="#D94A4A" strokeWidth="5" strokeLinecap="round"/><path d="m52 53 5 5-6 2-2-3z" fill="#F3C94B"/></svg>;
    case "cooking":
      return <svg {...common}><path d="m12 31 4 24h30l5-24H12Z" fill="#E9A75C"/><path d="M13 32h37" stroke="#C87848" strokeWidth="3"/><path d="M15 29c0-5 4-8 9-8 1-8 14-9 17-1 6-1 11 3 11 9H15Z" fill="#FFF0D0"/><circle cx="28" cy="14" r="4" fill="#E34B4B"/><path d="M47 12c5 0 7 4 7 8 0 5-4 9-8 9s-7-4-7-9 3-8 8-8Z" fill="#BD743F"/><circle cx="44" cy="19" r="1.5" fill="#F8D479"/><circle cx="50" cy="17" r="1.5" fill="#F8D479"/><circle cx="48" cy="24" r="1.5" fill="#F8D479"/></svg>;
    case "games":
      return <svg {...common}><path d="M16 52h23l-3-6c-2-3-3-6-2-10 1-3 4-5 4-9 0-6-5-10-11-10s-11 4-11 10c0 4 3 6 4 9 1 4 0 7-2 10l-2 6Z" fill="#5EA4D9" stroke="#376EA8" strokeWidth="2"/><path d="M41 33h16v16H41z" fill="#F4D36B" stroke="#BA8C31" strokeWidth="2"/><circle cx="46" cy="38" r="1.8" fill="#6D542B"/><circle cx="52" cy="44" r="1.8" fill="#6D542B"/><path d="M12 55h47" stroke="#326092" strokeWidth="3" strokeLinecap="round"/></svg>;
    case "story":
      return <svg {...common}><path d="M8 16c10-4 18-2 24 3v34c-6-5-14-7-24-3V16Z" fill="#FFF5DC" stroke="#B9873B" strokeWidth="2"/><path d="M56 16c-10-4-18-2-24 3v34c6-5 14-7 24-3V16Z" fill="#FFF5DC" stroke="#B9873B" strokeWidth="2"/><path d="M32 19v34" stroke="#D6AD61" strokeWidth="2"/><path d="m45 23 1.8 3.7 4.1.6-3 2.9.7 4.1-3.6-1.9-3.7 1.9.7-4.1-3-2.9 4.1-.6L45 23Z" fill="#E5B83F"/><path d="M13 23c5-1 10 0 14 2m-14 4c5-1 10 0 14 2m-14 4c4-.5 8 0 11 1" stroke="#8DABC4" strokeWidth="2" strokeLinecap="round"/></svg>;
  }
}
