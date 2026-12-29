// Local preview only. The packaged TV app reads files directly.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png'
};

function serve(live, req, res) {
  const url = req.url.split('?')[0];
  if (live && (url === '/tv' || url === '/profiles.json')) {
    const dashboard = url === '/tv';
    res.setHeader('Content-Type', dashboard ? 'text/html; charset=utf-8' : 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(fs.readFileSync(path.join(__dirname, 'tools/tv', dashboard ? 'live.html' : 'profiles.json')));
  }
  const name = url === '/' ? '/index.html' : url;
  const file = path.join(__dirname, 'app', name);
  const type = types[path.extname(file)];
  if (!/^\/(thumbs\/)?[\w-]+\.\w+$/.test(name) || !type) {
    return res.writeHead(404).end();
  }
  const stat = fs.statSync(file, { throwIfNoEntry: false });
  if (!stat || !stat.isFile()) return res.writeHead(404).end();

  // Chrome requests byte ranges when seeking in an MP4.
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
  const start = range ? Number(range[1]) : 0;
  const end = Math.min(stat.size - 1, range && range[2] ? Number(range[2]) : stat.size - 1);
  if (start > end) return res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size }).end();
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Length', end - start + 1);
  res.setHeader('Accept-Ranges', 'bytes');
  if (range) {
    res.statusCode = 206;
    res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + stat.size);
  }
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
}

function createPreview(live) {
  return http.createServer((req, res) => serve(live, req, res));
}

if (require.main === module) {
  const live = process.argv.includes('--tv');
  const port = live ? 5174 : 5173;
  createPreview(live).listen(port, '127.0.0.1', () => {
    console.log('Preview at http://127.0.0.1:' + port + (live ? '/tv' : '/'));
  });
}
module.exports = { createPreview };
