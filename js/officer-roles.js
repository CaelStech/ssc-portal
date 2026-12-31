import { supabase } from './supabase-client.js';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const lockedPanel = document.getElementById('officers-only-panel');
const workspace = document.getElementById('roles-workspace');
const adviserNameInput = document.getElementById('adviser-name');
const adviserCaptionInput = document.getElementById('adviser-caption');
const saveAdviserBtn = document.getElementById('save-adviser-btn');
const adviserStatusMsg = document.getElementById('adviser-status-msg');
const rolesCount = document.getElementById('roles-count');
const rolesGrid = document.getElementById('roles-grid');
const rolesStatusMsg = document.getElementById('roles-status-msg');
const addRoleBtn = document.getElementById('add-role-btn');
const photoInput = document.getElementById('role-photo-input');

const modalBackdrop = document.getElementById('role-modal-backdrop');
const modalTitle = document.getElementById('role-modal-title');
const modalSub = document.getElementById('role-modal-sub');
const modalCloseBtn = document.getElementById('role-modal-close');
const modalCancelBtn = document.getElementById('role-modal-cancel');
const modalForm = document.getElementById('role-modal-form');
const modalRoleInput = document.getElementById('modal-role-title');
const modalNameInput = document.getElementById('modal-officer-name');
const modalCourseInput = document.getElementById('modal-course-year');
const modalPhotoPreview = document.getElementById('modal-photo-preview');
const modalPhotoName = document.getElementById('modal-photo-name');
const modalPhotoHint = document.getElementById('modal-photo-hint');
const modalUploadBtn = document.getElementById('modal-upload-btn');
const modalRemovePhotoBtn = document.getElementById('modal-remove-photo-btn');
const modalStatus = document.getElementById('role-modal-status');
const modalSubmitBtn = document.getElementById('role-modal-submit');

let currentOfficer = null;
let editingOfficer = null;
let pendingFile = null;
let removeExistingPhoto = false;
let quickUploadTargetId = null;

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

function setModalPreview(src, label, hint, canRemove) {
  modalPhotoPreview.replaceChildren();
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = 'Preview';
    modalPhotoPreview.appendChild(img);
  } else {
    modalPhotoPreview.textContent = 'SSC';
  }
  modalPhotoName.textContent = label;
  modalPhotoHint.textContent = hint;
  modalUploadBtn.textContent = canRemove ? 'Change photo' : 'Upload';
  modalRemovePhotoBtn.hidden = !canRemove;
}

function openModal(officer = null) {
  editingOfficer = officer;
  pendingFile = null;
  removeExistingPhoto = false;
  quickUploadTargetId = null;
  modalStatus.hidden = true;

  if (officer) {
    modalTitle.textContent = 'Edit role';
    modalSub.textContent = 'Update who appears in this role on About SSC.';
    modalSubmitBtn.textContent = 'Save changes';
    modalRoleInput.value = officer.role || '';
    modalNameInput.value = officer.full_name || '';
    modalCourseInput.value = officer.course_year || '';
    if (officer.photo_url && isSafeHttpsUrl(officer.photo_url)) {
      setModalPreview(officer.photo_url, 'Current photo', 'Ready to keep or replace.', true);
    } else {
      setModalPreview(null, 'No photo selected', 'A fallback avatar is used if no photo is added.', false);
    }
  } else {
    modalTitle.textContent = 'Add role';
    modalSub.textContent = 'Create a role and choose who will appear on About SSC.';
    modalSubmitBtn.textContent = 'Add role';
    modalForm.reset();
    setModalPreview(null, 'No photo selected', 'A fallback avatar is used if no photo is added.', false);
  }

  modalBackdrop.hidden = false;
  modalRoleInput.focus();
}

function closeModal() {
  modalBackdrop.hidden = true;
  editingOfficer = null;
  pendingFile = null;
  removeExistingPhoto = false;
}

async function checkOfficer() {
  lockedPanel.hidden = true;
  workspace.hidden = true;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    lockedPanel.hidden = false;
    return null;
  }
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .single();
  if (error || profile?.role !== 'officer') {
    lockedPanel.hidden = false;
    return null;
  }
  lockedPanel.hidden = true;
  workspace.hidden = false;
  return session.user;
}

async function loadAdviser() {
  const { data, error } = await supabase
    .from('council_adviser')
    .select('name, caption')
    .eq('id', 1)
    .single();
  if (error || !data) return;
  adviserNameInput.value = data.name || '';
  adviserCaptionInput.value = data.caption || '';
}

function renderOfficers(officers) {
  rolesGrid.replaceChildren();
  const list = officers || [];
  rolesCount.textContent = `${list.length} role${list.length === 1 ? '' : 's'} listed on About SSC · Academic Year 2026–2027`;

  if (list.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'field-hint';
    empty.textContent = 'No officers listed yet. Click "+ Add Role" to add one.';
    rolesGrid.appendChild(empty);
    return;
  }

  list.forEach((officer) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.style.padding = '1.25rem';
    card.style.display = 'grid';
    card.style.gap = '1rem';

    const top = document.createElement('div');
    top.style.display = 'flex';
    top.style.alignItems = 'center';
    top.style.gap = '0.9rem';

    const avatar = document.createElement('div');
    avatar.style.width = '48px';
    avatar.style.height = '48px';
    avatar.style.borderRadius = '50%';
    avatar.style.background = '#f6eaea';
    avatar.style.overflow = 'hidden';
    avatar.style.flexShrink = '0';
    avatar.style.display = 'grid';
    avatar.style.placeItems = 'center';
    if (officer.photo_url && isSafeHttpsUrl(officer.photo_url)) {
      const img = document.createElement('img');
      img.src = officer.photo_url;
      img.alt = officer.full_name;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      avatar.appendChild(img);
    } else {
      avatar.style.color = 'var(--red)';
      avatar.style.fontWeight = '600';
      avatar.textContent = (officer.full_name || 'S').charAt(0).toUpperCase();
    }

    const info = document.createElement('div');
    const roleEl = document.createElement('p');
    roleEl.className = 'eyebrow eyebrow--red';
    roleEl.textContent = officer.role;
    const nameEl = document.createElement('h3');
    nameEl.textContent = officer.full_name;
    const courseEl = document.createElement('p');
    courseEl.className = 'field-hint';
    courseEl.textContent = officer.course_year;
    info.append(roleEl, nameEl, courseEl);

    top.append(avatar, info);

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.justifyContent = 'space-between';
    actions.style.gap = '0.5rem';
    actions.style.borderTop = '1px solid var(--line)';
    actions.style.paddingTop = '0.75rem';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'cancel-link';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openModal(officer));

    const photoBtn = document.createElement('button');
    photoBtn.type = 'button';
    photoBtn.className = 'cancel-link';
    photoBtn.textContent = officer.photo_url ? 'Change photo' : 'Add photo';
    photoBtn.addEventListener('click', () => {
      quickUploadTargetId = officer.id;
      photoInput.value = '';
      photoInput.click();
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cancel-link';
    removeBtn.style.color = 'var(--red)';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', async () => {
      if (!window.confirm(`Remove ${officer.full_name} (${officer.role})?`)) return;
      const { data: deleted, error } = await supabase
        .from('council_officers')
        .delete()
        .eq('id', officer.id)
        .select('id')
        .maybeSingle();
      if (error || !deleted) {
        showMsg(rolesStatusMsg, error ? error.message : 'Officer was not removed. Check your officer access.', true);
        return;
      }
      showMsg(rolesStatusMsg, 'Officer removed.');
      await loadOfficers();
    });

    actions.append(editBtn, photoBtn, removeBtn);
    card.append(top, actions);
    rolesGrid.appendChild(card);
  });
}

async function loadOfficers() {
  const { data, error } = await supabase
    .from('council_officers')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) {
    showMsg(rolesStatusMsg, `Could not load officers: ${error.message}`, true);
    return;
  }
  renderOfficers(data);
}

async function uploadOfficerPhoto(officerId, file) {
  const ext = MIME_TO_EXT[file.type] || 'jpg';
  const path = `officers/${officerId}-${Date.now()}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from('project-media')
    .upload(path, file, { upsert: false, contentType: file.type });
  if (uploadError) throw uploadError;
  return supabase.storage.from('project-media').getPublicUrl(path).data.publicUrl;
}

saveAdviserBtn.addEventListener('click', async () => {
  const name = adviserNameInput.value.trim();
  const caption = adviserCaptionInput.value.trim();
  if (!name || !caption) {
    showMsg(adviserStatusMsg, 'Please enter both name and caption.', true);
    return;
  }
  saveAdviserBtn.disabled = true;
  try {
    const { data: saved, error } = await supabase
      .from('council_adviser')
      .upsert({ id: 1, name, caption, updated_by: currentOfficer.id, updated_at: new Date().toISOString() })
      .select('id')
      .maybeSingle();
    if (error || !saved) {
      showMsg(adviserStatusMsg, error ? error.message : 'Adviser was not saved. Check your officer access.', true);
      return;
    }
    showMsg(adviserStatusMsg, 'Adviser saved.');
  } finally {
    saveAdviserBtn.disabled = false;
  }
});

addRoleBtn.addEventListener('click', () => openModal(null));
modalCloseBtn.addEventListener('click', closeModal);
modalCancelBtn.addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeModal();
});

modalUploadBtn.addEventListener('click', () => {
  quickUploadTargetId = null;
  photoInput.value = '';
  photoInput.click();
});

modalRemovePhotoBtn.addEventListener('click', () => {
  pendingFile = null;
  removeExistingPhoto = true;
  setModalPreview(null, 'No photo selected', 'A fallback avatar is used if no photo is added.', false);
});

photoInput.addEventListener('change', async () => {
  const file = photoInput.files?.[0];
  if (!file) return;
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    const target = quickUploadTargetId ? rolesStatusMsg : modalStatus;
    showMsg(target, 'Please choose a JPEG, PNG, WebP, or GIF image.', true);
    return;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    const target = quickUploadTargetId ? rolesStatusMsg : modalStatus;
    showMsg(target, 'Image must be 5 MB or smaller.', true);
    return;
  }

  if (quickUploadTargetId) {
    try {
      showMsg(rolesStatusMsg, 'Uploading photo…');
      const photo_url = await uploadOfficerPhoto(quickUploadTargetId, file);
      const { error } = await supabase
        .from('council_officers')
        .update({ photo_url })
        .eq('id', quickUploadTargetId);
      if (error) throw error;
      showMsg(rolesStatusMsg, 'Photo updated.');
      await loadOfficers();
    } catch (err) {
      showMsg(rolesStatusMsg, err.message, true);
    }
    quickUploadTargetId = null;
    return;
  }

  pendingFile = file;
  removeExistingPhoto = false;
  setModalPreview(URL.createObjectURL(file), file.name, 'Ready to upload when you save.', true);
});

modalForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentOfficer) return;

  const role = modalRoleInput.value.trim();
  const full_name = modalNameInput.value.trim();
  const course_year = modalCourseInput.value.trim();
  if (!role || !full_name || !course_year) {
    showMsg(modalStatus, 'Please fill in all required fields.', true);
    return;
  }

  modalSubmitBtn.disabled = true;
  modalStatus.hidden = true;

  try {
    if (editingOfficer) {
      let photo_url = removeExistingPhoto ? null : editingOfficer.photo_url;
      if (pendingFile) photo_url = await uploadOfficerPhoto(editingOfficer.id, pendingFile);
      const { error } = await supabase
        .from('council_officers')
        .update({ role, full_name, course_year, photo_url })
        .eq('id', editingOfficer.id);
      if (error) throw error;
      showMsg(rolesStatusMsg, 'Officer updated.');
    } else {
      const { data: created, error } = await supabase
        .from('council_officers')
        .insert({ role, full_name, course_year, created_by: currentOfficer.id })
        .select('id')
        .single();
      if (error || !created) throw error || new Error('Could not create role.');
      if (pendingFile) {
        const photo_url = await uploadOfficerPhoto(created.id, pendingFile);
        const { error: photoError } = await supabase
          .from('council_officers')
          .update({ photo_url })
          .eq('id', created.id)
          .select('id')
          .maybeSingle();
        if (photoError) {
          throw new Error(`Role added, but saving the photo link failed: ${photoError.message}`);
        }
      }
      showMsg(rolesStatusMsg, 'Role added.');
    }

    closeModal();
    await loadOfficers();
  } catch (err) {
    showMsg(modalStatus, err.message, true);
  } finally {
    modalSubmitBtn.disabled = false;
  }
});

const signOutButton = document.getElementById('sign-out');
if (signOutButton) {
  signOutButton.addEventListener('click', async () => {
    await supabase.auth.signOut();
    window.location.replace('officer-login.html');
  });
}

checkOfficer().then(async (user) => {
  if (!user) return;
  currentOfficer = user;
  await loadAdviser();
  await loadOfficers();
});
