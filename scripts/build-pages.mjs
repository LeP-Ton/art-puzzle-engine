import { access, copyFile, cp, mkdir, mkdtemp, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../', import.meta.url));
const apps = path.join(repository, 'apps');
const gallery = path.join(apps, 'gallery');
const reservedRoutes = new Set(['engine', 'preview']);
const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = value => value.replace(/[&<>"']/g, char => htmlEntities[char]);

async function readProjects() {
  const directories = await readdir(apps, { withFileTypes: true });
  const projects = [];
  for (const entry of directories) {
    if (!entry.isDirectory() || entry.name === 'gallery') continue;
    const id = entry.name;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || reservedRoutes.has(id)) {
      throw new Error(`画卷目录名称无效：${id}`);
    }
    const directory = path.join(apps, id);
    const project = JSON.parse(await readFile(path.join(directory, 'project.json'), 'utf8'));
    for (const field of ['title', 'gameplay', 'description']) {
      if (typeof project[field] !== 'string' || !project[field].trim()) {
        throw new Error(`${id} 缺少有效的 ${field}`);
      }
    }
    if (!['playable', 'planned'].includes(project.status) || !Number.isInteger(project.order)) {
      throw new Error(`${id} 的 status 或 order 无效`);
    }
    if (project.edition !== undefined && typeof project.edition !== 'string') {
      throw new Error(`${id} 的 edition 必须是文本`);
    }
    const publicDirectory = path.join(directory, 'public');
    if (project.status === 'playable') await access(path.join(publicDirectory, 'index.html'));
    if (project.cover) {
      if (project.status !== 'playable' || !/^assets\/(?:[\w-]+\/)*[\w.-]+\.(jpg|jpeg|png|webp|avif)$/i.test(project.cover)) {
        throw new Error(`${id} 的封面必须是可游玩项目的本地图片`);
      }
      await access(path.join(publicDirectory, project.cover));
    }
    const name = [project.title, project.edition].filter(Boolean).join(' · ');
    projects.push({ ...project, id, name, publicDirectory });
  }
  return projects.sort((left, right) => left.order - right.order || left.id.localeCompare(right.id));
}

function projectMeta({ status, gameplay }) {
  return `<p class="project-meta"><span class="${status}">${status === 'playable' ? '可游玩' : '筹备中'}</span><span>${escapeHtml(gameplay)}</span></p>`;
}

function featuredProject(project) {
  return `<section class="featured" aria-labelledby="featured-title">
      <figure class="featured-art">
        <img src="./${project.id}/${project.cover}" alt="${escapeHtml(project.title)}局部">
        <figcaption>《${escapeHtml(project.title)}》局部</figcaption>
      </figure>
      <div class="featured-copy">
        ${projectMeta(project)}
        <h2 id="featured-title">${escapeHtml(project.title)}</h2>
        ${project.edition ? `<p class="edition">${escapeHtml(project.edition)}</p>` : ''}
        <p class="description">${escapeHtml(project.description)}</p>
        <a class="action" href="./${project.id}/">展开画卷 <span aria-hidden="true">↗</span></a>
      </div>
    </section>`;
}

function projectCard(project) {
  const action = project.status === 'playable' ? '展开画卷' : '查看玩法';
  return `<a class="project-card" href="./${project.id}/">
          ${projectMeta(project)}
          <h3>${escapeHtml(project.name)}</h3>
          <p class="description">${escapeHtml(project.description)}</p>
          <span class="card-link">${action} <span aria-hidden="true">↗</span></span>
        </a>`;
}

export async function buildPages(output, { previewSource } = {}) {
  await mkdir(output, { recursive: true });
  if ((await readdir(output)).length) throw new Error(`请选择空的发布目录：${output}`);

  const projects = await readProjects();
  const homepage = await readFile(path.join(gallery, 'index.html'), 'utf8');
  const placeholder = await readFile(path.join(gallery, 'placeholder.html'), 'utf8');
  const featured = projects.find(project => project.cover);
  const cards = projects.filter(project => project !== featured).map(projectCard).join('\n        ');

  await writeFile(path.join(output, 'index.html'), homepage
    .replace('<!-- featured -->', () => featured ? featuredProject(featured) : '')
    .replace('<!-- projects -->', () => cards));
  await copyFile(path.join(gallery, 'styles.css'), path.join(output, 'styles.css'));
  await cp(path.join(repository, 'packages', 'engine'), path.join(output, 'engine'), { recursive: true });

  for (const project of projects) {
    const destination = path.join(output, project.id);
    if (project.status === 'playable') {
      await cp(project.publicDirectory, destination, { recursive: true });
    } else {
      await mkdir(destination);
      const page = placeholder.replace(/\{\{(name|description|gameplay)\}\}/g, (_, field) => escapeHtml(project[field]));
      await writeFile(path.join(destination, 'index.html'), page);
    }
  }

  if (previewSource) {
    await access(path.join(previewSource, 'index.html'));
    await access(path.join(previewSource, 'assets', 'qingming-original.jpg'));
    await cp(previewSource, path.join(output, 'preview'), { recursive: true });
  }
}

const invokedFile = process.argv[1] ? await realpath(process.argv[1]).catch(() => null) : null;
if (invokedFile === fileURLToPath(import.meta.url)) {
  const [, , target, previewSource] = process.argv;
  const output = target ? path.resolve(target) : await mkdtemp(path.join(tmpdir(), 'art-puzzle-pages-'));
  await buildPages(output, { previewSource });
  console.log(`已打包至 ${output}`);
}
