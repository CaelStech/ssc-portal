import { supabase } from './supabase-client.js';

const params = new URLSearchParams(window.location.search);
const projectId = params.get('id');

const form = document.getElementById('edit-project-form');
const statusMsg = document.getElementById('edit-status-msg');
const progressInput = document.getElementById('progress');
const progressBar = document.getElementById('progress-preview-bar');
const progressLabel = document.getElementById('progress-preview-label');
const progressWrap = document.getElementById('progress-preview');

const summaryId = document.getElementById('summary-id');
const summaryTitle = document.getElementById('summary-title');
const summaryStatus = document.getElementById('summary-status');

const toggleAddUpdateBtn = document.getElementById('toggle-add-update');
const addUpdatePanel = document.getElementById('add-update-panel');
const updateFormHeading = document.getElementById('update-form-heading');
const updateDateInput = document.getElementById('update_date');
const updateTitleInput = document.getElementById('update_title');
const updateDescInput = document.getElementById('update_description');
const saveUpdateBtn = document.getElementById('save-update-btn');
const cancelUpdateBtn = document.getElementById('cancel-update-btn');
const updateStatusMsg = document.getElementById('update-status-msg');
const updatesList = document.getElementById('updates-list');

const addPhotoSlotBtn = document.getElementById('add-photo-slot-btn');
const photoFileInput = document.getElementById('photo-file-input');
const docsGrid = document.getElementById('docs-grid');
const docsStatusMsg = document.getElementById('docs-status-msg');
const briefLabel = document.getElementById('brief-label');
const briefStatus = document.getElementById('brief-status');

let currentOfficer = null;
let editingUpdateId = null;

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function isSafeHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function showMsg(el, message, isError = false) {
  if (!el) return;
  el.hidden = false;
  el.textContent = message;
  el.style.color = isError ? 'var(--red)' : 'var(--muted)';
}

function updateProgressPreview() {
  const val = Math.min(100, Math.max(0, Number(progressInput.value) || 0));
  progressBar.style.width = `${val}%`;
  progressLabel.textContent = `${val}%`;
  progressWrap.setAttribute('aria-valuenow', val);
}

function formatStatus(status) {
  return status.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getTagClass(status) {
  if (status === 'ongoing') return 'tag tag--ongoing';
  if (status === 'done') return 'tag tag--done';
  return 'tag';
}

function formatDate(value) {
  if (!value) return '';
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: '2-digit' });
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

function openUpdateForm(update = null) {
  editingUpdateId = update ? update.id : null;
  updateFormHeading.textContent = update ? 'Edit update' : 'Add update';
  updateDateInput.value = update ? update.update_date : new Date().toISOString().slice(0, 10);
  updateTitleInput.value = update ? update.title : '';
  updateDescInput.value = update ? update.description : '';
  updateStatusMsg.hidden = true;
  addUpdatePanel.hidden = false;
  updateTitleInput.focus();
}

function closeUpdateForm() {
  editingUpdateId = null;
  addUpdatePanel.hidden = true;
  updateStatusMsg.hidden = true;
}

function renderUpdates(updates) {
  updatesList.replaceChildren();
  if (!updates || updates.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'field-hint';
    empty.textContent = 'No updates recorded yet.';
    updatesList.appendChild(empty);
    return;
  }

  updates.forEach((u) => {
    const item = document.createElement('article');
    item.className = 'card';
    item.style.padding = '1rem';

    const head = document.createElement('div');
    head.style.display = 'flex';
    head.style.justifyContent = 'space-between';
    head.style.gap = '1rem';

    const meta = document.createElement('div');
    const time = document.createElement('time');
    time.dateTime = u.update_date;
    time.className = 'field-hint';
    time.textContent = formatDate(u.update_date);

    const title = document.createElement('h4');
    title.textContent = u.title;

    const desc = document.createElement('p');
    desc.textContent = u.description;

    meta.append(time, title, desc);

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '0.75rem';
    actions.style.alignItems = 'flex-start';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'cancel-link';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openUpdateForm(u));

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cancel-link';
    removeBtn.style.color = 'var(--red)';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', async () => {
      const { data: deleted, error } = await supabase
        .from('project_updates')
        .delete()
        .eq('id', u.id)
        .select('id')
        .maybeSingle();
      if (error || !deleted) {
        showMsg(statusMsg, error ? error.message : 'Update was not deleted. Check your officer access.', true);
        return;
      }
      await loadUpdates();
    });

    actions.append(editBtn, removeBtn);
    head.append(meta, actions);
    item.appendChild(head);
    updatesList.appendChild(item);
  });
}

async function loadUpdates() {
  const { data, error } = await supabase
    .from('project_updates')
    .select('*')
    .eq('project_id', projectId)
    .order('update_date', { ascending: false });

  if (error) {
    console.error('Could not load updates:', error);
    return;
  }
  renderUpdates(data);
}

function renderDocs(docs) {
  const photos = (docs || []).filter((d) => d.kind === 'photo');
  const brief = (docs || []).find((d) => d.kind === 'brief');

  if (briefLabel && briefStatus) {
    briefLabel.textContent = brief?.label || 'Project brief · PDF';
    briefStatus.textContent = brief?.file_url ? 'Existing attachment' : 'No attachment';
  }

  if (!docsGrid) return;
  docsGrid.replaceChildren();
  if (photos.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'field-hint';
    empty.textContent = 'No documentation photos yet.';
    docsGrid.appendChild(empty);
    return;
  }

  photos.forEach((doc) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.style.padding = '1rem';

    const preview = document.createElement('div');
    preview.className = 'portrait portrait--photo';
    preview.style.marginBottom = '0.75rem';
    if (doc.file_url && isSafeHttpsUrl(doc.file_url)) {
      const img = document.createElement('img');
      img.src = doc.file_url;
      img.alt = doc.caption || doc.label || 'Project photo';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      preview.appendChild(img);
    } else {
      const p1 = document.createElement('p');
      p1.className = 'portrait-label';
      p1.textContent = doc.label || 'Photo slot';
      const p2 = document.createElement('p');
      p2.className = 'portrait-note';
      p2.textContent = 'No photo uploaded';
      preview.append(p1, p2);
    }

    const capLabel = document.createElement('label');
    capLabel.className = 'field-label';
    capLabel.textContent = 'Caption';

    const capInput = document.createElement('input');
    capInput.type = 'text';
    capInput.className = 'form-control';
    capInput.value = doc.caption || '';
    capInput.addEventListener('change', async () => {
      const { error } = await supabase
        .from('project_docs')
        .update({ caption: capInput.value.trim() || null })
        .eq('id', doc.id);
      if (error) showMsg(docsStatusMsg, error.message, true);
      else showMsg(docsStatusMsg, 'Caption saved.');
    });

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '0.75rem';
    actions.style.marginTop = '0.75rem';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cancel-link';
    removeBtn.style.color = 'var(--red)';
    removeBtn.textContent = 'Remove slot';
    removeBtn.addEventListener('click', async () => {
      const { error } = await supabase.from('project_docs').delete().eq('id', doc.id);
      if (error) {
        showMsg(docsStatusMsg, error.message, true);
        return;
      }
      await loadDocs();
    });

    actions.appendChild(removeBtn);
    card.append(preview, capLabel, capInput, actions);
    docsGrid.appendChild(card);
  });
}

async function loadDocs() {
  const { data, error } = await supabase
    .from('project_docs')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Could not load docs:', error);
    return;
  }
  renderDocs(data);
}

async function init() {
  currentOfficer = await requireOfficer();
  if (!currentOfficer) return;

  if (!projectId) {
    showMsg(statusMsg, 'No project ID provided.', true);
    return;
  }

  const { data: project, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .single();

  if (error || !project) {
    showMsg(statusMsg, 'Could not load this project.', true);
    return;
  }

  document.getElementById('title').value = project.title || '';
  document.getElementById('committee').value = project.committee || 'Student Welfare';
  document.getElementById('status').value = project.status || 'proposal';
  document.getElementById('description').value = project.description || '';
  document.getElementById('start_date').value = project.start_date || '';
  document.getElementById('end_date').value = project.end_date || '';
  document.getElementById('project_lead').value = project.project_lead || '';
  document.getElementById('next_milestone').value = project.next_milestone || '';
  progressInput.value = project.progress ?? 0;
  document.getElementById('progress_note').value = project.progress_note || '';
  updateProgressPreview();

  summaryId.textContent = project.id.slice(0, 8).toUpperCase();
  summaryTitle.textContent = project.title;
  summaryStatus.className = getTagClass(project.status);
  summaryStatus.textContent = formatStatus(project.status);

  await loadUpdates();
  await loadDocs();
}

if (addPhotoSlotBtn && photoFileInput) {
  addPhotoSlotBtn.addEventListener('click', () => {
    if (!currentOfficer || !projectId) return;
    photoFileInput.value = '';
    photoFileInput.click();
  });

  photoFileInput.addEventListener('change', async () => {
    const file = photoFileInput.files?.[0];
    if (!file || !currentOfficer || !projectId) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      showMsg(docsStatusMsg, 'Please choose a JPEG, PNG, WebP, or GIF image.', true);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showMsg(docsStatusMsg, 'Image must be 5 MB or smaller.', true);
      return;
    }

    const ext = MIME_TO_EXT[file.type] || 'jpg';
    const path = `${projectId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    showMsg(docsStatusMsg, 'Uploading photo…');
    addPhotoSlotBtn.disabled = true;

    try {
      const { error: uploadError } = await supabase.storage
        .from('project-media')
        .upload(path, file, { upsert: false });

      if (uploadError) {
        showMsg(docsStatusMsg, uploadError.message, true);
        return;
      }

      const { data: urlData } = supabase.storage
        .from('project-media')
        .getPublicUrl(path);

      const caption = prompt('Caption shown to students (optional):') || '';
      const { error: dbError } = await supabase.from('project_docs').insert({
        project_id: projectId,
        kind: 'photo',
        label: file.name,
        caption: caption.trim() || null,
        file_url: urlData.publicUrl,
        created_by: currentOfficer.id
      });

      if (dbError) {
        showMsg(docsStatusMsg, dbError.message, true);
        return;
      }

      showMsg(docsStatusMsg, 'Photo uploaded.');
      await loadDocs();
    } finally {
      addPhotoSlotBtn.disabled = false;
    }
  });
}

progressInput.addEventListener('input', updateProgressPreview);
toggleAddUpdateBtn.addEventListener('click', () => openUpdateForm());
cancelUpdateBtn.addEventListener('click', closeUpdateForm);

saveUpdateBtn.addEventListener('click', async () => {
  const update_date = updateDateInput.value;
  const title = updateTitleInput.value.trim();
  const description = updateDescInput.value.trim();

  if (!update_date || !title || !description) {
    showMsg(updateStatusMsg, 'Please fill in date, title, and description.', true);
    return;
  }

  saveUpdateBtn.disabled = true;
  try {
    const query = editingUpdateId
      ? supabase
          .from('project_updates')
          .update({ update_date, title, description })
          .eq('id', editingUpdateId)
      : supabase
          .from('project_updates')
          .insert({
            project_id: projectId,
            update_date,
            title,
            description,
            created_by: currentOfficer.id
          });

    const { error } = await query;
    if (error) {
      showMsg(updateStatusMsg, error.message, true);
      return;
    }

    closeUpdateForm();
    await loadUpdates();
  } finally {
    saveUpdateBtn.disabled = false;
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!currentOfficer || !projectId) return;

  const title = document.getElementById('title').value.trim();
  const committee = document.getElementById('committee').value;
  const status = document.getElementById('status').value;
  const description = document.getElementById('description').value.trim();
  const start_date = document.getElementById('start_date').value;
  const end_date = document.getElementById('end_date').value || null;
  const project_lead = document.getElementById('project_lead').value.trim() || null;
  const next_milestone = document.getElementById('next_milestone').value.trim() || null;
  const progress = Math.min(100, Math.max(0, Number(progressInput.value) || 0));
  const progress_note = document.getElementById('progress_note').value.trim() || null;

  if (!title || !committee || !status || !description || !start_date) {
    showMsg(statusMsg, 'Please complete all required fields.', true);
    return;
  }
  if (end_date && end_date < start_date) {
    showMsg(statusMsg, 'End date cannot be earlier than the start date.', true);
    return;
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  try {
    const { data: saved, error } = await supabase
      .from('projects')
      .update({ title, committee, status, description, start_date, end_date, project_lead, next_milestone, progress, progress_note })
      .eq('id', projectId)
      .select('id')
      .maybeSingle();

    if (error || !saved) {
      showMsg(statusMsg, error ? error.message : 'No changes were saved. Check your officer access.', true);
      return;
    }

    summaryTitle.textContent = title;
    summaryStatus.className = getTagClass(status);
    summaryStatus.textContent = formatStatus(status);
    showMsg(statusMsg, 'Changes saved.');
  } finally {
    submitBtn.disabled = false;
  }
});

const signOutButton = document.getElementById('sign-out');
if (signOutButton) {
  signOutButton.addEventListener('click', async () => {
    await supabase.auth.signOut();
    window.location.replace('officer-login.html');
  });
}

init();
