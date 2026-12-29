import {
  useEffect, useRef, useState, type KeyboardEvent,
} from 'react';
import { t } from '@/shared/i18n';
import Marked from './Marked';
import {
  childrenOf, flipped, isBox, isBranch, nameOf, pathKey, readAs, summaryOf, type JsonBranch, type JsonMatches, type JsonPath, type JsonValue,
} from './model/tree';

/** Written by the app at each export: changing it would do nothing. */
const WRITTEN_BY_APP = 'metadata';
const LONG_TEXT = 40;

const kindOf = (value: JsonValue) => {
  if (isBox(value) || value === null) return 'json-literal';
  return typeof value === 'number' ? 'json-number' : 'json-string';
};

interface JsonTreeProps {
  root: JsonBranch;
  opened: ReadonlySet<string>;
  onToggle: (key: string) => void;
  onChange: (path: JsonPath, value: JsonValue) => void;
  /** A value was chosen, to be changed. */
  onPick: (path: JsonPath) => void;
  query: string;
  /** What is left while something is looked for. */
  matches: JsonMatches | null;
}

function ValueField({ name, value, onDone }: { name: string; value: JsonValue; onDone: (value?: JsonValue) => void }) {
  const [text, setText] = useState(value === null ? '' : String(value));
  const field = useRef<HTMLTextAreaElement>(null);
  /** Leaving the field after Enter or Escape must not answer twice. */
  const isDone = useRef(false);
  const isLong = text.length > LONG_TEXT || text.includes('\n');
  const wasLong = useRef(isLong);
  useEffect(() => {
    // A few letters are typed over. A whole story is not, for fear of losing it.
    const end = field.current?.value.length ?? 0;
    field.current?.focus();
    field.current?.setSelectionRange(wasLong.current ? end : 0, end);
  }, []);
  const finish = (isKept: boolean) => {
    if (isDone.current) return;
    isDone.current = true;
    const next = readAs(value, text);
    onDone(isKept && next !== value ? next : undefined);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' || (event.key === 'Enter' && !event.shiftKey)) {
      event.preventDefault();
      event.stopPropagation();
      finish(event.key === 'Enter');
    }
  };
  return (
    <textarea
      ref={field}
      className="json-field"
      aria-label={t('jsonEditValue', { name })}
      rows={isLong ? 4 : 1}
      value={text}
      spellCheck={false}
      autoCapitalize="off"
      autoComplete="off"
      enterKeyHint="done"
      onChange={(event) => setText(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={() => finish(true)}
    />
  );
}

function Leaf({
  name, value, path, query, onChange, onPick,
}: { name: string; value: JsonValue; path: JsonPath } & Pick<JsonTreeProps, 'query' | 'onChange' | 'onPick'>) {
  const [isEditing, setIsEditing] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  useEffect(() => {
    // The focus was in the field that has just gone.
    if (wasEditing.current && !isEditing && document.activeElement === document.body) button.current?.focus();
    wasEditing.current = isEditing;
  }, [isEditing]);
  const text = value === '' ? t('jsonEmpty') : String(value);
  const shown = <Marked text={text} query={value === '' ? '' : query} />;
  const look = value === '' ? 'json-empty' : kindOf(value);
  return (
    <div className="json-leaf">
      <span className="json-key"><Marked text={name} query={query} /></span>
      {path[0] === WRITTEN_BY_APP && <span className={`json-value ${look}`}>{shown}</span>}
      {path[0] !== WRITTEN_BY_APP && isEditing && (
        <ValueField
          name={name}
          value={value}
          onDone={(next) => {
            setIsEditing(false);
            if (next !== undefined) onChange(path, next);
          }}
        />
      )}
      {path[0] !== WRITTEN_BY_APP && !isEditing && (
        <button
          ref={button}
          type="button"
          className={`json-value ${look}`}
          aria-label={`${t('jsonEditValue', { name })} : ${text}`}
          onClick={() => {
            onPick(path);
            if (isBox(value)) onChange(path, flipped(value));
            else setIsEditing(true);
          }}
        >
          {shown}
        </button>
      )}
    </div>
  );
}

/** The fields of a branch, one per line. A branch opens under its own line. */
function Branch({ branch, path, ...tree }: { branch: JsonBranch; path: JsonPath } & Omit<JsonTreeProps, 'root'>) {
  const {
    opened, onToggle, onChange, onPick, query, matches,
  } = tree;
  return (
    <ul>
      {childrenOf(branch).map(([name, value]) => {
        const childPath = [...path, name];
        const key = pathKey(childPath);
        if (matches && !matches.shown.has(key)) return null;
        if (!isBranch(value)) return <li key={key}><Leaf name={name} value={value} path={childPath} query={query} onChange={onChange} onPick={onPick} /></li>;
        const isOpen = opened.has(key) || Boolean(matches?.opened.has(key));
        const count = childrenOf(value).length;
        // The rows of a list are only numbers: their name stays in sight.
        const openSummary = Array.isArray(branch) ? nameOf(value) : '';
        const summary = isOpen ? openSummary : summaryOf(value);
        return (
          <li key={key}>
            <button type="button" className="json-branch" aria-expanded={isOpen} disabled={!count} onClick={() => onToggle(key)}>
              <span className="json-key"><Marked text={name} query={query} /></span>
              {Array.isArray(value) && count > 0 && <span className="json-count">{count}</span>}
              <span className="json-summary">{count ? summary : t('jsonEmpty')}</span>
            </button>
            {isOpen && <Branch branch={value} path={childPath} {...tree} />}
          </li>
        );
      })}
    </ul>
  );
}

/** The sheet as branches that open and close. A value is changed where it is read, with a finger as well. */
export default function JsonTree({ root, ...tree }: JsonTreeProps) {
  return <div className="json-tree"><Branch branch={root} path={[]} {...tree} /></div>;
}
