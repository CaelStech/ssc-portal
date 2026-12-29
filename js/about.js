import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://pcehirsindrnvjgerdjr.supabase.co';
const supabaseKey = 'sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z';
const supabase = createClient(supabaseUrl, supabaseKey);

const officerGrid = document.querySelector('.officer-grid');
const adviserName = document.querySelector('.adviser h2');
const adviserCaption = document.querySelector('.adviser p:last-of-type');

function isSafeHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

async function loadAboutAdviser() {
  const { data, error } = await supabase
    .from('council_adviser')
    .select('name, caption')
    .eq('id', 1)
    .single();
  if (error || !data) return;
  if (adviserName) adviserName.textContent = data.name;
  if (adviserCaption) adviserCaption.textContent = data.caption;
}

async function loadAboutOfficers() {
  if (!officerGrid) return;
  const { data, error } = await supabase
    .from('council_officers')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error || !data || data.length === 0) return;

  officerGrid.replaceChildren();
  data.forEach((officer) => {
    const card = document.createElement('article');
    card.className = 'officer';

    const portrait = document.createElement('div');
    portrait.className = 'portrait';
    if (officer.photo_url && isSafeHttpsUrl(officer.photo_url)) {
      const img = document.createElement('img');
      img.src = officer.photo_url;
      img.alt = officer.full_name;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      portrait.appendChild(img);
    } else {
      const badge = document.createElement('span');
      badge.className = 'portrait-badge';
      badge.textContent = 'SSC';
      portrait.appendChild(badge);
    }

    const role = document.createElement('p');
    role.className = 'officer-role';
    role.textContent = officer.role;

    const name = document.createElement('h3');
    name.className = 'officer-name';
    name.textContent = officer.full_name;

    const course = document.createElement('p');
    course.className = 'officer-course';
    course.textContent = officer.course_year;

    card.append(portrait, role, name, course);
    officerGrid.appendChild(card);
  });
}

loadAboutAdviser();
loadAboutOfficers();
