import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = "https://pcehirsindrnvjgerdjr.supabase.co";
const supabaseKey = "sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z";
const supabase = createClient(supabaseUrl, supabaseKey);

const form = document.querySelector('#announcement-form');
const status = document.querySelector('#announcement-status');
const dateInput = document.querySelector('#date');
const formattedDateInput = document.querySelector('#formatted_date');

function showStatus(message, isError = false) {
  if (!status) return;

  status.hidden = false;
  status.textContent = message;
  status.style.color = isError ? 'var(--red)' : 'var(--muted)';
}

async function requireOfficer() {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    window.location.replace('officer-login.html');
    return null;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .single();

  if (error || profile?.role !== 'officer') {
    await supabase.auth.signOut();
    window.location.replace('officer-login.html');
    return null;
  }

  return session.user;
}

function formatAnnouncementDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return '';

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);

  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
    return '';
  }

  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: '2-digit'
  });
}

function setDefaultAnnouncementDate() {
  if (!dateInput || dateInput.value) return;

  const today = new Date();
  dateInput.value = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');
  formattedDateInput.value = formatAnnouncementDate(dateInput.value);
}

async function saveAnnouncement(statusValue) {
  const officer = await requireOfficer();
  if (!officer) return;

  const title = document.querySelector('#title').value.trim();
  const category = document.querySelector('#category').value;
  const content = document.querySelector('#content').value.trim();
  const date = dateInput.value;
  const formattedDate = formattedDateInput.value.trim() || formatAnnouncementDate(date);
  const isPinned = form.querySelector('input[name="is_pinned"]:checked')?.value === 'true';

  if (!title || !category || !content || !date || !formattedDate) {
    showStatus('Please complete all required fields.', true);
    return;
  }

  const submitButtons = [...form.querySelectorAll('button[type="submit"]')];
  submitButtons.forEach((button) => {
    button.disabled = true;
  });

  try {
    const { error } = await supabase
      .from('announcements')
      .insert({
        title,
        category,
        content,
        date,
        formatted_date: formattedDate,
        is_pinned: isPinned,
        status: statusValue,
        created_by: officer.id
      });

    if (error) {
      showStatus(error.message, true);
      return;
    }

    if (statusValue === 'draft') {
      showStatus('Announcement saved as a draft.');
    } else {
      window.location.href = 'officer-announcements.html';
    }
  } catch (error) {
    showStatus(`Unable to save announcement: ${error.message}`, true);
  } finally {
    submitButtons.forEach((button) => {
      button.disabled = false;
    });
  }
}

if (form) {
  setDefaultAnnouncementDate();
  dateInput.addEventListener('change', () => {
    formattedDateInput.value = formatAnnouncementDate(dateInput.value);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const submitButton = event.submitter;
    const statusValue = submitButton?.dataset.action;
    if (statusValue !== 'published' && statusValue !== 'draft') {
      showStatus('Choose whether to publish or save this announcement as a draft.', true);
      return;
    }

    try {
      await saveAnnouncement(statusValue);
    } catch (error) {
      showStatus(`Unable to save announcement: ${error.message}`, true);
    }
  });
}
