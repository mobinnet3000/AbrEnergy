const http = require('http');

async function checkUrl(path) {
  return new Promise((resolve) => {
    http.get(`http://localhost:3000${path}`, (res) => {
      let data = [];
      res.on('data', chunk => data.push(chunk));
      res.on('end', () => {
        const buf = Buffer.concat(data);
        resolve({
          path,
          status: res.statusCode,
          contentType: res.headers['content-type'],
          length: buf.length,
          bodySnippet: buf.toString('utf8').slice(0, 100)
        });
      });
    }).on('error', (err) => resolve({ path, error: err.message }));
  });
}

async function run() {
  const paths = [
    '/favicon.ico',
    '/icon.png',
    '/apple-icon.png',
    '/llms.txt',
    '/fa',
    '/en',
    '/ar'
  ];
  for (const p of paths) {
    const res = await checkUrl(p);
    console.log(`${res.path} -> ${res.status} [${res.contentType}] size: ${res.length} bytes`);
  }
}

run();
