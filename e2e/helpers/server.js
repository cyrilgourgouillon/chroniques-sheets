import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const BASE = '/chroniques-sheets/';
const TYPES = {
  html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', webp: 'image/webp', png: 'image/png', webmanifest: 'application/manifest+json',
};

/**
 * The built app on a network of its own, which a test makes slow or cuts, and where it puts a new version online. The
 * service worker makes its own requests: those of the page alone would not be enough.
 */
export async function serveBuild() {
  const network = {
    /** How long the page itself takes to answer, then everything else. */
    pageDelay: 0,
    filesDelay: 0,
    /** Files that do not come. */
    isLost: () => false,
    /** Answers with a page of its own, as a hotel does until one signs in. */
    isPortal: false,
    /** Puts the same app online under other names. */
    version: '',
  };
  const renamed = (text) => (network.version ? text.replace(/assets\/index-([\w-]+)\.js/g, `assets/index-$1${network.version}.js`) : text);
  const server = createServer(async (request, response) => {
    const file = new URL(request.url, 'http://localhost').pathname.replace(BASE, '') || 'index.html';
    const delay = file === 'index.html' ? network.pageDelay : network.filesDelay;
    if (delay) await new Promise((resolve) => { setTimeout(resolve, delay); });
    try {
      if (network.isLost(file)) throw new Error('lost');
      if (network.isPortal) {
        response.writeHead(200, { 'content-type': 'text/html' });
        response.end('<h1>Bienvenue</h1>');
        return;
      }
      const body = await readFile(`apps/sheets/dist/${network.version ? file.replace(`${network.version}.js`, '.js') : file}`);
      const isListed = file === 'index.html' || file === 'asset-manifest.json';
      response.writeHead(200, { 'content-type': TYPES[file.split('.').at(-1)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      response.end(isListed ? renamed(body.toString()) : body);
    } catch {
      response.writeHead(503);
      response.end();
    }
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  return {
    network,
    url: `http://127.0.0.1:${server.address().port}${BASE}`,
    close: () => new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    }),
  };
}
