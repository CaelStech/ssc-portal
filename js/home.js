import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://pcehirsindrnvjgerdjr.supabase.co';
const supabaseKey = 'sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z';
const supabase = createClient(supabaseUrl, supabaseKey);

const calendarList = document.getElementById('home-calendar-list');
const projectsGrid = document.getElementById('home-projects-grid');

function formatStatusLabel(status) {
  return (status || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getTagClass(status) {
  if (status === 'ongoing') return 'tag tag--ongoing';
  if (status === 'done') return 'tag tag--done';
  return 'tag';
}

function formatShortDate(value) {
  if (!value) return '';
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-PH', { month: 'short', day: '2-digit', year: 'numeric' });
}

async function loadCalendar() {
  if (!calendarList) return;
  const { data, error } = await supabase
    .from('announcements')
    .select('id, title, category, date, formatted_date')
    .eq('status', 'published')
    .order('date', { ascending: false })
    .limit(3);

  if (error || !data || data.length === 0) {
    calendarList.replaceChildren();
    const empty = document.createElement('li');
    empty.className = 'field-hint';
    empty.textContent = 'No upcoming events yet.';
    calendarList.appendChild(empty);
    return;
  }

  calendarList.replaceChildren();
  data.forEach((item) => {
    const d = item.date ? new Date(`${item.date}T00:00:00`) : null;
    const day = d && !Number.isNaN(d.getTime()) ? String(d.getDate()).padStart(2, '0') : '--';
    const month = d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-US', { month: 'short' }) : '';

    const li = document.createElement('li');
    li.className = 'event';

    const dateBox = document.createElement('div');
    dateBox.className = 'event-date';
    const strong = document.createElement('strong');
    strong.textContent = day;
    const span = document.createElement('span');
    span.textContent = month;
    dateBox.append(strong, span);

    const text = document.createElement('div');
    const h3 = document.createElement('h3');
    h3.textContent = item.title;
    const p = document.createElement('p');
    p.textContent = item.category || item.formatted_date || 'SSC Announcement';
    text.append(h3, p);

    const arrow = document.createElement('a');
    arrow.className = 'event-arrow';
    arrow.href = `navigation/view-announcement.html?id=${encodeURIComponent(item.id)}`;
    arrow.textContent = '->';
    arrow.setAttribute('aria-label', `View ${item.title}`);

    li.append(dateBox, text, arrow);
    calendarList.appendChild(li);
  });
}

async function loadHomeProjects() {
  if (!projectsGrid) return;
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(2);

  if (error || !data || data.length === 0) {
    projectsGrid.replaceChildren();
    const empty = document.createElement('p');
    empty.className = 'field-hint';
    empty.textContent = 'No projects listed yet.';
    projectsGrid.appendChild(empty);
    return;
  }

  projectsGrid.replaceChildren();
  data.forEach((project) => {
    const card = document.createElement('article');
    card.className = 'card project-card';

    const label = document.createElement('div');
    label.className = 'card-label';
    const tag = document.createElement('span');
    tag.className = getTagClass(project.status);
    tag.textContent = formatStatusLabel(project.status);
    const kind = document.createElement('span');
    kind.textContent = 'SSC initiative';
    label.append(tag, kind);

    const h3 = document.createElement('h3');
    h3.textContent = project.title;

    const desc = document.createElement('p');
    desc.textContent = project.description;
    desc.style.display = '-webkit-box';
    desc.style.webkitLineClamp = '3';
    desc.style.webkitBoxOrient = 'vertical';
    desc.style.overflow = 'hidden';

    const time = document.createElement('time');
    if (project.start_date) time.dateTime = project.start_date;
    time.textContent = project.start_date && project.end_date
      ? `${formatShortDate(project.start_date)}–${formatShortDate(project.end_date)}`
      : formatShortDate(project.start_date);

    const pct = Math.min(100, Math.max(0, Number(project.progress) || 0));
    const progressLabel = document.createElement('div');
    progressLabel.className = 'progress-label';
    const span = document.createElement('span');
    span.textContent = 'Project completion';
    const strong = document.createElement('strong');
    strong.textContent = `${pct}%`;
    progressLabel.append(span, strong);

    const progress = document.createElement('div');
    progress.className = 'progress';
    const bar = document.createElement('div');
    bar.className = 'progress-bar';
    bar.style.width = `${pct}%`;
    progress.appendChild(bar);

    const foot = document.createElement('div');
    foot.className = 'project-foot';
    const committee = document.createElement('span');
    committee.textContent = project.committee;
    const link = document.createElement('a');
    link.href = 'navigation/projects-dashboard.html';
    link.textContent = 'View details ->';
    foot.append(committee, link);

    card.append(label, h3, desc, time, progressLabel, progress, foot);
    projectsGrid.appendChild(card);
  });
}

loadCalendar();
loadHomeProjects();
