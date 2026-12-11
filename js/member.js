document.addEventListener('DOMContentLoaded', () => {
  const api = window.splashesApi;
  const byId = (id) => document.getElementById(id);
  const value = (id) => byId(id).value.trim();
  const show = (id, message, success = false) => {
    const element = byId(id);
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('text-success', success);
    element.classList.toggle('text-danger', !success);
  };
  const textNode = (tag, text, className = '') => {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
  };

  byId('signupForm')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (value('signupPassword') !== value('signupConfirm')) return show('signupMessage', 'Passwords do not match.');
    try {
      await api('/api/auth/signup', { method: 'POST', body: JSON.stringify({ name: value('signupName'), email: value('signupEmail'), password: value('signupPassword') }) });
      location.href = 'dashboard.html';
    } catch (error) { show('signupMessage', error.message); }
  });

  byId('loginForm')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: value('loginEmail'), password: value('loginPassword') }) });
      location.href = 'dashboard.html';
    } catch (error) { show('loginMessage', error.message); }
  });

  byId('logoutButton')?.addEventListener('click', async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); location.href = 'index.html'; }
    catch (error) { show('accountGreeting', error.message); }
  });

  if (byId('postsList')) loadPosts();
  if (byId('registrationForm')) loadRegistration();
  if (byId('myRegistrations')) loadDashboard();

  async function loadPosts() {
    const list = byId('postsList');
    try {
      const { posts } = await api('/api/posts');
      list.replaceChildren();
      if (!posts.length) return list.append(textNode('p', 'Swim tips are coming soon.', 'col-12'));
      posts.forEach((post) => {
        const card = document.createElement('article');
        card.className = 'post-card p-4';
        card.append(textNode('h2', post.title, 'h4'), textNode('p', post.excerpt), textNode('p', post.body, 'post-body'));
        const col = document.createElement('div');
        col.className = 'col-lg-6 mb-4';
        col.append(card);
        list.append(col);
      });
    } catch (error) { list.replaceChildren(textNode('p', error.message, 'col-12 text-danger')); }
  }

  async function loadRegistration() {
    const eventSelect = byId('eventId');
    let isMember = false;
    try {
      const [{ user }, { events }] = await Promise.all([api('/api/me'), api('/api/events')]);
      isMember = Boolean(user);
      if (user) show('registrationMessage', 'You are logged in. Your request will be saved to your account.', true);
      events.forEach((event) => {
        const option = document.createElement('option');
        option.value = event._id;
        const eventName = event.eventName || event.title || event.eventCode || 'Event';
        option.textContent = event.eventCode ? `${eventName} (${event.eventCode})` : eventName;
        eventSelect.append(option);
      });
      const requested = new URLSearchParams(location.search).get('event');
      if (requested) eventSelect.value = requested;
    } catch (error) { show('registrationMessage', 'Events are unavailable. Please try again later.'); }
    byId('registrationForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
      }
      const interest = document.querySelector('input[name="interest"]:checked')?.nextElementSibling?.textContent.trim();
      const data = {
        firstName: value('firstName'), lastName: value('lastName'), age: Number(value('age')),
        level: value('level'), eventId: value('eventId'), interest, startDate: value('startDate'),
        email: value('regEmail'), phone: value('regPhone'), coupon: value('couponCode'), waiver: byId('waiver').checked
      };
      try {
        await api('/api/registrations', { method: 'POST', body: JSON.stringify(data) });
        if (!isMember) byId('registrationSuccess').textContent = 'Your guest request was saved. Guest requests do not appear in My account.';
        byId('registrationSuccess').classList.remove('d-none');
        show('registrationMessage', 'Your request has been received.', true);
        form.reset();
        form.classList.remove('was-validated');
      } catch (error) { show('registrationMessage', error.message); }
    });
  }

  async function loadDashboard() {
    try {
      const { user } = await api('/api/me');
      if (!user) { location.href = 'login.html'; return; }
      byId('accountGreeting').textContent = `Hello, ${user.name}.`;
      await renderRegistrations();
      if (user.role === 'admin') {
        byId('adminArea').hidden = false;
        setupAdmin();
        await Promise.all([renderAdminPosts(), renderAdminEvents()]);
      }
    } catch (error) { show('accountGreeting', error.message); }
  }

  async function renderRegistrations() {
    const list = byId('myRegistrations');
    const { registrations, programRequests = [] } = await api('/api/registrations/mine');
    list.replaceChildren();
    if (!registrations.length && !programRequests.length) return list.append(textNode('p', 'You have no event requests yet.'));
    registrations.forEach((item) => {
      const eventName = item.event?.title || 'Event removed';
      list.append(textNode('p', `${eventName} — ${item.firstName} ${item.lastName} (${item.level})`));
    });
    programRequests.forEach((item) => {
      list.append(textNode('p', `${item.eventName} — ${item.firstName} ${item.lastName} (${item.level})`));
    });
  }

  let posts = [];
  let events = [];
  async function renderAdminPosts() {
    posts = (await api('/api/posts')).posts;
    const list = byId('adminPosts');
    list.replaceChildren();
    posts.forEach((post) => list.append(adminRow(post.title, post._id, 'post')));
  }
  async function renderAdminEvents() {
    events = (await api('/api/events')).events;
    const list = byId('adminEvents');
    list.replaceChildren();
    events.forEach((event) => list.append(adminRow(event.title, event._id, 'event')));
  }
  function adminRow(title, id, kind) {
    const row = document.createElement('div');
    row.className = 'admin-row';
    row.append(textNode('span', title));
    for (const action of ['Edit', 'Delete']) {
      const button = textNode('button', action, 'btn btn-sm btn-link');
      button.type = 'button';
      button.dataset.action = action.toLowerCase();
      button.dataset.id = id;
      button.dataset.kind = kind;
      row.append(button);
    }
    return row;
  }
  function setupAdmin() {
    byId('clearPost').addEventListener('click', () => { byId('postForm').reset(); byId('postEditId').value = ''; });
    byId('clearEvent').addEventListener('click', () => { byId('eventForm').reset(); byId('eventEditId').value = ''; });
    byId('postForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const id = value('postEditId');
      const data = { title: value('postTitle'), excerpt: value('postExcerpt'), body: value('postBody') };
      try {
        await api(id ? `/api/posts/${id}` : '/api/posts', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(data) });
        byId('clearPost').click();
        show('postMessage', 'Swim tip saved.', true);
        await renderAdminPosts();
      } catch (error) { show('postMessage', error.message); }
    });
    byId('eventForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const id = value('eventEditId');
      const data = { title: value('adminEventTitle'), date: value('adminEventDate'), location: value('adminEventLocation'), level: value('adminEventLevel'), capacity: Number(value('adminEventCapacity')), description: value('adminEventDescription') };
      try {
        await api(id ? `/api/events/${id}` : '/api/events', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(data) });
        byId('clearEvent').click();
        show('eventMessage', 'Event saved.', true);
        await renderAdminEvents();
      } catch (error) { show('eventMessage', error.message); }
    });
    byId('adminArea').addEventListener('click', async (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const { action, id, kind } = button.dataset;
      if (action === 'edit') {
        const item = (kind === 'post' ? posts : events).find((entry) => entry._id === id);
        if (!item) return;
        if (kind === 'post') {
          byId('postEditId').value = id;
          byId('postTitle').value = item.title;
          byId('postExcerpt').value = item.excerpt;
          byId('postBody').value = item.body;
          byId('postTitle').focus();
        } else {
          byId('eventEditId').value = id;
          byId('adminEventTitle').value = item.title;
          byId('adminEventDate').value = item.date.slice(0, 10);
          byId('adminEventLocation').value = item.location;
          byId('adminEventLevel').value = item.level;
          byId('adminEventCapacity').value = item.capacity;
          byId('adminEventDescription').value = item.description;
          byId('adminEventTitle').focus();
        }
        return;
      }
      if (!confirm(`Delete this ${kind}?`)) return;
      try {
        await api(`/api/${kind === 'post' ? 'posts' : 'events'}/${id}`, { method: 'DELETE' });
        await (kind === 'post' ? renderAdminPosts() : renderAdminEvents());
      } catch (error) { show(kind === 'post' ? 'postMessage' : 'eventMessage', error.message); }
    });
  }
});
