import { supabase } from './supabase-client.js';

const list = document.querySelector('#suggestion-list');
const statusMessage = document.querySelector('#suggestion-status');
const paginationInfo = document.querySelector('#suggestion-pagination-info');
const searchInput = document.querySelector('#suggestion-search');
const statusTabs = [...document.querySelectorAll('.tab[data-status]')];
const previousButton = document.querySelector('#suggestion-previous');
const nextButton = document.querySelector('#suggestion-next');
const pageSize = 10;

let suggestions = [];
let currentStatus = 'all';
let currentPage = 0;
const expandedIds = new Set();

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle('admin-status--error', isError);
}

function formatDateTime(value) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

function createTextElement(tagName, className, value) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = value || '';
  return element;
}

function createButton(label, className, action, id) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.dataset.action = action;
  if (id) button.dataset.id = id;
  return button;
}

function getVisibleSuggestions() {
  const search = searchInput.value.trim().toLocaleLowerCase();

  return suggestions.filter((suggestion) => {
    const matchesStatus = currentStatus === 'all' || suggestion.status === currentStatus;
    const searchableText = `${suggestion.name || ''} ${suggestion.email || ''} ${suggestion.title || ''} ${suggestion.category || ''} ${suggestion.message || ''}`
      .toLocaleLowerCase();

    return matchesStatus && searchableText.includes(search);
  });
}

function createSuggestionCard(suggestion) {
  const isNew = suggestion.status !== 'reviewed';
  const card = document.createElement('article');
  card.className = `suggestion-card ${isNew ? 'is-new' : 'is-reviewed'}`;
  card.dataset.id = suggestion.id;

  const identity = document.createElement('div');
  identity.append(
    createTextElement('h2', 'suggestion-name', suggestion.name),
    createTextElement('p', 'suggestion-email', suggestion.email)
  );

  const meta = document.createElement('div');
  meta.className = 'suggestion-meta';
  meta.append(
    createTextElement(
      'span',
      `suggestion-chip suggestion-chip--${isNew ? 'new' : 'reviewed'}`,
      isNew ? 'New' : 'Reviewed'
    ),
    createTextElement('p', 'suggestion-date', formatDateTime(suggestion.created_at))
  );

  const head = document.createElement('div');
  head.className = 'suggestion-head';
  head.append(identity, meta);

  const message = createTextElement('p', 'suggestion-message is-collapsed', suggestion.message);

  const metaDetails = [];
  if (suggestion.category) {
    metaDetails.push(createTextElement('span', 'tag', suggestion.category));
  }
  if (suggestion.title) {
    metaDetails.push(createTextElement('strong', 'suggestion-title', suggestion.title));
  }
  const topicRow = metaDetails.length > 0 ? document.createElement('div') : null;
  if (topicRow) {
    topicRow.style.display = 'flex';
    topicRow.style.flexWrap = 'wrap';
    topicRow.style.alignItems = 'center';
    topicRow.style.gap = '0.5rem';
    topicRow.style.marginBottom = '0.5rem';
    topicRow.append(...metaDetails);
  }

  const deleteButton = createButton('Delete', 'suggestion-link', 'delete', suggestion.id);
  deleteButton.style.color = 'var(--red)';

  const foot = document.createElement('div');
  foot.className = 'suggestion-foot';
  foot.append(
    createButton('Read more', 'suggestion-link', 'toggle', suggestion.id),
    isNew
      ? createButton('Mark as reviewed', 'suggestion-primary', 'review', suggestion.id)
      : createButton('Mark as new', 'suggestion-link', 'unreview', suggestion.id),
    deleteButton
  );

  if (topicRow) {
    card.append(head, topicRow, message, foot);
  } else {
    card.append(head, message, foot);
  }
  return card;
}

function createEmptyState(title, text, withClearButton) {
  const box = document.createElement('div');
  box.className = 'suggestion-empty';
  box.append(createTextElement('h2', '', title), createTextElement('p', '', text));
  if (withClearButton) {
    box.append(createButton('Clear search', 'btn-outline', 'clear-search'));
  }
  return box;
}

// Show "Read more" only when the message is really cut off.
function refreshToggles() {
  list.querySelectorAll('.suggestion-card').forEach((card) => {
    const message = card.querySelector('.suggestion-message');
    const toggle = card.querySelector('[data-action="toggle"]');
    if (!message || !toggle) return;

    const expanded = expandedIds.has(card.dataset.id);
    message.classList.toggle('is-collapsed', !expanded);
    toggle.textContent = expanded ? 'Show less' : 'Read more';
    toggle.hidden = !expanded && message.scrollHeight <= message.clientHeight + 1;
  });
}

function render() {
  const visibleSuggestions = getVisibleSuggestions();
  const pageCount = Math.ceil(visibleSuggestions.length / pageSize);
  currentPage = Math.min(currentPage, Math.max(pageCount - 1, 0));
  const start = currentPage * pageSize;
  const pageSuggestions = visibleSuggestions.slice(start, start + pageSize);

  list.replaceChildren();
  if (pageSuggestions.length === 0) {
    const search = searchInput.value.trim();
    if (suggestions.length === 0) {
      list.appendChild(createEmptyState('No suggestions yet', 'Suggestions from signed-in students will appear here.', false));
    } else {
      list.appendChild(createEmptyState(
        'No suggestions match',
        search
          ? `No suggestions match “${search}”. Try a different search or filter.`
          : 'No suggestions in this filter yet.',
        Boolean(search)
      ));
    }
  } else {
    pageSuggestions.forEach((suggestion) => list.appendChild(createSuggestionCard(suggestion)));
  }

  statusTabs.forEach((tab) => {
    const tabStatus = tab.dataset.status;
    const count = tabStatus === 'all'
      ? suggestions.length
      : suggestions.filter((suggestion) => suggestion.status === tabStatus).length;
    const label = tabStatus[0].toUpperCase() + tabStatus.slice(1);
    tab.textContent = `${label} (${count})`;
  });

  if (visibleSuggestions.length === 0) {
    paginationInfo.textContent = 'Showing 0 suggestions';
  } else {
    paginationInfo.textContent =
      `Showing ${start + 1}–${Math.min(start + pageSize, visibleSuggestions.length)} of ${visibleSuggestions.length} suggestions`;
  }

  previousButton.disabled = currentPage === 0;
  nextButton.disabled = currentPage >= pageCount - 1;

  refreshToggles();
}

function showLoadError(message) {
  showStatus(`Could not load suggestions: ${message}`, true);
  list.replaceChildren();
  const box = createEmptyState('Could not load suggestions', 'Check your connection and try again.', false);
  box.classList.add('suggestion-empty--error');
  box.append(createButton('Try again', 'btn-outline', 'retry'));
  list.appendChild(box);
  previousButton.disabled = true;
  nextButton.disabled = true;
}

async function loadSuggestions() {
  showStatus('Loading suggestions…');

  try {
    const { data, error } = await supabase
      .from('suggestions')
      .select('id, name, email, title, category, message, status, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      showLoadError(error.message);
      return;
    }

    suggestions = data || [];
    showStatus('');
    render();
  } catch (error) {
    showLoadError(error.message);
  }
}

async function updateSuggestionStatus(id, nextStatus, button) {
  const suggestion = suggestions.find((item) => String(item.id) === id);
  if (!suggestion) {
    showStatus('This suggestion is no longer available. Reload the page and try again.', true);
    return;
  }

  button.disabled = true;
  try {
    const { data, error } = await supabase
      .from('suggestions')
      .update({ status: nextStatus })
      .eq('id', suggestion.id)
      .select('id')
      .maybeSingle();

    if (error || !data) {
      button.disabled = false;
      showStatus(
        error
          ? `Unable to update suggestion: ${error.message}`
          : 'No suggestion was updated. Check your officer access and try again.',
        true
      );
      return;
    }

    suggestion.status = nextStatus;
    showStatus(nextStatus === 'reviewed' ? 'Marked as reviewed.' : 'Marked as new.');
    render();
  } catch (error) {
    button.disabled = false;
    showStatus(`Unable to update suggestion: ${error.message}`, true);
  }
}

async function deleteSuggestion(id, button) {
  const suggestion = suggestions.find((item) => String(item.id) === id);
  if (!suggestion) {
    showStatus('This suggestion is no longer available. Reload the page and try again.', true);
    return;
  }

  if (!window.confirm('Delete this suggestion permanently?')) {
    return;
  }

  button.disabled = true;
  try {
    const { data, error } = await supabase
      .from('suggestions')
      .delete()
      .eq('id', suggestion.id)
      .select('id')
      .maybeSingle();

    if (error || !data) {
      button.disabled = false;
      showStatus(
        error
          ? `Unable to delete suggestion: ${error.message}`
          : 'No suggestion was deleted. Check that officers have DELETE permission on suggestions in Supabase.',
        true
      );
      return;
    }

    suggestions = suggestions.filter((item) => item.id !== suggestion.id);
    expandedIds.delete(id);
    showStatus('Suggestion deleted.');
    render();
  } catch (error) {
    button.disabled = false;
    showStatus(`Unable to delete suggestion: ${error.message}`, true);
  }
}

statusTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    currentStatus = tab.dataset.status;
    currentPage = 0;
    statusTabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    render();
  });
});

searchInput.addEventListener('input', () => {
  currentPage = 0;
  render();
});

previousButton.addEventListener('click', () => {
  currentPage -= 1;
  render();
});

nextButton.addEventListener('click', () => {
  currentPage += 1;
  render();
});

list.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === 'clear-search') {
    searchInput.value = '';
    currentPage = 0;
    render();
    return;
  }

  if (action === 'retry') {
    await loadSuggestions();
    return;
  }

  if (action === 'toggle') {
    if (expandedIds.has(id)) {
      expandedIds.delete(id);
    } else {
      expandedIds.add(id);
    }
    refreshToggles();
    return;
  }

  if (action === 'review' || action === 'unreview') {
    await updateSuggestionStatus(id, action === 'review' ? 'reviewed' : 'new', button);
    return;
  }

  if (action === 'delete') {
    await deleteSuggestion(id, button);
  }
});

window.addEventListener('resize', refreshToggles);

loadSuggestions();