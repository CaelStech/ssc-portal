import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://pcehirsindrnvjgerdjr.supabase.co';
const supabaseKey = 'sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z';
const supabase = createClient(supabaseUrl, supabaseKey);

const rows = document.querySelector('#project-rows');
const statusMessage = document.querySelector('#project-status');
const paginationInfo = document.querySelector('#project-pagination-info');
const searchInput = document.querySelector('#project-search');
const categorySelect = document.querySelector('#project-category');
const statusTabs = [...document.querySelectorAll('.tab[data-status]')];
const previousButton = document.querySelector('#project-previous');
const nextButton = document.querySelector('#project-next');
const pageSize = 4;

let projects = [];
let currentStatus = 'all';
let currentPage = 0;

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle('admin-status--error', isError);
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit'
  }).format(date);
}

function createTextElement(tagName, className, value) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = value || '';
  return element;
}

function getVisibleProjects() {
  const search = searchInput.value.trim().toLocaleLowerCase();
  const category = categorySelect.value;

  return projects.filter((project) => {
    const matchesStatus = currentStatus === 'all' || project.status === currentStatus;
    const matchesCategory = category === 'all' || project.committee === category;
    const searchableText = `${project.title || ''} ${project.committee || ''} ${project.description || ''}`
      .toLocaleLowerCase();

    return matchesStatus && matchesCategory && searchableText.includes(search);
  });
}

function createActionButton(label, action, project, isDelete = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `admin-action${isDelete ? ' admin-action--delete' : ''}`;
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = project.id;
  button.setAttribute('aria-label', `${label} project: ${project.title}`);
  return button;
}

function createProjectRow(project) {
  const row = document.createElement('tr');
  const detailsCell = document.createElement('td');
  const committeeCell = document.createElement('td');
  const statusCell = document.createElement('td');
  const progressCell = document.createElement('td');
  const updatedCell = document.createElement('td');
  const actionsCell = document.createElement('td');

  detailsCell.append(
    createTextElement('span', 'row-title', project.title),
    createTextElement('p', 'row-meta', `Updated ${formatDate(project.updated_at || project.created_at)}`)
  );
  committeeCell.appendChild(createTextElement('p', 'row-meta', project.committee));
  statusCell.appendChild(createTextElement(
    'span',
    `status status--${project.status}`,
    project.status.replace('-', ' ')
  ));
  progressCell.appendChild(createTextElement('p', 'row-meta', `${project.progress}%`));
  updatedCell.appendChild(createTextElement('time', 'row-meta', formatDate(project.updated_at || project.created_at)));

  const actionGroup = document.createElement('div');
  actionGroup.className = 'admin-actions';
  actionGroup.appendChild(createActionButton('Edit', 'edit', project));
  actionGroup.appendChild(createActionButton('Delete', 'delete', project, true));
  actionsCell.appendChild(actionGroup);

  row.append(detailsCell, committeeCell, statusCell, progressCell, updatedCell, actionsCell);
  return row;
}

function render() {
  const visibleProjects = getVisibleProjects();
  const pageCount = Math.ceil(visibleProjects.length / pageSize);
  currentPage = Math.min(currentPage, Math.max(pageCount - 1, 0));
  const start = currentPage * pageSize;
  const pageProjects = visibleProjects.slice(start, start + pageSize);

  rows.replaceChildren();
  if (pageProjects.length === 0) {
    const row = document.createElement('tr');
    const cell = createTextElement('td', 'muted', 'No projects found.');
    cell.colSpan = 6;
    row.appendChild(cell);
    rows.appendChild(row);
  } else {
    pageProjects.forEach((project) => rows.appendChild(createProjectRow(project)));
  }

  statusTabs.forEach((tab) => {
    const tabStatus = tab.dataset.status;
    const count = tabStatus === 'all'
      ? projects.length
      : projects.filter((project) => project.status === tabStatus).length;
    const label = tabStatus[0].toUpperCase() + tabStatus.slice(1);
    tab.textContent = `${label} (${count})`;
  });

  if (visibleProjects.length === 0) {
    paginationInfo.textContent = 'Showing 0 projects';
  } else {
    paginationInfo.textContent =
      `Showing ${start + 1}–${Math.min(start + pageSize, visibleProjects.length)} of ${visibleProjects.length} projects`;
  }

  previousButton.disabled = currentPage === 0;
  nextButton.disabled = currentPage >= pageCount - 1;
}

async function loadProjects() {
  showStatus('Loading projects…');

  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) {
      showStatus(`Unable to load projects: ${error.message}`, true);
      return;
    }

    projects = data || [];
    showStatus('');
    render();
  } catch (error) {
    showStatus(`Unable to load projects: ${error.message}`, true);
  }
}

async function deleteProject(id, button) {
  const project = projects.find((item) => String(item.id) === id);
  if (!project) {
    showStatus('This project is no longer available. Reload the page and try again.', true);
    return;
  }

  if (!window.confirm(`Delete “${project.title}”? This cannot be undone.`)) return;

  button.disabled = true;
  try {
    const { data, error } = await supabase
      .from('projects')
      .delete()
      .eq('id', project.id)
      .select('id')
      .maybeSingle();

    if (error || !data) {
      button.disabled = false;
      showStatus(error ? `Unable to delete project: ${error.message}` : 'No project was deleted.', true);
      return;
    }

    projects = projects.filter((item) => String(item.id) !== id);
    showStatus('Project deleted.');
    render();
  } catch (error) {
    button.disabled = false;
    showStatus(`Unable to delete project: ${error.message}`, true);
  }
}

statusTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    currentStatus = tab.dataset.status;
    currentPage = 0;
    statusTabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    render();
  });
});

searchInput.addEventListener('input', () => {
  currentPage = 0;
  render();
});

categorySelect.addEventListener('change', () => {
  currentPage = 0;
  render();
});

previousButton.addEventListener('click', () => {
  currentPage -= 1;
  render();
});

nextButton.addEventListener('click', () => {
  currentPage += 1;
  render();
});

rows.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  if (button.dataset.action === 'delete') {
    await deleteProject(button.dataset.id, button);
    return;
  }

  if (button.dataset.action === 'edit') {
    window.location.href = `edit-project.html?id=${encodeURIComponent(button.dataset.id)}`;
    return;
  }
});

loadProjects();