import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://pcehirsindrnvjgerdjr.supabase.co';
const supabaseKey = 'sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z';
const supabase = createClient(supabaseUrl, supabaseKey);

const rows = document.querySelector('#admin-rows');
const statusMessage = document.querySelector('#admin-status');
const paginationInfo = document.querySelector('#admin-pagination-info');
const searchInput = document.querySelector('#admin-search');
const categorySelect = document.querySelector('#admin-category');
const statusTabs = [...document.querySelectorAll('.tab[data-status]')];
const previousButton = document.querySelector('#admin-previous');
const nextButton = document.querySelector('#admin-next');
const pageSize = 4;

let announcements = [];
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

function getVisibleAnnouncements() {
  const search = searchInput.value.trim().toLocaleLowerCase();
  const category = categorySelect.value;

  return announcements.filter((announcement) => {
    const matchesStatus = currentStatus === 'all' || announcement.status === currentStatus;
    const matchesCategory = category === 'all' || announcement.category === category;
    const searchableText = `${announcement.title || ''} ${announcement.category || ''} ${announcement.content || ''}`
      .toLocaleLowerCase();

    return matchesStatus && matchesCategory && searchableText.includes(search);
  });
}

function createActionButton(label, action, announcement, isDelete = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `admin-action${isDelete ? ' admin-action--delete' : ''}`;
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = announcement.id;
  button.setAttribute('aria-label', `${label} announcement: ${announcement.title}`);
  return button;
}

function createAnnouncementRow(announcement) {
  const row = document.createElement('tr');
  const detailsCell = document.createElement('td');
  const statusCell = document.createElement('td');
  const publishedCell = document.createElement('td');
  const actionsCell = document.createElement('td');
  const status = announcement.status === 'draft' ? 'draft' : 'published';
  const dateValue = status === 'draft'
    ? formatDate(announcement.created_at || announcement.date)
    : formatDate(announcement.formatted_date || announcement.date);

  detailsCell.append(
    createTextElement('span', 'row-title', announcement.title),
    createTextElement('p', 'row-meta', announcement.category),
    ...(status === 'draft' && dateValue
      ? [createTextElement('p', 'row-meta', `Saved ${dateValue} · SSC Secretariat`)]
      : [])
  );
  statusCell.appendChild(createTextElement(
    'span',
    `status status--${status}`,
    status === 'draft' ? 'Draft' : 'Published'
  ));

  if (status === 'draft') {
    publishedCell.className = 'muted';
    publishedCell.textContent = 'Not published';
  } else {
    publishedCell.textContent = dateValue;
  }

  const actionGroup = document.createElement('div');
  actionGroup.className = 'admin-actions';
  if (status === 'draft') {
    actionGroup.appendChild(createActionButton('Publish', 'publish', announcement));
  } else {
    actionGroup.appendChild(createActionButton('Move to draft', 'draft', announcement));
  }
  actionGroup.appendChild(createActionButton('Delete', 'delete', announcement, true));
  actionsCell.appendChild(actionGroup);

  row.append(detailsCell, statusCell, publishedCell, actionsCell);
  return row;
}

function render() {
  const visibleAnnouncements = getVisibleAnnouncements();
  const pageCount = Math.ceil(visibleAnnouncements.length / pageSize);
  currentPage = Math.min(currentPage, Math.max(pageCount - 1, 0));
  const start = currentPage * pageSize;
  const pageAnnouncements = visibleAnnouncements.slice(start, start + pageSize);

  rows.replaceChildren();
  if (pageAnnouncements.length === 0) {
    const row = document.createElement('tr');
    const cell = createTextElement('td', 'muted', 'No announcements found.');
    cell.colSpan = 4;
    row.appendChild(cell);
    rows.appendChild(row);
  } else {
    pageAnnouncements.forEach((announcement) => rows.appendChild(createAnnouncementRow(announcement)));
  }

  statusTabs.forEach((tab) => {
    const tabStatus = tab.dataset.status;
    const count = tabStatus === 'all'
      ? announcements.length
      : announcements.filter((announcement) => announcement.status === tabStatus).length;
    const label = tabStatus === 'draft' ? 'Drafts' : tabStatus[0].toUpperCase() + tabStatus.slice(1);
    tab.textContent = `${label} (${count})`;
  });

  if (visibleAnnouncements.length === 0) {
    paginationInfo.textContent = 'Showing 0 announcements';
  } else {
    paginationInfo.textContent =
      `Showing ${start + 1}–${Math.min(start + pageSize, visibleAnnouncements.length)} of ${visibleAnnouncements.length} announcements`;
  }

  previousButton.disabled = currentPage === 0;
  nextButton.disabled = currentPage >= pageCount - 1;
}

async function loadAnnouncements() {
  showStatus('Loading announcements…');

  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .order('date', { ascending: false });

    if (error) {
      showStatus(`Unable to load announcements: ${error.message}`, true);
      return;
    }

    announcements = data || [];
    showStatus('');
    render();
  } catch (error) {
    showStatus(`Unable to load announcements: ${error.message}`, true);
  }
}

async function updateAnnouncementStatus(id, nextStatus, button) {
  const currentAnnouncement = announcements.find((announcement) => String(announcement.id) === id);
  if (!currentAnnouncement) {
    showStatus('This announcement is no longer available. Reload the page and try again.', true);
    return;
  }

  const actionLabel = nextStatus === 'draft' ? 'Move this announcement to drafts?' : 'Publish this announcement?';
  if (!window.confirm(actionLabel)) return;

  button.disabled = true;
  try {
    const { data, error } = await supabase
      .from('announcements')
      .update({ status: nextStatus })
      .eq('id', currentAnnouncement.id)
      .select('id')
      .maybeSingle();

    if (error || !data) {
      button.disabled = false;
      showStatus(error ? `Unable to update announcement: ${error.message}` : 'No announcement was updated. Check your officer access and try again.', true);
      return;
    }

    currentAnnouncement.status = nextStatus;
    showStatus(nextStatus === 'draft' ? 'Announcement moved to drafts.' : 'Announcement published.');
    render();
  } catch (error) {
    button.disabled = false;
    showStatus(`Unable to update announcement: ${error.message}`, true);
  }
}

async function deleteAnnouncement(id, button) {
  const announcement = announcements.find((item) => String(item.id) === id);
  if (!announcement) {
    showStatus('This announcement is no longer available. Reload the page and try again.', true);
    return;
  }

  if (!window.confirm(`Delete “${announcement.title}”? This cannot be undone.`)) return;

  button.disabled = true;
  try {
    const { data, error } = await supabase
      .from('announcements')
      .delete()
      .eq('id', announcement.id)
      .select('id')
      .maybeSingle();

    if (error || !data) {
      button.disabled = false;
      showStatus(error ? `Unable to delete announcement: ${error.message}` : 'No announcement was deleted. Check your officer access and try again.', true);
      return;
    }

    announcements = announcements.filter((item) => String(item.id) !== id);
    showStatus('Announcement deleted.');
    render();
  } catch (error) {
    button.disabled = false;
    showStatus(`Unable to delete announcement: ${error.message}`, true);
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
    await deleteAnnouncement(button.dataset.id, button);
    return;
  }

  await updateAnnouncementStatus(
    button.dataset.id,
    button.dataset.action === 'draft' ? 'draft' : 'published',
    button
  );
});

loadAnnouncements();
