import type { SheetData } from '@/shared/sheet/types';
import { serializeSheet, sheetFileName } from './sheetSerializer';

const JSON_MIME_TYPE = 'application/json;charset=utf-8';

export const downloadBlob = (contents: Blob, fileName: string) => {
  const url = URL.createObjectURL(contents);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
  return fileName;
};

const download = (contents: string, fileName: string) => downloadBlob(new Blob([contents], { type: JSON_MIME_TYPE }), fileName);

/** Downloads a raw text payload, used for recovery of unreadable saved data. */
export const downloadRawFile = (contents: string, fileName: string) => download(contents, fileName);

export const readFileAsText = (file: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsText(file);
});

/** Triggers a browser download of the sheet and returns the file name used. */
export const downloadSheet = (data: SheetData) => download(
  // some browsers start the download asynchronously: the URL is revoked on a timer
  serializeSheet(data, { timestamp: true }),
  sheetFileName(data),
);
