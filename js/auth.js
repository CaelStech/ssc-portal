import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = "https://pcehirsindrnvjgerdjr.supabase.co";
const supabaseKey = "sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z";
const supabase = createClient(supabaseUrl, supabaseKey);

const form = document.querySelector('[data-auth-form]');
const status = document.querySelector('[data-auth-status]');

async function requireOfficer() {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    window.location.replace('officer-login.html');
    return false;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .single();

  if (error || profile?.role !== 'officer') {
    await supabase.auth.signOut();
    window.location.replace('officer-login.html');
    return false;
  }

  return true;
}

function showStatus(message, isError = false) {
  if (!status) return;

  status.hidden = false;
  status.textContent = message;
  status.classList.toggle('login-alert--error', isError);
}

if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');
    const mode = form.dataset.authForm;

    if (mode === 'signup') {
      const fullName = String(formData.get('full_name') || '').trim();
      const studentId = String(formData.get('student_id') || '').trim();
      const { data: signUpData, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            student_id: studentId
          }
        }
      });

      if (error) {
        showStatus(error.message, true);
        return;
      }

      if (signUpData.session) {
        window.location.href = '../index.html';
        return;
      }

      showStatus('Account created. You can log in now.');
      form.reset();
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      showStatus(error.message, true);
      return;
    }

    if (mode === 'officer') {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (profileError || profile?.role !== 'officer') {
        await supabase.auth.signOut();
        showStatus('This account is not authorized for officer access.', true);
        return;
      }

      window.location.href = 'officer-announcements.html';
      return;
    }

    window.location.href = '../index.html';
  });
}

const signOutButton = document.querySelector('#sign-out');

if (signOutButton) {
  signOutButton.addEventListener('click', async () => {
    await supabase.auth.signOut();
    window.location.replace('officer-login.html');
  });
}

if (document.body.classList.contains('officer-page')) {
  requireOfficer();
}
