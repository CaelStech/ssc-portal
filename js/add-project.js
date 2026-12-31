import { supabase } from './supabase-client.js';

const form = document.querySelector('#project-form');
const status = document.querySelector('#project-status-msg');
const progressInput = document.querySelector('#progress');
const progressBar = document.querySelector('#progress-preview-bar');
const progressLabel = document.querySelector('#progress-preview-label');
const progressWrap = document.querySelector('#progress-preview');

const toggleAddUpdateBtn = document.querySelector('#toggle-add-update');
const addUpdatePanel = document.querySelector('#add-update-panel');
const updateDateInput = document.querySelector('#update_date');
const updateTitleInput = document.querySelector('#update_title');
const updateDescInput = document.querySelector('#update_description');
const saveUpdateBtn = document.querySelector('#save-update-btn');
const cancelUpdateBtn = document.querySelector('#cancel-update-btn');
const updateStatusMsg = document.querySelector('#update-status-msg');
const updatesList = document.querySelector('#updates-list');

const addPhotoSlotBtn = document.querySelector('#add-photo-slot-btn');
const photoFileInput = document.querySelector('#photo-file-input');
const docsGrid = document.querySelector('#docs-grid');

const pendingUpdates = [];
const pendingDocs = [];

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function showStatus(message, isError = false) {
  if (!status) return;
  status.hidden = false;
  status.textContent = message;
  status.style.color = isError ? 'var(--red)' : 'var(--muted)';
}

function updateProgressPreview() {
  if (!progressInput || !progressBar || !progressLabel || !progressWrap) return;
  const val = Math.min(100, Math.max(0, Number(progressInput.value) || 0));
  progressBar.style.width = `${val}%`;
  progressLabel.textContent = `${val}%`;
  progressWrap.setAttribute('aria-valuenow', val);
}

function renderPendingUpdates() {
  if (!updatesList) return;
  updatesList.replaceChildren();
  if (pendingUpdates.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'field-hint';
    empty.textContent = 'No updates queued yet.';
    updatesList.appendChild(empty);
    return;
  }

  pendingUpdates.forEach((u, index) => {
    const item = document.createElement('article');
    item.className = 'card';
    item.style.padding = '1rem';

    const head = document.createElement('div');
    head.style.display = 'flex';
    head.style.justifyContent = 'space-between';
    head.style.gap = '1rem';

    const meta = document.createElement('div');
    const time = document.createElement('time');
    time.className = 'field-hint';
    time.textContent = u.update_date;
    const title = document.createElement('h4');
    title.textContent = u.title;
    const desc = document.createElement('p');
    desc.textContent = u.description;
    meta.append(time, title, desc);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cancel-link';
    removeBtn.style.color = 'var(--red)';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', () => {
      pendingUpdates.splice(index, 1);
      renderPendingUpdates();
    });

    head.append(meta, removeBtn);
    item.appendChild(head);
    updatesList.appendChild(item);
  });
}

function renderPendingDocs() {
  if (!docsGrid) return;
  docsGrid.replaceChildren();
  if (pendingDocs.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'field-hint';
    empty.textContent = 'No documentation photos queued yet.';
    docsGrid.appendChild(empty);
    return;
  }

  pendingDocs.forEach((doc, index) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.style.padding = '1rem';

    const preview = document.createElement('div');
    preview.className = 'portrait portrait--photo';
    preview.style.marginBottom = '0.75rem';
    if (doc.previewUrl) {
      const img = document.createElement('img');
      img.src = doc.previewUrl;
      img.alt = doc.caption || doc.label;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      preview.appendChild(img);
    } else {
      const p1 = document.createElement('p');
      p1.className = 'portrait-label';
      p1.textContent = doc.label;
      const p2 = document.createElement('p');
      p2.className = 'portrait-note';
      p2.textContent = 'Photo slot queued';
      preview.append(p1, p2);
    }

    const cap = document.createElement('p');
    cap.className = 'field-hint';
    cap.textContent = doc.caption || 'No caption';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cancel-link';
    removeBtn.style.color = 'var(--red)';
    removeBtn.textContent = 'Remove slot';
    removeBtn.addEventListener('click', () => {
      if (doc.previewUrl) URL.revokeObjectURL(doc.previewUrl);
      pendingDocs.splice(index, 1);
      renderPendingDocs();
    });

    card.append(preview, cap, removeBtn);
    docsGrid.appendChild(card);
  });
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

if (progressInput) {
  progressInput.addEventListener('input', updateProgressPreview);
  updateProgressPreview();
}

if (toggleAddUpdateBtn && addUpdatePanel) {
  toggleAddUpdateBtn.addEventListener('click', () => {
    updateDateInput.value = new Date().toISOString().slice(0, 10);
    updateTitleInput.value = '';
    updateDescInput.value = '';
    updateStatusMsg.hidden = true;
    addUpdatePanel.hidden = false;
    updateTitleInput.focus();
  });
}

if (cancelUpdateBtn && addUpdatePanel) {
  cancelUpdateBtn.addEventListener('click', () => {
    addUpdatePanel.hidden = true;
    updateStatusMsg.hidden = true;
  });
}

if (saveUpdateBtn) {
  saveUpdateBtn.addEventListener('click', () => {
    const update_date = updateDateInput.value;
    const title = updateTitleInput.value.trim();
    const description = updateDescInput.value.trim();

    if (!update_date || !title || !description) {
      updateStatusMsg.hidden = false;
      updateStatusMsg.textContent = 'Please fill in date, title, and description.';
      updateStatusMsg.style.color = 'var(--red)';
      return;
    }

    pendingUpdates.unshift({ update_date, title, description });
    addUpdatePanel.hidden = true;
    renderPendingUpdates();
  });
}

if (addPhotoSlotBtn && photoFileInput) {
  addPhotoSlotBtn.addEventListener('click', () => {
    photoFileInput.value = '';
    photoFileInput.click();
  });

  photoFileInput.addEventListener('change', () => {
    const file = photoFileInput.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      showStatus('Please choose a JPEG, PNG, WebP, or GIF image.', true);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showStatus('Image must be 5 MB or smaller.', true);
      return;
    }
    const caption = prompt('Caption shown to students (optional):') || '';
    pendingDocs.push({
      kind: 'photo',
      label: file.name,
      caption: caption.trim() || null,
      file,
      previewUrl: URL.createObjectURL(file)
    });
    renderPendingDocs();
  });
}

if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const officer = await requireOfficer();
    if (!officer) return;

    const title = document.querySelector('#title').value.trim();
    const committee = document.querySelector('#committee').value;
    const projectStatus = document.querySelector('#status').value;
    const description = document.querySelector('#description').value.trim();
    const start_date = document.querySelector('#start_date').value;
    const end_date = document.querySelector('#end_date').value || null;
    const project_lead = document.querySelector('#project_lead').value.trim() || null;
    const next_milestone = document.querySelector('#next_milestone').value.trim() || null;
    const progress = Math.min(100, Math.max(0, Number(progressInput.value || 0)));
    const progress_note = document.querySelector('#progress_note').value.trim() || null;

    if (!title || !committee || !projectStatus || !description || !start_date) {
      showStatus('Please complete all required fields.', true);
      return;
    }

    if (end_date && end_date < start_date) {
      showStatus('End date cannot be earlier than the start date.', true);
      return;
    }

    const submitButtons = [...form.querySelectorAll('button[type="submit"]')];
    submitButtons.forEach((button) => { button.disabled = true; });

    try {
      const { data: created, error } = await supabase
        .from('projects')
        .insert({
          title,
          committee,
          status: projectStatus,
          description,
          start_date,
          end_date,
          project_lead,
          next_milestone,
          progress,
          progress_note,
          created_by: officer.id
        })
        .select('id')
        .single();

      if (error || !created) {
        showStatus(error ? error.message : 'Unable to save project.', true);
        return;
      }

      if (pendingUpdates.length > 0) {
        const { error: updatesError } = await supabase.from('project_updates').insert(
          pendingUpdates.map((u) => ({
            ...u,
            project_id: created.id,
            created_by: officer.id
          }))
        );
        if (updatesError) {
          showStatus(`Project saved, but updates failed: ${updatesError.message}`, true);
          return;
        }
      }

      if (pendingDocs.length > 0) {
        const docsToInsert = [];
        const uploadedPaths = [];
        for (const doc of pendingDocs) {
          let file_url = null;
          if (doc.file) {
            const ext = MIME_TO_EXT[doc.file.type] || 'jpg';
            const path = `${created.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
            const { error: uploadError } = await supabase.storage
              .from('project-media')
              .upload(path, doc.file, { upsert: false, contentType: doc.file.type });
            if (uploadError) {
              if (uploadedPaths.length > 0) {
                await supabase.storage.from('project-media').remove(uploadedPaths);
              }
              showStatus(`Project saved, but photo upload failed: ${uploadError.message}`, true);
              return;
            }
            uploadedPaths.push(path);
            file_url = supabase.storage.from('project-media').getPublicUrl(path).data.publicUrl;
          }
          docsToInsert.push({
            project_id: created.id,
            kind: doc.kind,
            label: doc.label,
            caption: doc.caption,
            file_url,
            created_by: officer.id
          });
        }
        const { error: docsError } = await supabase.from('project_docs').insert(docsToInsert);
        if (docsError) {
          if (uploadedPaths.length > 0) {
            await supabase.storage.from('project-media').remove(uploadedPaths);
          }
          showStatus(`Project saved, but documentation slots failed: ${docsError.message}`, true);
          return;
        }
      }

      showStatus('Project saved successfully.');
      form.reset();
      pendingUpdates.length = 0;
      pendingDocs.length = 0;
      renderPendingUpdates();
      renderPendingDocs();
      progressInput.value = 0;
      updateProgressPreview();
      setTimeout(() => {
        window.location.href = 'officer-projects.html';
      }, 1000);
    } catch (error) {
      showStatus(`Unable to save project: ${error.message}`, true);
    } finally {
      submitButtons.forEach((button) => { button.disabled = false; });
    }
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
