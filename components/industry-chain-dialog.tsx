import { useEffect, useRef, type ReactNode } from "react";

export type ChainEvidence = Record<
  string,
  { title: string; source: string; date: string; href: string; external: boolean }
>;

export function EvidenceList({
  ids,
  articles,
  chinese,
}: {
  ids: string[];
  articles: ChainEvidence;
  chinese: boolean;
}) {
  if (!ids.length)
    return <p>{chinese ? "本期快照没有符合此范围的报道。" : "No reports in this selection."}</p>;
  return (
    <ol>
      {ids.map((id) => {
        const item = articles[id];
        return item ? (
          <li key={id}>
            <a href={item.href} target="_blank" rel="noopener noreferrer">
              {item.title}
            </a>
            <small>
              {item.source} · {item.date} ·{" "}
              {item.external
                ? chinese
                  ? "原文 ↗"
                  : "Source ↗"
                : chinese
                  ? "站内新闻 ↗"
                  : "News article ↗"}
            </small>
          </li>
        ) : (
          <li key={id}>
            {chinese ? "该证据的新闻详情暂缺" : "Article details unavailable"} <small>{id}</small>
          </li>
        );
      })}
    </ol>
  );
}

export function ChainDialog({
  title,
  scope,
  closeLabel,
  onClose,
  children,
}: {
  title: string;
  scope: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="chain-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            onClose();
        }
      }}
    >
      <div className="modal-head">
        <div>
          <span className="modal-scope">{scope}</span>
          <h2 id="chain-dialog-title">{title}</h2>
        </div>
        <button autoFocus className="close" aria-label={closeLabel} onClick={onClose}>
          ×
        </button>
      </div>
      <div className="modal-content">{children}</div>
    </dialog>
  );
}
