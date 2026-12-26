import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://pcehirsindrnvjgerdjr.supabase.co';
const supabaseKey = 'sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z';
const supabase = createClient(supabaseUrl, supabaseKey);

const form = document.querySelector('.suggestion-form');
const status = document.querySelector('[data-suggestion-status]');

if (form && status) {
  const nameInput = form.querySelector('#name');
  const emailInput = form.querySelector('#email');
  const messageInput = form.querySelector('#message');
  const submitButton = form.querySelector('button[type="submit"]');

  // Same limits as the database rules.
  nameInput.maxLength = 100;
  emailInput.maxLength = 254;
  messageInput.maxLength = 2000;

  const showStatus = (message, isError = false) => {
    status.hidden = false;
    status.textContent = message;
    status.classList.toggle('login-alert--error', isError);
  };

  const setFormEnabled = (enabled) => {
    [nameInput, emailInput, messageInput, submitButton].forEach((element) => {
      element.disabled = !enabled;
    });
  };

  const showLoginRequired = () => {
    status.hidden = false;
    status.classList.remove('login-alert--error');
    const link = document.createElement('a');
    link.href = 'login.html';
    link.textContent = 'Log in';
    status.replaceChildren(
      document.createTextNode('Please log in with your student account to send a suggestion. '),
      link
    );
    setFormEnabled(false);
  };

  const prepareForm = async () => {
    setFormEnabled(false);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session || session.user.is_anonymous) {
      showLoginRequired();
      return;
    }

    emailInput.value = session.user.email || '';

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', session.user.id)
      .single();
    nameInput.value = profile?.full_name || session.user.user_metadata?.full_name || '';

    setFormEnabled(true);
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const message = messageInput.value.trim();

    if (!name || !email || !message) {
      showStatus('Please fill in every field.', true);
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';

    // user_id is filled in by the database from the signed-in account.
    const { error } = await supabase
      .from('suggestions')
      .insert({ name, email, message });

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

    messageInput.value = '';
    showStatus('Thank you! Your suggestion was sent to the SSC.');
  });

  prepareForm().catch((error) => {
    console.error('Could not prepare the suggestion form:', error);
    showStatus('Could not check your login. Please refresh the page.', true);
  });
}