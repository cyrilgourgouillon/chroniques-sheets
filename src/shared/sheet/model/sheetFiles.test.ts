import assert from 'node:assert/strict';
import test, { describe, mock } from 'node:test';
import { installDom } from '@/test/dom';

const window = installDom();
const { downloadRawFile, downloadSheet } = await import('./sheetFiles');

const withDownloadMocks = (run: (clicks: { href: string; download: string }[]) => void) => {
  const clicks: { href: string; download: string }[] = [];
  const revoked: string[] = [];
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  Object.assign(URL, {
    createObjectURL: () => 'blob:test',
    revokeObjectURL: (url: string) => { revoked.push(url); },
  });
  const click = mock.method(window.HTMLAnchorElement.prototype, 'click', function record(this: HTMLAnchorElement) {
    clicks.push({ href: this.href, download: this.download });
  });
  try {
    run(clicks);
  } finally {
    click.mock.restore();
    Object.assign(URL, { createObjectURL: originalCreate, revokeObjectURL: originalRevoke });
  }
};

describe('sheetFiles', () => {
  test('downloads raw recovery payloads as JSON', () => {
    withDownloadMocks((clicks) => {
      assert.equal(downloadRawFile('{broken', 'fiche-secours.json'), 'fiche-secours.json');
      assert.deepEqual(clicks, [{ href: 'blob:test', download: 'fiche-secours.json' }]);
    });
  });

  test('downloads a named sheet with a timestamped payload', () => {
    withDownloadMocks((clicks) => {
      assert.equal(downloadSheet({ nom_personnage: 'Kaela/Test', niveau: '5' }), 'Kaela-Test.json');
      assert.deepEqual(clicks, [{ href: 'blob:test', download: 'Kaela-Test.json' }]);
    });
  });
});
