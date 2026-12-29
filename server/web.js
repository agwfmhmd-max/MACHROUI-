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
  const base = scripts('base', [
    'site-config',
    'engine',
    'study',
    'extras',
    'hypdb',
    'auth',
    'stats',
    'methods',
  ]);
  const reports = scripts('reports', ['wordexport', 'docs-common', 'report', 'pptx-fx', 'pptx']);
  const studio = scripts('studio', [
    'atelier/model',
    'atelier/assistant',
    'atelier/output',
    'atelier/cloud',
    'atelier/ui',
  ]);
  const logo = read('assets.js').match(
    /window\.PAYG_ASSETS\.instLogo = ("data:image\/[a-z]+;base64,[^"]+");/,
  );
  if (!logo) throw Error('ISCAE image');
  const institution = asset('iscae', 'js', 'window.MachrouiInstitution=' + logo[1] + ';');
  const initial = [supabase, chart, base, studio];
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
    .replace(/@import url\('https:\/\/fonts\.googleapis\.com[^;]*?.*?'\);/, '')
    .replace(/<script src="extras.js">[\s\S]*?<script src="methods.js"><\/script>/, () =>
      tags(initial.slice(0, 3)),
    )
    .replace(/<script src="atelier\/model.js">[\s\S]*?<script src="atelier\/ui.js"><\/script>/, () =>
      tags([studio]),
    )
    .replace(
      '<!-- on-demand files -->',
      () => '<script>window.docFiles=' + JSON.stringify({ reports, institution }) + '</script>',
    );
  if (
    !html.includes(reports) ||
    !html.includes(studio) ||
    !html.includes(base) ||
    html.includes('fonts.googleapis.com')
  )
    throw Error('Incomplete browser build');
  fs.writeFileSync(out + 'index.html', html);
}
module.exports = build;
