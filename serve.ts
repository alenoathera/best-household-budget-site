// Static HTTP server for The Household Ledger (Node 22 stdlib)
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDirectory = resolve(fileURLToPath(new URL('./app', import.meta.url)));
const cliArgs = process.argv.slice(2);
const portFlagIndex = cliArgs.indexOf('--port');
const parsedPort = portFlagIndex !== -1 ? Number(cliArgs[portFlagIndex + 1]) : 8080;
const serverPort = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort < 65536 ? parsedPort : 8080;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const server = createServer((req, res) => {
  const requestUrl = new URL(req.url ?? '/', 'http://localhost');
  let requestedPath;

  try {
    requestedPath = decodeURIComponent(requestUrl.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain' }).end('Bad Request');
    return;
  }

  if (requestedPath.endsWith('/')) {
    requestedPath += 'index.html';
  }

  const targetFilePath = resolve(join(appDirectory, normalize(requestedPath)));

  // Prevent directory traversal attacks
  if (targetFilePath !== appDirectory && !targetFilePath.startsWith(appDirectory + sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' }).end('Forbidden');
    return;
  }

  let fileStats;
  try {
    fileStats = statSync(targetFilePath);
    if (!fileStats.isFile()) {
      throw new Error('Not a regular file');
    }
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not Found');
    return;
  }

  const ext = extname(targetFilePath).toLowerCase();
  const contentType = CONTENT_TYPES[ext] || 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': fileStats.size,
    'Cache-Control': 'no-store',
  });

  createReadStream(targetFilePath).pipe(res);
});

server.listen(serverPort, '127.0.0.1', () => {
  console.log(`The Household Ledger running at http://127.0.0.1:${serverPort}`);
});
