import { supabase } from './supabase-client.js';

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

  const MAX_TITLE_LENGTH = 120;
  const MAX_MESSAGE_LENGTH = 2000;

  let studentId = '';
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
    if (messageInput.value.length > MAX_MESSAGE_LENGTH) {
      messageInput.value = messageInput.value.slice(0, MAX_MESSAGE_LENGTH);
    }
    messageCounter.textContent = `${messageInput.value.length.toLocaleString()} / ${MAX_MESSAGE_LENGTH.toLocaleString()}`;
  };

  messageInput.addEventListener('input', updateCounter);
  updateCounter();

  const prepareForm = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || session.user.is_anonymous) {
      setFormEnabled(false);
      return;
    }

    studentId = session.user.id;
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

    if (title.length > MAX_TITLE_LENGTH) {
      showStatus(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`, true);
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      showStatus(`Message must be ${MAX_MESSAGE_LENGTH.toLocaleString()} characters or fewer.`, true);
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';

    const { error } = await supabase
      .from('suggestions')
      .insert({
        user_id: studentId,
        name: studentName || 'Student',
        email: studentEmail,
        title,
        category,
        message,
        status: 'new'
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
