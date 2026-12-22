import type { ReactNode } from 'react';

type SummarySectionProps = {
  title: string;
  className?: string;
  /** Where the shortcuts of small screens land. */
  anchor?: string;
  /** Next to the title. */
  aside?: ReactNode;
  children?: ReactNode;
  /** Shown instead of the content when there is none. */
  emptyMessage?: string;
};

export default function SummarySection({
  title, className = '', anchor, aside, children, emptyMessage,
}: SummarySectionProps) {
  return (
    <section className={`summary-card ${className}`} id={anchor}>
      <div className="summary-card-heading">
        <h3>{title}</h3>
        {aside}
      </div>
      {emptyMessage ? <p className="summary-empty">{emptyMessage}</p> : children}
    </section>
  );
}
