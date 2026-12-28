import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://pcehirsindrnvjgerdjr.supabase.co';
const supabaseKey = 'sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z';
const supabase = createClient(supabaseUrl, supabaseKey);

const form = document.querySelector('.suggestion-form');
const status = document.querySelector('[data-suggestion-status]');
const loginBanner = document.getElementById('login-required-banner');
const availabilityNote = document.getElementById('form-availability-note');
const messageCounter = document.getElementById('message-counter');

if (form && status) {
  const titleInput = form.querySelector('#title');
  const categoryInput = form.querySelector('#category');
  const messageInput = form.querySelector('#message');
  const submitButton = form.querySelector('button[type="submit"]');

  let studentName = '';
  let studentEmail = '';

  const showStatus = (message, isError = false) => {
    status.hidden = false;
    status.textContent = message;
    status.classList.toggle('login-alert--error', isError);
  };

  const setFormEnabled = (enabled) => {
    [titleInput, categoryInput, messageInput, submitButton].forEach((el) => {
      el.disabled = !enabled;
    });
    if (loginBanner) loginBanner.hidden = enabled;
    if (availabilityNote) availabilityNote.hidden = enabled;
  };

  const updateCounter = () => {
    if (!messageCounter) return;
    messageCounter.textContent = `${messageInput.value.length.toLocaleString()} / 2,000`;
  };

  messageInput.addEventListener('input', updateCounter);
  updateCounter();

  const prepareForm = async () => {
    setFormEnabled(false);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session || session.user.is_anonymous) {
      return;
    }

    studentEmail = session.user.email || '';

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', session.user.id)
      .single();

    studentName = profile?.full_name || session.user.user_metadata?.full_name || 'Student';
    setFormEnabled(true);
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.hidden = true;

    const title = titleInput.value.trim();
    const category = categoryInput.value.trim();
    const message = messageInput.value.trim();

    if (!title || !category || !message) {
      showStatus('Please fill in every required field.', true);
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';

    const { error } = await supabase
      .from('suggestions')
      .insert({
        name: studentName || 'Student',
        email: studentEmail,
        title,
        category,
        message
      });

    submitButton.disabled = false;
    submitButton.textContent = 'Submit suggestion';

    if (error) {
      console.error('Could not send suggestion:', error);
      showStatus(
        error.code === '42501'
          ? 'Your session may have expired. Please log in again.'
          : 'Could not send your suggestion. Please try again.',
        true,
      );
      return;
    }

    titleInput.value = '';
    categoryInput.value = '';
    messageInput.value = '';
    updateCounter();
    showStatus('Thank you! Your suggestion was sent to the SSC.');
  });

  prepareForm().catch((error) => {
    console.error('Could not prepare the suggestion form:', error);
    showStatus('Could not check your login. Please refresh the page.', true);
  });
}
