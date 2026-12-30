import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://pcehirsindrnvjgerdjr.supabase.co';
const supabaseKey = 'sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z';
const supabase = createClient(supabaseUrl, supabaseKey);

const statNumbers = document.querySelectorAll('.stat-number');
const projectGrid = document.getElementById('project-grid');
const resultsCount = document.getElementById('results-count');
const searchInput = document.getElementById('project-search');
const statusSelect = document.getElementById('status');
const sortButton = document.querySelector('.sort-btn');

let allProjects = [];
let newestFirst = true;

function isSafeHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function formatProjectDate(value) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit'
  });
}

function formatStatusLabel(status) {
  return status.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getTagClass(status) {
  const map = {
    proposal: 'tag',
    'subject-to-approve': 'tag',
    ongoing: 'tag tag--ongoing',
    done: 'tag tag--done'
  };
  return map[status] || 'tag';
}

function renderStats(projects) {
  const counts = {
    proposal: 0,
    'subject-to-approve': 0,
    ongoing: 0,
    done: 0
  };
  projects.forEach((p) => { if (counts.hasOwnProperty(p.status)) counts[p.status]++; });

  const labels = ['proposal', 'subject-to-approve', 'ongoing', 'done'];
  statNumbers.forEach((el, i) => {
    el.textContent = counts[labels[i]] || 0;
  });
}

function createProjectCard(project) {
  const card = document.createElement('article');
  card.className = 'card';
  card.dataset.status = project.status;

  const cardTop = document.createElement('div');
  cardTop.className = 'card-top';

  const tag = document.createElement('span');
  tag.className = getTagClass(project.status);
  tag.textContent = formatStatusLabel(project.status);

  const kind = document.createElement('span');
  kind.className = 'card-kind';
  kind.textContent = 'SSC Initiative';

  cardTop.append(tag, kind);

  const title = document.createElement('h2');
  title.className = 'card-title';
  title.textContent = project.title;

  const desc = document.createElement('p');
  desc.textContent = project.description;
  desc.style.display = '-webkit-box';
  desc.style.webkitLineClamp = '3';
  desc.style.webkitBoxOrient = 'vertical';
  desc.style.overflow = 'hidden';

  const dates = document.createElement('p');
  dates.className = 'card-dates';
  dates.textContent = project.start_date && project.end_date
    ? `${formatProjectDate(project.start_date)}–${formatProjectDate(project.end_date)}`
    : project.start_date
      ? formatProjectDate(project.start_date)
      : '';

  const progressRow = document.createElement('div');
  progressRow.className = 'progress-row';
  const progressLabel = document.createElement('span');
  progressLabel.textContent = 'Project completion';
  const progressValue = document.createElement('strong');
  progressValue.textContent = `${project.progress}%`;
  progressRow.append(progressLabel, progressValue);

  const progress = document.createElement('div');
  progress.className = 'progress';
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-valuenow', project.progress);
  progress.setAttribute('aria-valuemin', '0');
  progress.setAttribute('aria-valuemax', '100');

  const progressBar = document.createElement('div');
  progressBar.className = 'progress-bar';
  progressBar.style.width = `${project.progress}%`;
  progress.appendChild(progressBar);

  const cardFoot = document.createElement('footer');
  cardFoot.className = 'card-foot';

  const committee = document.createElement('span');
  committee.textContent = project.committee;

  const link = document.createElement('a');
  link.href = '#project-detail';
  link.textContent = 'View details';
  link.addEventListener('click', (event) => {
    event.preventDefault();
    showProjectDetail(project, true);
  });

  cardFoot.append(committee, link);

  card.append(cardTop, title, desc, dates, progressRow, progress, cardFoot);
  return card;
}

function renderProjects(projects) {
  projectGrid.replaceChildren();

  if (projects.length === 0) {
    projectGrid.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: var(--muted);">No projects match your filters.</p>';
    return;
  }

  projects.forEach((project) => {
    projectGrid.appendChild(createProjectCard(project));
  });
}

function getFilteredProjects() {
  const search = searchInput.value.trim().toLowerCase();
  const status = statusSelect.value;

  return allProjects.filter((p) => {
    const matchesSearch = search === '' ||
      p.title.toLowerCase().includes(search) ||
      p.committee.toLowerCase().includes(search) ||
      p.description.toLowerCase().includes(search);
    const matchesStatus = status === 'all' || p.status === status;
    return matchesSearch && matchesStatus;
  }).sort((a, b) => {
    const aDate = new Date(a.updated_at || a.created_at).getTime();
    const bDate = new Date(b.updated_at || b.created_at).getTime();
    return newestFirst ? bDate - aDate : aDate - bDate;
  });
}

async function showProjectDetail(project, shouldScroll = false) {
  const section = document.getElementById('project-detail');
  if (!section || !project) return;

  const eyebrow = section.querySelector('.record-top .eyebrow');
  if (eyebrow) eyebrow.textContent = `Project record · ${project.id.slice(0, 8).toUpperCase()}`;

  const tag = section.querySelector('.record-top .tag');
  if (tag) {
    tag.className = getTagClass(project.status);
    tag.textContent = formatStatusLabel(project.status);
  }

  const recordText = section.querySelector('.record-text');
  if (recordText) {
    const titleEl = document.createElement('h3');
    titleEl.className = 'record-title';
    titleEl.textContent = project.title;

    const paragraphs = (project.description || '')
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const p = document.createElement('p');
        p.textContent = line;
        return p;
      });

    recordText.replaceChildren(titleEl, ...paragraphs);
  }

  const metaItems = section.querySelectorAll('.record-meta dd');
  if (metaItems[0]) metaItems[0].textContent = project.committee || '—';
  if (metaItems[1]) metaItems[1].textContent = project.project_lead || '—';
  if (metaItems[2]) {
    metaItems[2].textContent = project.start_date && project.end_date
      ? `${formatProjectDate(project.start_date)}–${formatProjectDate(project.end_date)}`
      : formatProjectDate(project.start_date) || '—';
  }
  if (metaItems[3]) metaItems[3].textContent = project.next_milestone || '—';

  const pct = Math.min(100, Math.max(0, Number(project.progress) || 0));
  const progressStrong = section.querySelector('.record-progress .progress-row strong');
  if (progressStrong) progressStrong.textContent = `${pct}%`;

  const progressEl = section.querySelector('.record-progress .progress');
  if (progressEl) progressEl.setAttribute('aria-valuenow', pct);

  const progressBar = section.querySelector('.record-progress .progress-bar');
  if (progressBar) progressBar.style.width = `${pct}%`;

  const progressNote = section.querySelector('.record-progress .progress-note');
  if (progressNote) {
    progressNote.textContent = project.progress_note || '';
    progressNote.hidden = !project.progress_note;
  }

  const timeline = section.querySelector('.timeline');
  if (timeline) {
    const { data: updates, error } = await supabase
      .from('project_updates')
      .select('*')
      .eq('project_id', project.id)
      .order('update_date', { ascending: false });

    if (!error) {
      timeline.replaceChildren();
      if (!updates || updates.length === 0) {
        const li = document.createElement('li');
        li.className = 'update';
        const p = document.createElement('p');
        p.textContent = 'No progress updates posted yet.';
        li.appendChild(p);
        timeline.appendChild(li);
      } else {
        updates.forEach((u) => {
          const li = document.createElement('li');
          li.className = 'update';
          const time = document.createElement('time');
          time.dateTime = u.update_date;
          time.textContent = formatProjectDate(u.update_date);
          const h4 = document.createElement('h4');
          h4.textContent = u.title;
          const p = document.createElement('p');
          p.textContent = u.description;
          li.append(time, h4, p);
          timeline.appendChild(li);
        });
      }
    }
  }

  const docsContainer = section.querySelector('.docs');
  if (docsContainer) {
    const { data: docs, error: docsError } = await supabase
      .from('project_docs')
      .select('*')
      .eq('project_id', project.id)
      .order('created_at', { ascending: true });

    if (!docsError) {
      const heading = docsContainer.querySelector('.subhead');
      const items = [];
      if (heading) items.push(heading);

      const photos = (docs || []).filter((d) => d.kind === 'photo');
      const brief = (docs || []).find((d) => d.kind === 'brief');

      if (photos.length === 0) {
        const p = document.createElement('p');
        p.className = 'field-hint';
        p.textContent = 'No documentation photos uploaded yet.';
        items.push(p);
      } else {
        photos.forEach((doc) => {
          const fig = document.createElement('figure');
          fig.className = 'doc-photo';
          const box = document.createElement('div');
          box.className = 'portrait portrait--photo';
          if (doc.file_url && isSafeHttpsUrl(doc.file_url)) {
            const img = document.createElement('img');
            img.src = doc.file_url;
            img.alt = doc.caption || doc.label || 'Project photo';
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'cover';
            box.appendChild(img);
          } else {
            const l = document.createElement('p');
            l.className = 'portrait-label';
            l.textContent = doc.label || 'Project photo';
            const n = document.createElement('p');
            n.className = 'portrait-note';
            n.textContent = 'Official photo to be uploaded';
            box.append(l, n);
          }
          const cap = document.createElement('figcaption');
          cap.textContent = doc.caption || doc.label || '';
          fig.append(box, cap);
          items.push(fig);
        });
      }

      if (brief && brief.file_url && isSafeHttpsUrl(brief.file_url)) {
        const a = document.createElement('a');
        a.className = 'doc-link';
        a.href = brief.file_url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        const span = document.createElement('span');
        span.textContent = brief.label || 'Project brief · PDF';
        const arrow = document.createElement('span');
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '↓';
        a.append(span, arrow);
        items.push(a);
      }

      docsContainer.replaceChildren(...items);
    }
  }

  if (shouldScroll) {
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function loadProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    console.error('Failed to load projects:', error);
    projectGrid.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: var(--red);">Projects could not be loaded.</p>';
    return;
  }

  allProjects = data || [];
  renderStats(allProjects);
  resultsCount.textContent = `${allProjects.length} project${allProjects.length === 1 ? '' : 's'}`;

  const filtered = getFilteredProjects();
  renderProjects(filtered);
  if (filtered.length > 0) {
    showProjectDetail(filtered[0], false);
  }
}

searchInput.addEventListener('input', () => {
  const filtered = getFilteredProjects();
  resultsCount.textContent = `${filtered.length} project${filtered.length === 1 ? '' : 's'}`;
  renderProjects(filtered);
});

statusSelect.addEventListener('change', () => {
  const filtered = getFilteredProjects();
  resultsCount.textContent = `${filtered.length} project${filtered.length === 1 ? '' : 's'}`;
  renderProjects(filtered);
});

sortButton.addEventListener('click', () => {
  newestFirst = !newestFirst;
  sortButton.textContent = newestFirst ? 'Most recently updated ↓' : 'Oldest first ↑';
  const filtered = getFilteredProjects();
  renderProjects(filtered);
});

loadProjects();