import { t } from '@/shared/i18n';
import {
  Suspense, lazy, useState, type ComponentPropsWithoutRef,
} from 'react';
import { useSheet, useSheetField } from '@/shared/sheet/SheetContext';

const MarkdownPreview = lazy(() => import('./MarkdownPreview'));

export default function TextAreaField({ name, className = 'ef', ...props }: { name: string } & Omit<ComponentPropsWithoutRef<'textarea'>, 'name'>) {
  const { data } = useSheet();
  const [value, setValue] = useSheetField(name, { textArea: true });
  const [previewOverride, setPreviewOverride] = useState<boolean | null>(null);
  const preview = previewOverride ?? (data.textarea_mode === 'visual');
  const fieldVariants = className.split(/\s+/).filter((classNamePart) => classNamePart && classNamePart !== 'ef').join(' ');

  return (
    <div className={`markdown-field ${fieldVariants}`} data-mode={preview ? 'visual' : 'edit'}>
      <textarea
        className={className}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        {...props}
        aria-hidden={preview ? 'true' : undefined}
        tabIndex={preview ? -1 : props.tabIndex}
      />
      <div className={`ef ${fieldVariants} markdown-preview`} aria-hidden={!preview}>
        {/* the preview is laid over the text area, so leaving it empty while editing changes no layout */}
        {preview && (
          <Suspense fallback={<span className="markdown-placeholder">{value}</span>}>
            <MarkdownPreview value={value} placeholder={props.placeholder} />
          </Suspense>
        )}
      </div>
      <button
        type="button"
        className="markdown-toggle"
        aria-label={preview ? t('modifyText') : t('showMarkdownPreview')}
        aria-pressed={preview}
        title={preview ? t('edit') : t('previewMarkdown')}
        onClick={() => setPreviewOverride((current) => !(current ?? (data.textarea_mode === 'visual')))}
      >
        {preview ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}
