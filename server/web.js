'use strict';
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { transformSync } = require('esbuild');
const read = (path) => fs.readFileSync(path, 'utf8');
const out = 'dist/';
const dir = 'compiled/';
function asset(name, ext, content) {
  const version = createHash('sha256').update(content).digest('hex').slice(0, 16);
  const path = dir + name + '.' + version + '.' + ext;
  fs.writeFileSync(out + path, content);
  return path;
}
function fonts(name) {
  const base = 'node_modules/@fontsource-variable/' + name + '/';
  fs.copyFileSync(base + 'LICENSE', out + dir + name + '-license.txt');
  return read(base + 'index.css')
    .replaceAll(' Variable', '')
    .replace(
      /url\(\.\/files\/([\w.-]+)\)/g,
      (_, file) =>
        'url(' +
        asset(file.slice(0, -6), 'woff2', fs.readFileSync(base + 'files/' + file)).slice(dir.length) +
        ')',
    );
}
function scripts(name, files) {
  const source = files.map((file) => read(file + '.js')).join('\n;\n');
  return asset(name, 'js', transformSync(source, { minify: true, target: 'es2021', charset: 'utf8' }).code);
}
async function build() {
  fs.mkdirSync(out + dir, { recursive: true });
  let html = read('index.html');
  const library = (name, path) => asset(name, 'js', fs.readFileSync('node_modules/' + path));
  const chart = library('charts', 'chart.js/dist/chart.umd.min.js');
  const supabase = library('supabase-js', '@supabase/supabase-js/dist/umd/supabase.js');
  const fa = 'node_modules/@fortawesome/fontawesome-free/';
  fs.copyFileSync(fa + 'LICENSE.txt', out + dir + 'icons-license.txt');
  const icons = read(fa + 'css/all.min.css').replace(
    /\.\.\/webfonts\/([a-z0-9-]+)\.(woff2|ttf)/g,
    (_, name, ext) =>
      asset(name, ext, fs.readFileSync(fa + 'webfonts/' + name + '.' + ext)).slice(dir.length),
  );
  const config = require('../tailwind.config');
  const css = await require('postcss')([require('tailwindcss')(config)]).process(
    '@tailwind base;@tailwind components;@tailwind utilities;',
    { from: undefined },
  );
  const styles = asset(
    'site',
    'css',
    transformSync(css.css + icons + fonts('inter') + fonts('cairo'), { loader: 'css', minify: true }).code,
  );
  // Load the modelling and reporting code in parallel with sign-in, not on the login screen.
  const base = scripts('base', ['site-config', 'atelier/install', 'auth']);
  const reports = scripts('reports', ['wordexport', 'docs-common', 'report', 'pptx-fx', 'pptx']);
  const studio = scripts('studio', [
    'engine',
    'study',
    'extras',
    'hypdb',
    'stats',
    'methods',
    'atelier/plots',
    'atelier/stories',
    'atelier/scene',
    'atelier/model',
    'atelier/assistant',
    'atelier/output',
    'atelier/cloud',
    'atelier/credit-review',
    'atelier/payment',
    'atelier/lab',
    'atelier/jury-voice',
    'atelier/defense',
    'atelier/ui',
  ]);
  const bundle = (name, entry) =>
    asset(
      name,
      'js',
      require('esbuild').buildSync({
        entryPoints: [entry],
        bundle: true,
        loader: { '.css': 'text' },
        write: false,
        minify: true,
        target: 'es2021',
        charset: 'utf8',
      }).outputFiles[0].contents,
    );
  const campus = bundle('campus', 'atelier/campus.js');
  const editor = bundle('editor', 'atelier/editor.js');
  const portal = bundle('field-portal', 'atelier/portal.js');
  const minCss = (name, content) =>
    asset(name, 'css', transformSync(content, { loader: 'css', minify: true, charset: 'utf8' }).code);
  const publicHtml = read('atelier/enquete.html')
    .replace('<script defer src="/atelier/survey-art.js"></script>', '')
    .replace('/atelier/enquete.js', '/' + scripts('survey', ['atelier/survey-art', 'atelier/enquete']))
    .replace(
      '/atelier/enquete.css',
      '/' + minCss('survey', read('atelier/enquete.css') + read('atelier/graphs.css')),
    )
    .replace('<link rel="stylesheet" href="/atelier/graphs.css">', '')
    .replace(
      '</head>',
      '<meta name="mr-portal" content="/' +
        portal +
        '"><meta name="mr-sdk" content="/' +
        supabase +
        '"></head>',
    );
  fs.writeFileSync(out + 'atelier/enquete.html', publicHtml);
  const logo = read('assets.js').match(
    /window\.PAYG_ASSETS\.instLogo = ("data:image\/[a-z]+;base64,[^"]+");/,
  );
  if (!logo) throw Error('ISCAE image');
  const institution = asset('iscae', 'js', 'window.MachrouiInstitution=' + logo[1] + ';');
  const initial = [base];
  const head =
    '<link rel="stylesheet" href="' +
    styles +
    '">\n' +
    initial.map((url) => '<link rel="preload" as="script" href="' + url + '">').join('\n');
  // Keep the original classic script order and the standalone HTML development path.
  const from = html.indexOf('<!-- Tailwind CSS CDN -->');
  const to = html.indexOf('<style>', from);
  if (from < 0 || to < 0) throw Error('Missing styles');
  html = html.slice(0, from) + head + '\n    ' + html.slice(to);
  const tags = (urls) => urls.map((url) => '<script src="' + url + '"></script>').join('\n');
  html = html
    .replace('<script src="atelier/plots.js"></script>', '')
    .replace('<script src="atelier/stories.js"></script>', '')
    .replace('<script src="atelier/scene.js"></script>', '')
    .replace('<script src="atelier/install.js"></script>', '')
    .replace(
      'href="atelier/style.css"',
      'href="' +
        minCss(
          'atelier',
          read('atelier/style.css').replaceAll('url(weave.svg)', 'url(/atelier/weave.svg)') +
            read('atelier/graphs.css'),
        ) +
        '"',
    )
    .replace(/@import url\('https:\/\/fonts\.googleapis\.com[^;]*?.*?'\);/, '')
    .replace(
      /<script src="extras.js">[\s\S]*?<script src="methods.js"><\/script>/,
      () => '<script>window.mrAuth=' + JSON.stringify(supabase) + '</script>' + tags(initial),
    )
    .replace(
      /<script src="atelier\/model.js">[\s\S]*?<script src="atelier\/ui.js"><\/script>/,
      () =>
        '<script>window.mrStudio=' +
        JSON.stringify(studio) +
        ';window.mrEditor=' +
        JSON.stringify(editor) +
        ';window.mrCampus=' + JSON.stringify(campus) +
        ';</script>',
    )
    .replace(
      '<!-- on-demand files -->',
      () =>
        '<script>window.mrChart=' +
        JSON.stringify(chart) +
        ';window.docFiles=' +
        JSON.stringify({ reports, institution }) +
        '</script>',
    );
  if (
    !html.includes(reports) ||
    !html.includes(studio) ||
    !html.includes(base) ||
    html.includes('fonts.googleapis.com')
  )
    throw Error('Incomplete browser build');
  fs.mkdirSync(out + 'icons', { recursive: true });
  const iconsPng = Object.entries(require('./brand-png.json')).map(([size, bytes]) => {
    const path = 'icons/machroui-' + size + '.png';
    fs.writeFileSync(out + path, Buffer.from(bytes, 'base64'));
    return path;
  });
  const M = (global.ResearchModel = require('../atelier/model'));
  require('../atelier/stories');
  const demo = require('../atelier/templates')(M.create('solar', 'fr')).spec;
  fs.writeFileSync(out + 'atelier/demo.json', JSON.stringify(demo));
  fs.copyFileSync('manifest.webmanifest', out + 'manifest.webmanifest');
  fs.writeFileSync(out + 'index.html', html);
  const cssFile = html.match(/href="(compiled\/atelier[^"]+.css)"/)[1];
  const paths = [
    'index.html',
    'manifest.webmanifest',
    'atelier/weave.svg',
    'atelier/machroui.svg',
    'logo.svg',
    ...iconsPng,
    styles,
    cssFile,
    ...initial,
    supabase,
    studio,
    chart,
    ...fs
      .readdirSync(out + dir)
      .filter((x) => /^(?:inter-latin-|cairo-arabic-|cairo-latin-|fa-solid-).*woff2$/.test(x))
      .map((x) => dir + x),
  ];
  const hash = createHash('sha256');
  for (const f of paths) hash.update(f).update(fs.readFileSync(out + f));
  const worker = read('server/shell-worker.js');
  const cache = 'machroui-shell-' + hash.update(worker).digest('hex').slice(0, 16);
  fs.writeFileSync(
    out + 'sw.js',
    'const CACHE=' +
      JSON.stringify(cache) +
      ',FILES=' +
      JSON.stringify(paths.map((f) => (f === 'index.html' ? '/' : '/' + f))) +
      ';\n' +
      worker,
  );
}
module.exports = build;
