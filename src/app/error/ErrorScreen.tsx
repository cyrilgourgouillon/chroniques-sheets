import {
  useEffect, useRef, useState,
} from 'react';
import { endOpening } from '@/app/lib/opening';
import { t } from '@/shared/i18n';
import { downloadRawFile } from '@/shared/sheet/model';
import { version as APP_VERSION } from '../../../package.json';
import { ERROR_SCREEN_STYLES } from './errorScreenStyles';
import { backupFile, storedCharacters } from './storedCharacters';

/** A file of the previous version, asked for after an update has replaced it. */
const OUTDATED_PAGE = /dynamically imported module|importing a module script failed|error loading dynamically/i;
/** Remembers across a reload that the page has just failed. */
const LAST_CRASH_KEY = 'chroniques-dernier-plantage';
const SAME_CRASH_MS = 60_000;

/** Whether reloading has already been tried. */
function crashedRecently() {
  try {
    const previous = Number(sessionStorage.getItem(LAST_CRASH_KEY));
    return previous > 0 && Date.now() - previous < SAME_CRASH_MS;
  } catch {
    return false;
  }
}

function rememberCrash() {
  try {
    sessionStorage.setItem(LAST_CRASH_KEY, String(Date.now()));
  } catch {
    // Without storage, every crash is a first one.
  }
}

function openCharacter(path: string) {
  window.location.hash = `#${path}`;
  window.location.reload();
}

/** The die of the app: cracked on its worst face, or whole on its best one when nothing is broken. */
function FateDie({ cracked }: { cracked: boolean }) {
  return (
    <svg className="app-error-die" viewBox="0 0 120 132" aria-hidden="true" focusable="false">
      <path d="M60 4 114 35v62L60 128 6 97V35Z" fill="#3a3538" stroke="#15110f" strokeWidth="3" strokeLinejoin="round" />
      <path d="M60 4 28 88h64Z" fill="#6d666b" />
      <path d="M60 4 6 35l22 53Z" fill="#544d52" />
      <path d="M60 4 114 35 92 88Z" fill="#4b454a" />
      <path d="M28 88h64L60 128Z" fill="#2d282b" />
      <path d="M60 4 28 88h64ZM6 35l22 53L6 97M114 35 92 88l22 9M28 88l32 40 32-40" fill="none" stroke="#9b949a" strokeOpacity=".55" strokeWidth="1.6" strokeLinejoin="round" />
      {cracked && <path d="m114 38-15 9 3 13-17 8 5 13-12 9 3 13-14 13M99 47l-12-6M85 68l-10-8M81 103l10 6" fill="none" stroke="#ff7a3c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
      <text x="58" y="79" fill="#f4efe6" fontFamily="Marcellus, Georgia, serif" fontSize={cracked ? 46 : 36} textAnchor="middle">{cracked ? 1 : 20}</text>
    </svg>
  );
}

interface ErrorScreenProps {
  error: unknown;
  componentStack?: string | null;
}

/** What is left when the page cannot be drawn: the news about the characters first, then the ways out. */
export default function ErrorScreen({ error, componentStack }: ErrorScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [again] = useState(crashedRecently);
  const [characters] = useState(() => storedCharacters(window.location.hash));
  const [backup] = useState(() => backupFile() !== null);
  const [copied, setCopied] = useState(false);
  useEffect(endOpening, []);
  useEffect(() => {
    heading.current?.focus();
    rememberCrash();
  }, []);

  const message = error instanceof Error ? error.message : String(error);
  // With no network, a missing file says nothing about a new version.
  const outdated = navigator.onLine && OUTDATED_PAGE.test(message);
  const report = [
    `Chroniques Sheets ${APP_VERSION}`,
    window.location.href,
    navigator.userAgent,
    '',
    error instanceof Error ? error.stack ?? message : message,
    componentStack?.trim(),
  ].filter((line) => line !== undefined && line !== null).join('\n');
  const others = characters.filter(({ isOpen }) => !isOpen);
  let lead = t('crashLead');
  if (outdated) lead = t('outdatedLead');
  else if (again) lead = t('crashAgainLead');

  // Reloading has just failed: what matters now is a copy of the characters.
  const saveFirst = backup && again && !outdated;
  const saveButton = backup && (
    <button
      type="button"
      className={saveFirst ? 'app-error-primary' : undefined}
      onClick={() => {
        const file = backupFile();
        if (file) downloadRawFile(file.contents, file.name);
      }}
    >
      {t('downloadBackup')}
    </button>
  );

  return (
    <main className="app-error">
      <style>{ERROR_SCREEN_STYLES}</style>
      <div className="app-error-card">
        <div className="app-error-top" role="alert">
          <FateDie cracked={!outdated} />
          <div>
            <h1 ref={heading} tabIndex={-1}>{t(outdated ? 'outdatedTitle' : 'criticalFailureTitle')}</h1>
            <p className="app-error-lead">{lead}</p>
          </div>
        </div>
        {characters.length > 0 && (
          <p className="app-error-safe">
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="m4 10.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {characters.length === 1 ? t('oneCharacterSafe', { name: characters[0].label }) : t('charactersSafe', { count: characters.length })}
          </p>
        )}
        <div className="app-error-actions">
          {saveFirst && saveButton}
          <button type="button" className={saveFirst ? undefined : 'app-error-primary'} onClick={() => window.location.reload()}>{t('reloadPage')}</button>
          {!saveFirst && saveButton}
        </div>
        {!outdated && others.length > 0 && (
          <section aria-labelledby="app-error-others-title">
            <h2 id="app-error-others-title">{t('openAnotherCharacter')}</h2>
            <p className="app-error-hint">{t('openAnotherCharacterHint')}</p>
            <ul className="app-error-others">
              {others.map(({
                id, label, detail, path,
              }) => (
                <li key={id}>
                  <button type="button" onClick={() => openCharacter(path)}>
                    {label}
                    {detail && <small>{detail}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <details>
          <summary>{t('technicalDetails')}</summary>
          <pre>{report}</pre>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(report).then(() => setCopied(true), () => setCopied(false));
            }}
          >
            {t(copied ? 'detailsCopied' : 'copyDetails')}
          </button>
        </details>
      </div>
    </main>
  );
}
