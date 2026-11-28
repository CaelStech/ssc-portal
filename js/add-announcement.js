import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = "https://pcehirsindrnvjgerdjr.supabase.co";
const supabaseKey = "sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z";
const supabase = createClient(supabaseUrl, supabaseKey);

const form = document.querySelector('#announcement-form');
const status = document.querySelector('#announcement-status');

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

async function saveAnnouncement(statusValue, submitButton) {
  const officer = await requireOfficer();
  if (!officer) return;

  const title = document.querySelector('#title').value.trim();
  const category = document.querySelector('#category').value;
  const shortDescription = document.querySelector('#short-description').value.trim();
  const message = document.querySelector('#message').value.trim();

  if (!title || !shortDescription || !message) {
    showStatus('Please complete all required fields.', true);
    return;
  }

  submitButton.disabled = true;

  const today = new Date();
  const date = today.toISOString().slice(0, 10);
  const formattedDate = today.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: '2-digit'
  });

  const { error } = await supabase
    .from('announcements')
    .insert({
      title,
      category,
      content: `${shortDescription}\n\n${message}`,
      date,
      formatted_date: formattedDate,
      is_pinned: false,
      status: statusValue,
      created_by: officer.id
    });

  submitButton.disabled = false;

  if (error) {
    showStatus(error.message, true);
    return;
  }

  if (statusValue === 'draft') {
    showStatus('Announcement saved as a draft.');
  } else {
    window.location.href = 'officer-announcements.html';
  }
}

if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const submitButton = event.submitter;
    const statusValue = submitButton?.dataset.action || 'published';
    await saveAnnouncement(statusValue, submitButton);
  });
}
