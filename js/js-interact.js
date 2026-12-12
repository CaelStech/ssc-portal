import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = "https://pcehirsindrnvjgerdjr.supabase.co";
const supabaseKey = "sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z";
const supabase = createClient(supabaseUrl, supabaseKey);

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
  link.href = isLatest ? 'navigation/announcements.html' : `#announcement-${item.id}`;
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
  const container = document.getElementById('announcements-container');
  if (!container) return;
  const countElement = document.getElementById('announcements-count');

  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('status', 'published')
    .order('is_pinned', { ascending: false })
    .order('date', { ascending: false });

  if (error) {
    console.error('Error fetching announcements:', error);
    if (countElement) countElement.textContent = 'Announcements unavailable';
    showLoadError(container, 'Announcements could not be loaded. Please try again later.');
    return;
  }

  const announcements = data || [];
  if (countElement) {
    const count = announcements.length;
    countElement.textContent = `${count} announcement${count === 1 ? '' : 's'}`;
  }

  container.replaceChildren();

  if (announcements.length === 0) {
    showLoadError(container, 'No announcements available yet.');
    return;
  }

  announcements.forEach((item) => container.appendChild(createAnnouncementCard(item)));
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

loadAnnouncements();
loadLatestAnnouncements();
