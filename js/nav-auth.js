import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://pcehirsindrnvjgerdjr.supabase.co';
const supabaseKey = 'sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z';
const supabase = createClient(supabaseUrl, supabaseKey);

const loginLink = document.querySelector('.login-link');
const mobileLoginItem = document.querySelector('.mobile-login');
const mobileLoginLink = mobileLoginItem ? mobileLoginItem.querySelector('a') : null;
const brandLink = document.querySelector('.brand');

const initNavAuth = async () => {
  if (!loginLink || !brandLink) {
    return;
  }

  // Work out the folder from the existing link: '' on subpages, 'navigation/' on the home page.
  const loginHref = loginLink.getAttribute('href') || '';
  if (!loginHref.endsWith('login.html')) {
    return;
  }
  const base = loginHref.slice(0, -'login.html'.length);
  const homeHref = brandLink.getAttribute('href') || 'index.html';

  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session) {
    return; // logged out: keep the normal "Student login" link
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', session.user.id)
    .single();

  const fullName = (profile?.full_name || session.user.user_metadata?.full_name || '').trim()
    || (session.user.email || 'Account').split('@')[0];
  const firstName = fullName.split(/\s+/)[0];
  const isOfficer = profile?.role === 'officer';

  const handleSignOut = async (event) => {
    event.preventDefault();
    await supabase.auth.signOut();
    window.location.assign(homeHref);
  };

  [loginLink, mobileLoginLink].forEach((link) => {
    if (!link) {
      return;
    }
    link.textContent = `Log out (${firstName})`;
    link.setAttribute('href', '#');
    link.setAttribute('role', 'button');
    link.addEventListener('click', handleSignOut);
  });

  if (isOfficer) {
    const nav = document.querySelector('#main-nav ul');
    if (nav) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = `${base}officer-announcements.html`;
      link.textContent = 'Officer tools';
      item.append(link);
      nav.insertBefore(item, mobileLoginItem || null);
    }
  }
};

initNavAuth().catch((error) => {
  console.error('Could not load the account menu:', error);
});