import {
  memo, useMemo, type ReactNode, type Ref,
} from 'react';
import { t } from '@/shared/i18n';

const TOKEN = /("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b|\b(?:true|false|null)\b|[{}:,]|\x5B|\x5D)/g;

/** A string never goes over a line: each one is coloured on its own. */
function colored(line: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  [...line.matchAll(TOKEN)].forEach((match, index) => {
    const [token] = match;
    if (match.index > cursor) nodes.push(line.slice(cursor, match.index));
    let kind = 'json-punctuation';
    if (token.startsWith('"')) kind = /^\s*:/.test(line.slice(match.index + token.length)) ? 'json-key' : 'json-string';
    else if (/^[tfn]/.test(token)) kind = 'json-literal';
    else if (/^-?\d/.test(token)) kind = 'json-number';
    nodes.push(<span className={kind} key={index}>{token}</span>);
    cursor = match.index + token.length;
  });
  if (cursor < line.length) nodes.push(line.slice(cursor));
  return nodes;
}

/** Only the lines that changed are coloured again. */
const Line = memo(({ text, number, mark }: { text: string; number: number; mark?: 'fault' | 'found' | 'current' }) => (
  <span className="json-line" data-line={number} data-mark={mark}>
    {colored(text)}
    {'\n'}
  </span>
));

interface JsonTextProps {
  text: string;
  onChange: (text: string) => void;
  /** The lines that hold what is looked for, and the one to show. */
  found: readonly number[];
  current: number | null;
  faultLine: number | null;
  fieldRef: Ref<HTMLTextAreaElement>;
}

/** The raw text. The field is transparent, over the same text in colour: both wrap alike, and scroll as one. */
export default function JsonText({
  text, onChange, found, current, faultLine, fieldRef,
}: JsonTextProps) {
  const lines = useMemo(() => text.split('\n'), [text]);
  const isFound = useMemo(() => new Set(found), [found]);
  const markOf = (number: number) => {
    if (number === faultLine) return 'fault';
    if (number === current) return 'current';
    return isFound.has(number) ? 'found' : undefined;
  };
  return (
    <div className="json-text" style={{ '--digits': String(lines.length).length } as React.CSSProperties}>
      <pre aria-hidden="true">{lines.map((line, index) => <Line key={index} text={line} number={index + 1} mark={markOf(index + 1)} />)}</pre>
      <textarea
        ref={fieldRef}
        aria-label={t('editableRawJson')}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        value={text}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
