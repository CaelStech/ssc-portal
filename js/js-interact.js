import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = "https://pcehirsindrnvjgerdjr.supabase.co";
const supabaseKey = "sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z";
const supabase = createClient(supabaseUrl, supabaseKey);

const announcementsContainer = document.getElementById('announcements-container');
const announcementsCount = document.getElementById('announcements-count');
const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category');
const academicYearSelect = document.getElementById('year');
const sortButton = document.querySelector('.result-bar .sort-btn');
const paginationInfo = document.querySelector('.pagination-info');
const paginationList = document.querySelector('.pagination-list');
const pageSize = 6;

let publishedAnnouncements = [];
let currentPage = 0;
let newestFirst = true;

function formatAnnouncementDate(value) {
  if (!value) return '';

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit'
  });
}

function normalizeCategory(value) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function getFilteredAnnouncements() {
  const search = searchInput.value.trim().toLocaleLowerCase();
  const category = categorySelect.value;
  const [startYear, endYear] = academicYearSelect.value.split('-').map(Number);
  const academicYearStart = `${startYear}-08-01`;
  const academicYearEnd = `${endYear}-07-31`;

  return publishedAnnouncements
    .filter((item) => {
      const searchableText = `${item.title || ''} ${item.category || ''} ${item.content || ''}`
        .toLocaleLowerCase();
      const date = item.date || item.created_at?.slice(0, 10) || '';
      const matchesSearch = searchableText.includes(search);
      const matchesCategory = category === 'all' || normalizeCategory(item.category || '') === category;
      const matchesAcademicYear = date >= academicYearStart && date <= academicYearEnd;

      return matchesSearch && matchesCategory && matchesAcademicYear;
    })
    .sort((a, b) => {
      const pinnedOrder = Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
      if (pinnedOrder !== 0) return pinnedOrder;

      const aDate = a.date || a.created_at?.slice(0, 10) || '';
      const bDate = b.date || b.created_at?.slice(0, 10) || '';
      return newestFirst ? bDate.localeCompare(aDate) : aDate.localeCompare(bDate);
    });
}

function renderPagination(pageCount, resultCount) {
  if (!paginationInfo || !paginationList) return;

  if (resultCount === 0) {
    paginationInfo.textContent = 'Showing 0 announcements';
  } else {
    const firstResult = currentPage * pageSize + 1;
    const lastResult = Math.min(firstResult + pageSize - 1, resultCount);
    paginationInfo.textContent = `Showing ${firstResult}–${lastResult} of ${resultCount}`;
  }

  paginationList.replaceChildren();
  const addPageButton = (label, page, disabled = false, current = false) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `page-btn${current ? ' page-btn--current' : ''}`;
    button.textContent = label;
    button.disabled = disabled;
    if (current) button.setAttribute('aria-current', 'page');
    button.dataset.page = String(page);
    item.appendChild(button);
    paginationList.appendChild(item);
  };

  addPageButton('Previous', currentPage - 1, currentPage === 0);
  for (let page = 0; page < pageCount; page += 1) {
    addPageButton(String(page + 1), page, false, page === currentPage);
  }
  addPageButton('Next', currentPage + 1, currentPage >= pageCount - 1);
}

function renderAnnouncements() {
  if (!announcementsContainer) return;

  const filteredAnnouncements = getFilteredAnnouncements();
  const pageCount = Math.ceil(filteredAnnouncements.length / pageSize);
  currentPage = Math.min(currentPage, Math.max(pageCount - 1, 0));
  const firstResult = currentPage * pageSize;
  const pageAnnouncements = filteredAnnouncements.slice(firstResult, firstResult + pageSize);

  announcementsCount.textContent =
    `${filteredAnnouncements.length} announcement${filteredAnnouncements.length === 1 ? '' : 's'}`;
  announcementsContainer.replaceChildren();

  if (pageAnnouncements.length === 0) {
    const message = publishedAnnouncements.length === 0
      ? 'No announcements available yet.'
      : 'No announcements match your filters.';
    showLoadError(announcementsContainer, message);
  } else {
    pageAnnouncements.forEach((item) => {
      announcementsContainer.appendChild(createAnnouncementCard(item));
    });
  }

  renderPagination(pageCount, filteredAnnouncements.length);
}

function createAnnouncementCard(item, isLatest = false) {
  const card = document.createElement('article');
  card.className = isLatest ? 'card announcement-card' : 'card';
  card.id = `announcement-${item.id}`;

  const label = document.createElement('div');
  label.className = isLatest ? 'card-label' : 'card-top';

  const category = document.createElement('span');
  category.className = 'tag';
  category.textContent = item.category || '';
  label.appendChild(category);

  if (item.is_pinned) {
    const pinned = document.createElement(isLatest ? 'strong' : 'span');
    pinned.className = 'pinned';
    pinned.textContent = 'Pinned';
    label.appendChild(pinned);
  }

  const title = document.createElement(isLatest ? 'h3' : 'h2');
  if (!isLatest) title.className = 'card-title';
  title.textContent = item.title || '';

  const content = document.createElement('p');
  content.className = 'announcement-content'; 
  content.textContent = item.content || '';

  const footer = document.createElement('footer');
  footer.className = 'card-foot';

  const time = document.createElement('time');
  time.dateTime = item.date || '';
  time.textContent = item.formatted_date || formatAnnouncementDate(item.date);

  const link = document.createElement('a');
  link.href = isLatest ? 'navigation/announcements.html' : `view-announcement.html?id=${item.id}`;
  link.textContent = isLatest ? 'Read more →' : 'Read more';

  footer.append(time, link);
  card.append(label, title, content, footer);
  return card;
}

function showLoadError(container, message) {
  const errorMessage = document.createElement('p');
  errorMessage.className = 'announcements-empty';
  errorMessage.textContent = message;
  container.replaceChildren(errorMessage);
}

async function loadAnnouncements() {
  if (!announcementsContainer) return;

  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('status', 'published')
    .order('is_pinned', { ascending: false })
    .order('date', { ascending: false });

  if (error) {
    console.error('Error fetching announcements:', error);
    announcementsCount.textContent = 'Announcements unavailable';
    if (paginationInfo) paginationInfo.textContent = 'Announcements unavailable';
    paginationList?.replaceChildren();
    showLoadError(announcementsContainer, 'Announcements could not be loaded. Please try again later.');
    return;
  }

  publishedAnnouncements = data || [];
  renderAnnouncements();
}

async function loadLatestAnnouncements() {
  const grid = document.querySelector('#latest-announcements');
  if (!grid) return;

  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('status', 'published')
    .order('is_pinned', { ascending: false })
    .order('date', { ascending: false });

  if (error) {
    console.error('Failed to fetch latest announcements:', error);
    showLoadError(grid, 'Announcements could not be loaded. Please try again later.');
    return;
  }

  grid.replaceChildren();

  if (!data || data.length === 0) {
    showLoadError(grid, 'No announcements available yet.');
    return;
  }

  data.forEach((item) => grid.appendChild(createAnnouncementCard(item, true)));
}

const filterForm = searchInput?.closest('form');
const searchButton = filterForm?.querySelector('.search-btn');
filterForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  currentPage = 0;
  renderAnnouncements();
});

searchButton?.addEventListener('click', () => {
  currentPage = 0;
  renderAnnouncements();
});

searchInput?.addEventListener('input', () => {
  currentPage = 0;
  renderAnnouncements();
});

categorySelect?.addEventListener('change', () => {
  currentPage = 0;
  renderAnnouncements();
});

academicYearSelect?.addEventListener('change', () => {
  currentPage = 0;
  renderAnnouncements();
});

sortButton?.addEventListener('click', () => {
  newestFirst = !newestFirst;
  sortButton.textContent = newestFirst ? 'Newest first' : 'Oldest first';
  currentPage = 0;
  renderAnnouncements();
});

paginationList?.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-page]');
  if (!button || button.disabled) return;

  currentPage = Number(button.dataset.page);
  renderAnnouncements();
});

loadAnnouncements();
loadLatestAnnouncements();
