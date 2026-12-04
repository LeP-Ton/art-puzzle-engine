import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildPages } from '../scripts/build-pages.mjs';
import { createProgressStore } from '../packages/engine/progress.js';

test('画廊和四个独立入口在 Pages 仓库子路径下使用有效的地址', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'art-puzzle-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await buildPages(root);
  const base = new URL('https://example.test/art-puzzle-engine/');
  const routes = ['', 'qingming-vol-1/', 'qingming-vol-2/', 'qingming-vol-3/', 'gusu-prosperity/'];
  const pages = await Promise.all(routes.map(route => readFile(path.join(root, route, 'index.html'), 'utf8')));
  for (const [index, route] of routes.entries()) {
    if (route) assert.ok(pages[0].includes(`href="./${route}"`), `画廊缺少 ${route}`);
    const urls = pages[index].matchAll(/\b(?:href|src)="([^"]+)"/g);
    for (const [, reference] of urls) {
      if (reference.startsWith('#')) continue;
      const url = new URL(reference, new URL(route, base));
      if (url.origin !== base.origin) continue;
      assert.ok(url.pathname.startsWith(base.pathname), `路径跳出了仓库：${reference}`);
      const relative = url.pathname.slice(base.pathname.length);
      const target = relative.endsWith('/') || !relative ? `${relative}index.html` : relative;
      const file = await stat(path.join(root, target));
      assert.ok(file.isFile() && file.size > 0, `部署文件为空或路径无效：${target}`);
    }
  }
  assert.match(pages[1], /id="painting"/);
  for (const [index, gameplay] of ['线索推理', '画片拼合', '路线探索'].entries()) {
    assert.ok(pages[index + 2].includes(gameplay));
    assert.match(pages[index + 2], /筹备中/);
  }
  assert.match(await readFile(path.join(root, 'qingming-vol-1', 'app.js'), 'utf8'), /\.\.\/engine\/scroll-view\.js/);
  await access(path.join(root, 'engine', 'scroll-view.js'));
});

test('卷一读取旧存档并独立保存，新画卷使用自己的进度', () => {
  const legacy = { chapter: 1, found: { '0:hat': true } };
  const values = new Map([['ruhua-v1', JSON.stringify(legacy)]]);
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  const first = createProgressStore('qingming-vol-1', { legacyKey: 'ruhua-v1', storage });
  const second = createProgressStore('qingming-vol-2', { storage });
  assert.deepEqual(first.read(), legacy);
  assert.equal(second.read(), null);

  const progress = { chapter: 2, found: legacy.found };
  first.write(progress);
  second.write({ solved: ['bridge'] });
  assert.deepEqual(first.read(), progress);
  assert.deepEqual(second.read(), { solved: ['bridge'] });
  assert.deepEqual(JSON.parse(values.get('ruhua-v1')), legacy);
});
