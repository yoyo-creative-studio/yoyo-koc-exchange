(function () {
  'use strict';
  var YEAR = 2026;
  var candidates = [];
  var state = { community_heart: [], community_choice: [] };
  var saved = { community_heart: [], community_choice: [] };
  var reservationSaved = false;

  function apiUrl(name) { return SUPABASE_URL + '/functions/v1/' + name; }
  async function request(name, action, extra) {
    var response = await fetchWithTimeout(apiUrl(name), {
      method: 'POST',
      body: JSON.stringify({ action: action, data: Object.assign({ project_key: PROJECT_KEY, year: YEAR }, extra || {}) })
    }, 20000);
    var result = await response.json().catch(function () { return {}; });
    if (!response.ok || !result.ok) throw new Error(result.error || 'This feature is temporarily unavailable');
    return result;
  }

  function injectUi() {
    if (document.getElementById('creator-tab-annual-voting') || document.getElementById('annual-vote-dashboard-banner')) return;
    var milestone = document.querySelector('#step-dashboard .community-milestone');
    if (milestone && !document.getElementById('annual-report-reservation')) milestone.insertAdjacentHTML('afterend', '<section id="annual-engagement-reservation" class="annual-engagement-reservation"><div class="annual-engagement-reservation-art"><img src="assets/annual-report/anniversary-letter.webp" alt="Yoyo Town first anniversary letter"></div><div class="annual-engagement-reservation-copy"><div class="annual-engagement-kicker">2026 CREATOR YEARBOOK · COMING JANUARY 2027</div><h2>Reserve your personal Creator Yearbook</h2><p>Your reservation saves your place for the personalized annual experience. The complete yearbook is not available yet.</p><span id="annual-engagement-reservation-status" class="annual-engagement-reservation-status">Checking your reservation...</span></div><button id="annual-engagement-reservation-button" class="annual-engagement-button" type="button" disabled>Reserve My Report</button></section>');
    var tabs = document.querySelector('#step-dashboard .tabs');
    if (tabs) tabs.insertAdjacentHTML('beforeend', '<button class="tab annual-engagement-vote-tab" type="button" data-tab="annual-voting">🏆 Annual Awards<span id="annual-engagement-dot" class="annual-engagement-dot"></span></button>');
    var faq = document.getElementById('creator-tab-faq');
    if (faq) faq.insertAdjacentHTML('beforebegin', '<div id="creator-tab-annual-voting" class="tab-content annual-engagement-vote"><div class="nav-bar"><button class="nav-back" type="button">‹ Back</button><span class="nav-title">🏆 Annual Awards</span></div><section class="annual-engagement-vote-hero"><div class="annual-engagement-kicker">2026 CREATOR AWARDS · PRIVATE COMMUNITY VOTE</div><h2>Choose the creators who made this year special.</h2><p>Select up to three creators for each award. You cannot vote for yourself, and a submitted ballot cannot be changed.</p><div id="annual-engagement-progress" class="annual-engagement-progress">Loading your ballots...</div></section><div class="annual-engagement-grid">' + card('community_heart', 'Community Heart Award', 'Who was the most friendly, helpful, and welcoming?') + card('community_choice', 'Community Choice Award', 'Whose creative work did you enjoy most?') + '</div></div>');
    document.body.insertAdjacentHTML('beforeend', '<div id="annual-engagement-modal" class="annual-engagement-modal" hidden><div class="annual-engagement-backdrop"></div><div class="annual-engagement-dialog"><div style="font-size:36px">🏆</div><div class="annual-engagement-kicker">2026 CREATOR YEARBOOK &amp; AWARDS</div><h2>Complete your annual activities.</h2><p>Reserve your personal Creator Yearbook, then submit your Community Heart and Community Choice ballots. This reminder appears after every login until both activities are complete.</p><button class="annual-engagement-dialog-primary" type="button">Reserve My Report &amp; Vote Now</button><button class="annual-engagement-dialog-later" type="button">Maybe Later</button></div></div>');
    bindUi();
  }

  function card(key, title, question) {
    return '<section class="annual-engagement-card" data-award="' + key + '"><h3>' + title + '</h3><p>' + question + '</p><input class="annual-engagement-search" type="search" placeholder="Search the A-Z creator list"><div class="annual-engagement-options"></div><div class="annual-engagement-selected"></div><button class="annual-engagement-submit" type="button" disabled>Submit Final Vote</button><div class="annual-top10" hidden><div class="annual-top10-heading"><strong>Current Top 10</strong><span>Unofficial · names only</span></div><ol class="annual-top10-list"></ol><button class="annual-top10-refresh" type="button">Refresh list</button></div></section>';
  }

  function bindUi() {
    var reservation = document.getElementById('annual-engagement-reservation-button');
    if (reservation) reservation.addEventListener('click', reserve);
    document.querySelector('.annual-engagement-vote-tab').addEventListener('click', openVoting);
    document.querySelector('#creator-tab-annual-voting .nav-back').addEventListener('click', function () { switchCreatorTab('submit'); });
    document.querySelector('.annual-engagement-dialog-primary').addEventListener('click', completeRequiredAnnualTasks);
    document.querySelector('.annual-engagement-dialog-later').addEventListener('click', closeModal);
    ['community_heart', 'community_choice'].forEach(function (key) {
      var cardElement = document.querySelector('[data-award="' + key + '"]');
      cardElement.querySelector('.annual-engagement-search').addEventListener('input', function () { renderOptions(key, this.value); });
      cardElement.querySelector('.annual-engagement-search').addEventListener('focus', function () { renderOptions(key, this.value); });
      cardElement.querySelector('.annual-engagement-submit').addEventListener('click', function () { submitVote(key); });
    });
  }

  function openVoting() { closeModal(); switchCreatorTab('annual-voting'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function closeModal() { document.getElementById('annual-engagement-modal').hidden = true; }
  async function completeRequiredAnnualTasks() {
    var primary = document.querySelector('.annual-engagement-dialog-primary');
    primary.disabled = true;
    primary.textContent = 'Saving your reservation...';
    if (!reservationSaved) await reserve();
    primary.disabled = false;
    primary.textContent = 'Reserve My Report & Vote Now';
    openVoting();
  }
  function completed() { return ['community_heart', 'community_choice'].filter(function (key) { return saved[key].length; }).length; }
  function updateProgress() {
    var count = completed();
    document.getElementById('annual-engagement-progress').textContent = count === 2 ? '✓ Both ballots submitted' : count + '/2 ballots submitted';
    document.getElementById('annual-engagement-dot').classList.toggle('complete', count === 2);
  }

  async function load() {
    injectUi();
    await Promise.all([loadReservation(), loadVotes()]);
    if (!reservationSaved && completed() < 2) document.getElementById('annual-engagement-modal').hidden = false;
  }

  async function loadReservation() {
    var button = document.getElementById('annual-engagement-reservation-button');
    var status = document.getElementById('annual-engagement-reservation-status');
    try {
      var result = await request('creator-auth', 'annual_report_reservation');
      renderReservation(result.reserved === true);
    } catch (error) {
      if (button) button.disabled = false;
      if (status) status.textContent = 'Reservation status is temporarily unavailable. Please try again.';
    }
  }

  function renderReservation(reserved) {
    reservationSaved = reserved;
    var button = document.getElementById('annual-engagement-reservation-button');
    var status = document.getElementById('annual-engagement-reservation-status');
    if (!button || !status) return;
    button.disabled = reserved;
    button.classList.toggle('reserved', reserved);
    button.textContent = reserved ? '✓ Report Reserved' : 'Reserve My Report';
    status.textContent = reserved ? 'Your reservation is saved. The report entrance will appear here when the yearbook opens.' : 'Reserve once now. Your choice is saved to your Creator account.';
  }

  async function reserve() {
    var button = document.getElementById('annual-engagement-reservation-button') || document.getElementById('annual-report-reservation-button');
    if (button) { button.disabled = true; button.textContent = 'Reserving...'; }
    try {
      var result = await request('creator-auth', 'reserve_annual_report');
      renderReservation(result.reserved === true);
      if (typeof window.renderAnnualReportReservation === 'function') window.renderAnnualReportReservation(result.reserved === true);
      showToast('Your 2026 Creator Yearbook is reserved!', 'success');
      return result.reserved === true;
    } catch (error) {
      if (button) { button.disabled = false; button.textContent = 'Try Again'; }
      showToast(error.message, 'error');
      return false;
    }
  }

  async function loadVotes() {
    try {
      var result = await request('annual-engagement', 'state');
      candidates = result.candidates || [];
      (result.ballots || []).forEach(function (ballot) { saved[ballot.award_key] = ballot.nominee_creator_ids || []; state[ballot.award_key] = saved[ballot.award_key].slice(); });
      ['community_heart', 'community_choice'].forEach(function (key) { renderOptions(key, ''); renderSelection(key); if (saved[key].length) loadTop10(key); });
      updateProgress();
    } catch (error) { document.getElementById('annual-engagement-progress').textContent = error.message; }
  }

  function renderTop10(key, names) {
    var cardElement = document.querySelector('[data-award="' + key + '"]');
    var panel = cardElement && cardElement.querySelector('.annual-top10');
    var list = panel && panel.querySelector('.annual-top10-list');
    if (!panel || !list) return;
    list.innerHTML = (names || []).map(function (creator) { return '<li>' + esc(creator.name) + '</li>'; }).join('') || '<li class="annual-top10-empty">No results yet</li>';
    panel.hidden = false;
  }

  async function loadTop10(key) {
    if (!saved[key].length) return;
    try { renderTop10(key, (await request('annual-engagement', 'top_creators', { award_key: key })).top_creators || []); }
    catch (error) { console.error('Annual top 10:', error); }
  }

  function renderOptions(key, query) {
    var cardElement = document.querySelector('[data-award="' + key + '"]');
    var root = cardElement.querySelector('.annual-engagement-options');
    if (saved[key].length) { root.innerHTML = ''; return; }
    var needle = String(query || '').trim().toLowerCase();
    root.innerHTML = candidates.filter(function (candidate) { return state[key].indexOf(candidate.id) < 0 && (!needle || candidate.name.toLowerCase().indexOf(needle) >= 0); }).map(function (candidate) {
      return '<button class="annual-engagement-option" type="button" data-id="' + candidate.id + '" ' + (candidate.self ? 'disabled' : '') + '><strong>' + esc(candidate.name) + (candidate.self ? ' · You' : '') + '</strong><span>' + esc(candidate.tier) + '</span></button>';
    }).join('');
    root.querySelectorAll('button:not(:disabled)').forEach(function (button) { button.addEventListener('click', function () { choose(key, this.dataset.id); }); });
  }

  function choose(key, id) { if (state[key].length >= 3 || saved[key].length) return; state[key].push(id); renderOptions(key, ''); renderSelection(key); }
  function remove(key, id) { if (saved[key].length) return; state[key] = state[key].filter(function (value) { return value !== id; }); renderOptions(key, ''); renderSelection(key); }
  function renderSelection(key) {
    var cardElement = document.querySelector('[data-award="' + key + '"]');
    var root = cardElement.querySelector('.annual-engagement-selected');
    var locked = saved[key].length > 0;
    var html = state[key].map(function (id, index) { var candidate = candidates.find(function (item) { return item.id === id; }); return '<div class="annual-engagement-choice"><span>' + (index + 1) + '</span><strong>' + esc(candidate ? candidate.name : 'Creator') + '</strong>' + (locked ? '<span>✓</span>' : '<button type="button" data-id="' + id + '">×</button>') + '</div>'; });
    while (html.length < 3) html.push('<div class="annual-engagement-slot">Choice ' + (html.length + 1) + ' · Optional</div>');
    root.innerHTML = html.join('');
    root.querySelectorAll('button').forEach(function (button) { button.addEventListener('click', function () { remove(key, this.dataset.id); }); });
    var submit = cardElement.querySelector('.annual-engagement-submit');
    submit.disabled = locked || !state[key].length;
    submit.textContent = locked ? '✓ Vote Submitted · Final' : 'Submit Final Vote';
    cardElement.querySelector('.annual-engagement-search').disabled = locked;
  }

  async function submitVote(key) {
    if (!state[key].length || saved[key].length || !window.confirm('Submit this ballot? You will not be able to change it afterward.')) return;
    var button = document.querySelector('[data-award="' + key + '"] .annual-engagement-submit');
    button.disabled = true; button.textContent = 'Submitting...';
    try { await request('annual-engagement', 'submit', { award_key: key, nominee_creator_ids: state[key] }); saved[key] = state[key].slice(); renderSelection(key); updateProgress(); await loadTop10(key); showToast('Your final vote has been submitted.', 'success'); }
    catch (error) { button.disabled = false; button.textContent = 'Submit Final Vote'; showToast(error.message, 'error'); }
  }

  function bindTop10Refresh() {
    ['community_heart', 'community_choice'].forEach(function (key) {
      var button = document.querySelector('[data-award="' + key + '"] .annual-top10-refresh');
      if (button) button.addEventListener('click', function () { button.disabled = true; loadTop10(key).finally(function () { button.disabled = false; }); });
    });
  }

  function start() {
    injectUi();
    bindTop10Refresh();
    var original = window.showDashboard;
    window.showDashboard = function () { var result = original.apply(this, arguments); setTimeout(load, 80); return result; };
    if (window.currentUser) setTimeout(load, 80);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
