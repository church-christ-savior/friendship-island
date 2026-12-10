"use client";
import { useRef, type ReactNode } from "react";
import ApplyForm from "./ApplyForm";

type Props = { className?: string; children?: ReactNode; date: string; place: string };

export default function ApplyButton({ className = "btn", children = "Записатися", date, place }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className={className} onClick={() => ref.current?.showModal()}>{children}</button>
      <dialog ref={ref} className="modal" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
        <div className="modal-head">
          <h2>Реєстрація на Різдвяна зустріч</h2>
          <button className="close" aria-label="Закрити" onClick={() => ref.current?.close()}>×</button>
        </div>
        <ApplyForm date={date} place={place} />
      </dialog>
    </>
  );
}
