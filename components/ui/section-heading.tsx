import type { ReactNode } from 'react';

export function SectionHead({
  number,
  title,
  accent,
  titleNote,
  aside,
  id,
}: {
  number: string;
  title: string;
  accent: string;
  titleNote?: ReactNode;
  aside: ReactNode;
  id: string;
}) {
  return (
    <div className="section-head reveal">
      <div className={titleNote ? 'section-head-with-note' : undefined}>
        <span className="mono">{number}</span>
        <h2 id={id}>
          {title} <em>{accent}</em>
        </h2>
        {titleNote}
      </div>
      <p>{aside}</p>
    </div>
  );
}
