// Ventana de confirmación. Usa <dialog>, que ya trae el navegador: oscurece el
// fondo, no deja tocar lo de atrás y se cierra con la tecla Esc.
import { useEffect, useRef } from "react";

type Props = {
  title: string;
  text: string;
  confirmLabel: string;
  busy: boolean; // true mientras se está haciendo la acción
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ title, text, confirmLabel, busy, onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault(); // Esc: lo cierra React, no el navegador
        onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl p-6 text-ink backdrop:bg-black/40"
    >
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 text-sm text-muted">{text}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          onClick={onCancel}
          disabled={busy}
          className="cursor-pointer rounded-lg border border-line px-4 py-2 font-semibold"
        >
          Cancelar
        </button>
        <button
          onClick={onConfirm}
          disabled={busy}
          className="cursor-pointer rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:cursor-wait disabled:opacity-60"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
