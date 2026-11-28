import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = "https://pcehirsindrnvjgerdjr.supabase.co";
const supabaseKey = "sb_publishable_8zZ8qS3uJaV_dvUKpKhbLw_8794ZY4z";

const supabase = createClient(supabaseUrl, supabaseKey);

console.log("Supabase Connected!", supabase);

async function loadAnnouncements() {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('is_pinned', { ascending: false })
    .order('date', { ascending: false });

  if (error) {
    console.error('Error fetching announcements: ', error);
    return
  }

  const container = document.getElementById('announcements-container');
  if (!container) return;

  container.innerHTML = '';

  if (!data || data.length === 0) {
    container.innerHTML = '<p class="announcements-empty">No announcements available yet.</p>';
    return;
  }

  data.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.id = `announcement-${item.id}`;

    card.innerHTML = `
      <div class="card-top">
        <span class="tag">${item.category}</span>
        ${item.is_pinned === true ? '<span class="pinned">Pinned</span>' : ''}
      </div>
      <h2 class="card-title">${item.title}</h2>
      <p>${item.content}</p>
      <footer class="card-foot">
        <time datetime="${item.date}">
          ${new Date(item.date).toLocaleDateString('en-PH', {
            year: 'numeric',
            month: 'short',
            day: '2-digit'
          })}
        </time>
        <a href="#announcement-${item.id}">Read more</a>
      </footer>
    `;

    container.appendChild(card);
  });
}

loadAnnouncements();


async function loadLatestAnnouncements() {
  const grid = document.querySelector("#latest-announcements");
  if (!grid) return;

  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('is_pinned', { ascending: false })
    .order('date', { ascending: false });

  if (error) {
    console.error("Failed to fetch latest announcements:", error.message);
    return;
  }

  grid.innerHTML = data.map(a => `
    <article class="card announcement-card">
      <div class="card-label">
      <span class="tag">${a.category}</span>
       ${a.is_pinned ? "<strong>Pinned</strong>" : ""}
      </div>
      <h3>${a.title}</h3>
      <p>${a.content}</p>
      <footer class="card-foot">
        <time datetime="${a.date}">
          ${new Date(a.date).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "2-digit" })}
        </time>
        <a href="navigation/announcements.html">Read more →</a>
      </footer>
    </article>
    `).join("");
}

loadLatestAnnouncements();



















