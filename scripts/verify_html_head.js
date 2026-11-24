const http = require('http');

async function checkHead(locale) {
  return new Promise((resolve) => {
    http.get(`http://localhost:3000/${locale}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const titleMatch = data.match(/<title>([^<]+)<\/title>/i);
        const iconMatches = data.match(/<link[^>]*rel=["'](?:icon|shortcut icon|apple-touch-icon)["'][^>]*>/gi) || [];
        const canonicalMatch = data.match(/<link[^>]*rel=["']canonical["'][^>]*>/gi) || [];
        const hreflangMatches = data.match(/<link[^>]*hreflang=["'][^"']+["'][^>]*>/gi) || [];
        resolve({
          locale,
          status: res.statusCode,
          title: titleMatch ? titleMatch[1] : null,
          icons: iconMatches,
          canonical: canonicalMatch,
          hreflangs: hreflangMatches
        });
      });
    }).on('error', (err) => resolve({ locale, error: err.message }));
  });
}

async function run() {
  for (const loc of ['fa', 'en', 'ar']) {
    const res = await checkHead(loc);
    console.log(`=== Locale /${loc} ===`);
    console.log('Status:', res.status);
    console.log('Title:', res.title);
    console.log('Icons:', res.icons);
    console.log('Canonical:', res.canonical);
    console.log('Hreflangs:', res.hreflangs);
  }
}

run();
