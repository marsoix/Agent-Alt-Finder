/* ==========================================================================
   AgentAltFinder — application logic
   Vanilla JS, no dependencies. State lives in the URL (pair) and localStorage
   (checklist progress per migration path).
   ========================================================================== */
(() => {
  'use strict';

  const DATA = window.AAF_DATA;
  if (!DATA) return;

  const { categories, tools, pairs } = DATA;
  const catById = new Map(categories.map((c) => [c.id, c]));
  const pairById = new Map(pairs.map((p) => [p.id, p]));
  const memoryStore = new Map();
  const rememberedAlt = new Map();
  const STORAGE_PREFIX = 'aaf:checklist:v1:';

  const DEFAULT_PAIR = pairById.get('tavily-to-firecrawl') || pairs[0];

  const SEARCH_ALIASES = {
    tavily: 'search web rag snippets answer credits',
    exa: 'search semantic neural embeddings highlights research',
    firecrawl: 'search scrape crawl markdown extract website',
    brave: 'search web serp independent index news',
    serper: 'search google serp answer box places',
    resend: 'email smtp transactional broadcast react',
    postmark: 'email smtp transactional broadcast deliverability streams',
    agentmail: 'email inbox agent threads inbound webhooks',
    'supabase-mcp': 'database postgres sql mcp migrations advisors',
    'postgres-mcp': 'database postgres sql mcp read only',
    chromadb: 'vector database embeddings rag collections',
    weaviate: 'vector database embeddings rag hybrid search',
    lancedb: 'vector database embeddings rag embedded arrow local',
    stripe: 'payments billing subscriptions checkout invoices',
    lemon: 'payments billing merchant of record tax checkout',
    polar: 'payments billing merchant of record tax checkout',
    'browser-use': 'browser automation agent computer use',
    playwright: 'browser automation testing e2e cdp',
    browserbase: 'browser infrastructure sessions cloud stealth',
    steel: 'browser infrastructure sessions open source self hosted',
    e2b: 'sandbox code interpreter compute',
    daytona: 'sandbox dev environment compute snapshots',
    vapi: 'voice calls phone assistants',
    retell: 'voice calls phone agents',
    twilio: 'sms voice phone messaging twiml',
    telnyx: 'sms voice phone messaging call control',
    elevenlabs: 'tts voice speech audio characters',
    cartesia: 'tts voice speech audio streaming'
  };

  const state = {
    category: 'all',
    pairId: DEFAULT_PAIR.id,
    fromId: DEFAULT_PAIR.from,
    suggestions: [],
    activeSuggestion: -1
  };

  let dialogPairId = null;
  let dialogReturnFocus = null;
  let dialogReturnPairId = null;
  let dialogReturnFromCard = false;
  let toastTimer = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);
  }

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ------------------------------------------------------------------------
     DOM references
     ------------------------------------------------------------------------ */

  const els = {
    categoryTabs: $('#categoryTabs'),
    sourceList: $('#sourceList'),
    sourceFootText: $('#sourceFootText'),
    altTitle: $('#altTitle'),
    altSubtitle: $('#altSubtitle'),
    altCount: $('#altCount'),
    altGrid: $('#altGrid'),
    compareMount: $('#compareMount'),
    copyLinkTop: $('#copyLinkTop'),
    searchForm: $('#searchForm'),
    searchInput: $('#toolSearch'),
    searchPanel: $('#finder'),
    suggestions: $('#searchSuggestions'),
    searchStatus: $('#searchStatus'),
    quickChips: $('#quickChips'),
    statPairs: $('#statPairs'),
    statTools: $('#statTools'),
    statCategories: $('#statCategories'),
    menuToggle: $('#menuToggle'),
    mobileNav: $('#mobileNav'),
    dialog: $('#migrationDialog'),
    dialogKicker: $('#dialogKicker'),
    dialogHeaderMount: $('#dialogHeaderMount'),
    dialogBodyMount: $('#dialogBodyMount'),
    dialogScroll: $('#dialogScroll'),
    dialogClose: $('#dialogClose'),
    dialogCopy: $('#dialogCopy'),
    dialogDownload: $('#dialogDownload'),
    toast: $('#toast')
  };

  /* ------------------------------------------------------------------------
     Small data & state helpers
     ------------------------------------------------------------------------ */

  const CRITERIA = [
    { key: 'pricing', label: 'Pricing model', hint: 'How usage maps to the invoice' },
    { key: 'support', label: 'MCP / CLI support', hint: 'Transport and tooling surface' },
    { key: 'payload', label: 'Context-window payload quality', hint: 'Signal-to-noise in model context' },
    { key: 'rateLimit', label: 'Rate-limit posture', hint: 'Burst behaviour and backpressure' },
    { key: 'bestFit', label: 'Best-fit scenario', hint: 'Where each option earns its keep' }
  ];

  function getPair(pairId = state.pairId) {
    return pairById.get(pairId) || DEFAULT_PAIR;
  }

  function getCategoryLabel(categoryId) {
    return catById.get(categoryId)?.label || 'All';
  }

  function pairsForFrom(fromId, category = state.category) {
    return pairs.filter((p) => p.from === fromId && (category === 'all' || p.category === category));
  }

  function inActiveCategory(pair) {
    return state.category === 'all' || pair.category === state.category;
  }

  function effortInfo(effort) {
    if (effort === 'Low') return { cls: 'effort-low', label: 'Drop-in' };
    if (effort === 'Medium') return { cls: 'effort-medium', label: 'Medium effort' };
    return { cls: 'effort-high', label: 'Breaking migration' };
  }

  function effortBadge(effort) {
    const info = effortInfo(effort);
    return `<span class="effort-badge ${info.cls}"><span class="effort-dot" aria-hidden="true"></span>${info.label}</span>`;
  }

  function toolMark(toolId, small = false) {
    const tool = tools[toolId];
    return `<span class="tool-mark${small ? ' tool-mark-sm' : ''}" aria-hidden="true">${esc(tool.mark)}</span>`;
  }

  function getSourceList(category = state.category) {
    const scoped = pairs.filter((p) => category === 'all' || p.category === category);
    const seen = new Set();
    const result = [];
    scoped.forEach((pair) => {
      if (seen.has(pair.from)) return;
      seen.add(pair.from);
      result.push({
        toolId: pair.from,
        count: scoped.filter((p) => p.from === pair.from).length
      });
    });
    return result;
  }

  /* ------------------------------------------------------------------------
     Checklist persistence
     ------------------------------------------------------------------------ */

  function normalizeDone(pair, values) {
    const total = pair.steps.length;
    const out = new Set();
    values.forEach((value) => {
      const n = Number(value);
      if (Number.isInteger(n) && n >= 0 && n < total) out.add(n);
    });
    return out;
  }

  function readProgress(pairId) {
    const pair = pairById.get(pairId);
    if (!pair) return new Set();
    try {
      const raw = window.localStorage.getItem(STORAGE_PREFIX + pairId);
      if (raw) return normalizeDone(pair, JSON.parse(raw));
    } catch (error) {
      /* Storage can be blocked in private modes; fall back to memory. */
    }
    if (memoryStore.has(pairId)) return normalizeDone(pair, memoryStore.get(pairId));
    return new Set();
  }

  function writeProgress(pairId, doneSet) {
    const values = Array.from(doneSet).sort((a, b) => a - b);
    memoryStore.set(pairId, values);
    try {
      if (values.length) {
        window.localStorage.setItem(STORAGE_PREFIX + pairId, JSON.stringify(values));
      } else {
        window.localStorage.removeItem(STORAGE_PREFIX + pairId);
      }
    } catch (error) {
      /* Memory fallback already updated. */
    }
  }

  function progressMessage(count, total) {
    if (count === 0) return 'Nothing checked yet. Start with the first step.';
    if (count >= total) return 'All steps complete. Ready for cutover review.';
    const left = total - count;
    return `${left} ${left === 1 ? 'step' : 'steps'} left. Progress saves automatically.`;
  }

  /* ------------------------------------------------------------------------
     URL state
     ------------------------------------------------------------------------ */

  function buildQuery(pair) {
    return `?from=${encodeURIComponent(pair.from)}&to=${encodeURIComponent(pair.to)}`;
  }

  function buildShareUrl(pair) {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('from', pair.from);
    url.searchParams.set('to', pair.to);
    return url.toString();
  }

  function syncUrl(pair, mode = 'push') {
    const query = buildQuery(pair);
    if (window.location.search === query) return;
    const next = query + (window.location.hash || '');
    try {
      if (mode === 'push') {
        window.history.pushState({ from: pair.from, to: pair.to }, '', next);
      } else {
        window.history.replaceState({ from: pair.from, to: pair.to }, '', next);
      }
    } catch (error) {
      /* Some file:// contexts restrict history; in-page state still works. */
    }
  }

  function readPairFromLocation() {
    const params = new URLSearchParams(window.location.search);
    const from = params.get('from');
    const to = params.get('to');
    if (from && to) {
      const exact = pairById.get(`${from}-to-${to}`);
      if (exact) return exact;
    }
    if (from) {
      const candidates = pairs.filter((p) => p.from === from);
      if (candidates.length) {
        if (to) {
          const target = candidates.find((p) => p.to === to);
          if (target) return target;
        }
        return candidates[0];
      }
    }
    return null;
  }

  /* ------------------------------------------------------------------------
     Rendering — category filter, source rail, alternative cards
     ------------------------------------------------------------------------ */

  function renderTabs() {
    const tabs = [{ id: 'all', label: 'All' }, ...categories];
    els.categoryTabs.innerHTML = tabs.map((tab) => {
      const count = tab.id === 'all' ? pairs.length : pairs.filter((p) => p.category === tab.id).length;
      const active = state.category === tab.id;
      const label = tab.id === 'all' ? `All categories, ${count} migration paths` : `${tab.label}, ${count} migration paths`;
      return `<button type="button" class="cat-tab" data-category="${tab.id}" aria-pressed="${active}" aria-label="${esc(label)}" title="${esc(tab.label)}">
        <span class="cat-dot" aria-hidden="true"></span><span>${esc(tab.label)}</span><span class="cat-count">${count}</span>
      </button>`;
    }).join('');
  }

  function renderSources() {
    const activePair = getPair();
    const sources = getSourceList();
    els.sourceList.innerHTML = sources.map(({ toolId, count }) => {
      const tool = tools[toolId];
      const active = toolId === activePair.from;
      return `<button type="button" class="source-btn${active ? ' is-active' : ''}" data-from="${toolId}" aria-pressed="${active}" title="Show alternatives to ${esc(tool.name)}">
        ${toolMark(toolId, true)}
        <span class="source-name">${esc(tool.name)}</span>
        <span class="source-count" aria-label="${count} migration ${count === 1 ? 'path' : 'paths'}">${count}</span>
      </button>`;
    }).join('');

    const scopedCount = pairs.filter((p) => inActiveCategory(p)).length;
    els.sourceFootText.textContent = state.category === 'all'
      ? `${pairs.length} migration paths across ${Object.keys(tools).length} tools in ${categories.length} categories.`
      : `${scopedCount} ${scopedCount === 1 ? 'path' : 'paths'} in ${getCategoryLabel(state.category)}; ${pairs.length} paths in the full index.`;
  }

  function renderAlternatives() {
    const activePair = getPair();
    const fromTool = tools[activePair.from];
    const candidates = pairsForFrom(activePair.from);

    els.altTitle.textContent = `Replace ${fromTool.name}`;
    els.altSubtitle.textContent = candidates.length > 1
      ? 'Pick a path to compare it and open its migration plan.'
      : 'One indexed path. Open it to compare and start the checklist.';
    els.altCount.textContent = `${candidates.length} ${candidates.length === 1 ? 'path' : 'paths'}`;

    if (!candidates.length) {
      els.altGrid.innerHTML = '<div class="alt-empty">No alternatives in this filter yet. Try another category or clear the filter.</div>';
      return;
    }

    els.altGrid.innerHTML = candidates.map((pair) => {
      const toTool = tools[pair.to];
      const selected = pair.id === activePair.id;
      const done = readProgress(pair.id);
      const total = pair.steps.length;
      const arrow = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
      const progress = done.size > 0
        ? `<span class="alt-progress"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 8.4 3.2 3.2L13 4.8"/></svg>${done.size}/${total} done</span>`
        : '';
      return `<button type="button" class="alt-card${selected ? ' is-selected' : ''}" data-pair="${pair.id}" aria-pressed="${selected}" aria-haspopup="dialog" aria-label="Open the ${esc(fromTool.name)} to ${esc(toTool.name)} migration plan">
        <span class="alt-card-top">
          <span class="alt-identity">
            ${toolMark(pair.to)}
            <span class="alt-identity-text">
              <span class="alt-name">${esc(toTool.name)}</span>
              <span class="alt-maker">by ${esc(toTool.maker)}</span>
            </span>
          </span>
          <span class="alt-flag${selected ? ' alt-flag-selected' : ''}">${selected ? 'Comparing' : 'Alternative'}</span>
        </span>
        <span class="alt-pricing">${esc(pair.pricingDiff)}</span>
        <span class="alt-tradeoff">
          <span class="micro-label">Key tradeoff</span>
          <span class="alt-tradeoff-text">${esc(pair.keyTradeoff)}</span>
        </span>
        <span class="alt-card-foot">
          ${effortBadge(pair.migrationEffort)}
          <span class="alt-foot-meta">
            ${progress}
            <span class="alt-open">${done.size > 0 && done.size < total ? 'Resume plan' : 'Open plan'} ${arrow}</span>
          </span>
        </span>
      </button>`;
    }).join('');
  }

  function renderCompare() {
    const pair = getPair();
    const fromTool = tools[pair.from];
    const toTool = tools[pair.to];
    const arrow = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

    els.compareMount.innerHTML = `
      <div class="compare-head">
        <div class="compare-head-copy">
          <span class="micro-label">03 / Side-by-side</span>
          <h3 id="compareTitle">${esc(fromTool.name)} <span class="compare-vs">vs</span> ${esc(toTool.name)}</h3>
        </div>
        <div class="compare-head-actions">
          ${effortBadge(pair.migrationEffort)}
          <span class="pill">Est. ${esc(pair.estimate)}</span>
          <button type="button" class="btn btn-outline" id="openPlanBtn" aria-haspopup="dialog">Open migration plan ${arrow}</button>
        </div>
      </div>

      <table class="compare-table">
        <caption class="sr-only">Side-by-side comparison of ${esc(fromTool.name)} and ${esc(toTool.name)} across five equal criteria</caption>
        <thead>
          <tr>
            <th scope="col"><span class="micro-label">Equal criteria</span></th>
            <th scope="col" class="compare-col-current">
              <span class="micro-label">Current stack</span>
              <div class="compare-tool-head">
                <div class="compare-tool-id">
                  ${toolMark(pair.from)}
                  <div><strong>${esc(fromTool.name)}</strong><span>by ${esc(fromTool.maker)}</span></div>
                </div>
              </div>
            </th>
            <th scope="col" class="compare-col-alt">
              <span class="micro-label">Alternative</span>
              <div class="compare-tool-head">
                <div class="compare-tool-id">
                  ${toolMark(pair.to)}
                  <div><strong>${esc(toTool.name)}</strong><span>by ${esc(toTool.maker)}</span></div>
                </div>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          ${CRITERIA.map((criterion) => `<tr>
            <th scope="row"><span class="crit-name">${esc(criterion.label)}</span><span class="crit-hint">${esc(criterion.hint)}</span></th>
            <td data-label="${esc(fromTool.name)}">${esc(pair.compare[criterion.key].from)}</td>
            <td data-label="${esc(toTool.name)}">${esc(pair.compare[criterion.key].to)}</td>
          </tr>`).join('')}
        </tbody>
      </table>

      <div class="verdict-grid">
        <section class="verdict verdict-pro" aria-labelledby="verdictWhyTitle">
          <div class="verdict-head">
            <span class="verdict-icon" aria-hidden="true"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg></span>
            <h4 id="verdictWhyTitle">Why developers switch</h4>
          </div>
          <ul>${pair.whySwitch.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        </section>
        <section class="verdict verdict-con" aria-labelledby="verdictWorseTitle">
          <div class="verdict-head">
            <span class="verdict-icon" aria-hidden="true"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.6 14 13H2L8 2.6Z"/><path d="M8 6.4v3.2M8 11.3v.2"/></svg></span>
            <h4 id="verdictWorseTitle">Where the alternative is worse</h4>
          </div>
          <ul>${pair.whereWorse.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        </section>
      </div>

      <div class="compare-bottom">
        <span class="micro-label">Migration reality</span>
        <p>${esc(pair.keyTradeoff)}</p>
        <div class="compare-bottom-meta">
          <span>${esc(pair.interfaceType)} interface</span>
          <span>${pair.breakingChanges.length} breaking changes</span>
          <span>${pair.steps.length}-step checklist</span>
          <span>Est. ${esc(pair.estimate)}</span>
        </div>
      </div>`;
  }

  function renderWorkspace() {
    const pair = getPair();
    state.fromId = pair.from;
    renderTabs();
    renderSources();
    renderAlternatives();
    renderCompare();
  }

  /* ------------------------------------------------------------------------
     Selection & URL syncing
     ------------------------------------------------------------------------ */

  function scrollToWorkspace() {
    const section = $('#workspace');
    if (!section) return;
    section.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }

  function selectPair(pairId, options = {}) {
    const pair = pairById.get(pairId);
    if (!pair) return;
    state.pairId = pair.id;
    state.fromId = pair.from;
    rememberedAlt.set(pair.from, pair.id);
    if (options.resetCategory) state.category = 'all';
    renderWorkspace();
    syncUrl(pair, options.push === false ? 'replace' : 'push');
    if (options.openDialog) {
      const freshCard = els.altGrid.querySelector(`[data-pair="${pair.id}"]`);
      openDialog(pair.id, freshCard || options.originEl || document.activeElement, true);
    }
  }

  function chooseSource(fromId) {
    const candidates = pairsForFrom(fromId);
    if (!candidates.length) return;
    const preferred = candidates.find((p) => p.id === rememberedAlt.get(fromId)) || candidates[0];
    selectPair(preferred.id, { push: true });
  }

  function setCategory(categoryId) {
    const valid = categoryId === 'all' || catById.has(categoryId);
    if (!valid) return;
    state.category = categoryId;
    const current = getPair();
    if (!inActiveCategory(current)) {
      const first = pairs.find((p) => p.category === categoryId);
      if (first) {
        state.pairId = first.id;
        state.fromId = first.from;
        rememberedAlt.set(first.from, first.id);
      }
    }
    renderWorkspace();
    syncUrl(getPair(), 'push');
  }

  /* ------------------------------------------------------------------------
     Toast, copy helpers
     ------------------------------------------------------------------------ */

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove('is-visible'), 2800);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      /* Fall through to the legacy path. */
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.left = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.focus();
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  async function handleCopyLink(button) {
    const pair = getPair();
    const ok = await copyText(buildShareUrl(pair));
    if (!ok) {
      showToast('Copy failed. Copy the URL from the address bar.');
      return;
    }
    const label = button.querySelector('span');
    button.classList.add('is-copied');
    if (label) label.textContent = 'Link copied';
    showToast(`${tools[pair.from].name} → ${tools[pair.to].name} link copied.`);
    window.clearTimeout(button._resetTimer);
    button._resetTimer = window.setTimeout(() => {
      button.classList.remove('is-copied');
      if (label) label.textContent = 'Copy link';
    }, 2000);
  }

  /* ------------------------------------------------------------------------
     Search combobox
     ------------------------------------------------------------------------ */

  function searchTools(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const terms = q.split(/\s+/).filter(Boolean);
    return Object.entries(tools).map(([id, tool]) => {
      const name = tool.name.toLowerCase();
      const haystack = [name, tool.maker.toLowerCase(), getCategoryLabel(tool.category).toLowerCase(), SEARCH_ALIASES[id] || ''].join(' ');
      const haystackTokens = haystack.split(/[^a-z0-9]+/).filter(Boolean);
      const matchesAllTerms = terms.every((term) => haystackTokens.some((token) => token.startsWith(term)));
      let score = 0;
      if (name === q) score += 100;
      else if (name.startsWith(q)) score += 70;
      else if (name.split(/\s+/).some((word) => word.startsWith(q))) score += 50;
      else if (name.includes(q)) score += 30;
      if (matchesAllTerms) score += 20;
      /* Only tools that actually match should surface; being a source tool
         is a tie-breaker, never a reason to appear in an unrelated search. */
      if (score > 0 && pairs.some((p) => p.from === id)) score += 4;
      return { id, name: tool.name, score };
    }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  }

  function suggestionMeta(toolId) {
    const outgoing = pairs.filter((p) => p.from === toolId);
    const categoryLabel = getCategoryLabel(tools[toolId].category);
    if (outgoing.length) {
      return `${outgoing.length} migration ${outgoing.length === 1 ? 'path' : 'paths'} · ${categoryLabel}`;
    }
    const fromNames = Array.from(new Set(pairs.filter((p) => p.to === toolId).map((p) => tools[p.from].name)));
    return `Replacement for ${fromNames.join(', ')} · ${categoryLabel}`;
  }

  function setActiveSuggestion(index) {
    state.activeSuggestion = index;
    const options = $$('.suggestion', els.suggestions);
    options.forEach((option, i) => option.setAttribute('aria-selected', String(i === index)));
    const active = options[index];
    if (active) {
      els.searchInput.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({ block: 'nearest' });
    } else {
      els.searchInput.removeAttribute('aria-activedescendant');
    }
  }

  function closeSuggestions() {
    els.suggestions.hidden = true;
    els.suggestions.innerHTML = '';
    els.searchInput.setAttribute('aria-expanded', 'false');
    els.searchInput.removeAttribute('aria-activedescendant');
    state.suggestions = [];
    state.activeSuggestion = -1;
  }

  function renderSuggestions(query) {
    const trimmed = query.trim();
    if (!trimmed) {
      closeSuggestions();
      return;
    }
    const results = searchTools(trimmed).slice(0, 7);
    state.suggestions = results.map((item) => item.id);
    state.activeSuggestion = -1;
    els.searchInput.setAttribute('aria-expanded', 'true');
    els.searchInput.removeAttribute('aria-activedescendant');
    els.suggestions.hidden = false;

    if (!results.length) {
      els.suggestions.innerHTML = `<div class="suggestion-empty">No tool matches “<strong>${esc(trimmed)}</strong>”. Try Tavily, Resend, Stripe, or a category like “vector database”.</div>`;
      return;
    }

    els.suggestions.innerHTML = results.map((item, index) => {
      const tool = tools[item.id];
      return `<div class="suggestion" id="search-option-${index}" role="option" aria-selected="false" data-tool="${item.id}">
        ${toolMark(item.id, true)}
        <span class="suggestion-body">
          <span class="suggestion-name">${esc(tool.name)}</span>
          <span class="suggestion-meta">${esc(suggestionMeta(item.id))}</span>
        </span>
        <span class="suggestion-action">${pairs.some((p) => p.from === item.id) ? 'View paths' : 'View matchup'} →</span>
      </div>`;
    }).join('');
  }

  function chooseToolFromSearch(toolId) {
    const tool = tools[toolId];
    if (!tool) return;
    const outgoing = pairs.filter((p) => p.from === toolId);
    let pair;
    if (outgoing.length) {
      pair = outgoing.find((p) => p.id === rememberedAlt.get(toolId)) || outgoing[0];
    } else {
      pair = pairs.find((p) => p.to === toolId);
      if (!pair) return;
    }

    if (state.category !== 'all' && tool.category !== state.category) {
      state.category = 'all';
    }
    closeSuggestions();
    els.searchInput.value = '';
    els.searchInput.blur();
    rememberedAlt.set(pair.from, pair.id);
    selectPair(pair.id, { push: true });

    const targetName = outgoing.length ? tool.name : `${tools[pair.from].name} → ${tool.name}`;
    els.searchStatus.textContent = `Showing migration paths for ${targetName}.`;
    scrollToWorkspace();
  }

  function handleSearchSubmit() {
    const query = els.searchInput.value.trim();
    if (!query) {
      els.searchStatus.textContent = 'Type a tool name or choose a popular swap below.';
      showToast('Type a tool name to search.');
      els.searchInput.focus();
      return;
    }
    if (!els.suggestions.hidden && state.activeSuggestion >= 0 && state.suggestions[state.activeSuggestion]) {
      chooseToolFromSearch(state.suggestions[state.activeSuggestion]);
      return;
    }
    const results = searchTools(query);
    if (!results.length) {
      renderSuggestions(query);
      els.searchStatus.textContent = `No tools match ${query}.`;
      return;
    }
    chooseToolFromSearch(results[0].id);
  }

  /* ------------------------------------------------------------------------
     Migration dialog
     ------------------------------------------------------------------------ */

  function renderDialogHeader(pair) {
    const fromTool = tools[pair.from];
    const toTool = tools[pair.to];
    els.dialogKicker.textContent = `Migration plan · ${getCategoryLabel(pair.category)}`;
    els.dialogHeaderMount.innerHTML = `
      <h2 class="dialog-title" id="dialogTitle" tabindex="-1">
        ${toolMark(pair.from, true)}<span>${esc(fromTool.name)}</span><span class="dialog-arrow" aria-hidden="true">→</span>${toolMark(pair.to, true)}<span>${esc(toTool.name)}</span>
      </h2>
      <div class="dialog-meta">
        ${effortBadge(pair.migrationEffort)}
        <span class="pill">${esc(pair.interfaceType)}</span>
        <span class="pill">Est. ${esc(pair.estimate)}</span>
        <span class="pill">${pair.steps.length} steps</span>
      </div>`;
  }

  function renderDialogBody(pair) {
    const done = readProgress(pair.id);
    const total = pair.steps.length;
    const count = done.size;
    const pct = total ? Math.round((count / total) * 100) : 0;
    const fromTool = tools[pair.from];
    const toTool = tools[pair.to];

    els.dialogBodyMount.innerHTML = `<div class="dialog-body">
      <p class="plan-summary"><strong>${esc(fromTool.name)} → ${esc(toTool.name)}.</strong> ${esc(pair.keyTradeoff)}</p>

      <section class="progress-card" aria-label="Checklist progress">
        <div class="progress-top">
          <span class="progress-title">
            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.4 6.2 11.6 13 4.8"/></svg>
            Plan progress
          </span>
          <span class="progress-num" id="progressCount"><strong>${count}</strong> of ${total} steps complete</span>
        </div>
        <div class="progress-track" id="progressTrack" role="progressbar" aria-label="Migration checklist progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${count}"><div class="progress-fill" id="progressFill" style="width:${pct}%"></div></div>
        <div class="progress-foot">
          <span id="progressMessage">${progressMessage(count, total)}</span>
          <button type="button" class="progress-reset" id="resetProgress" ${count === 0 ? 'disabled' : ''}>Reset progress</button>
        </div>
      </section>

      <section class="dialog-section" aria-labelledby="breakingTitle">
        <span class="micro-label">Read before you cut over</span>
        <h3 id="breakingTitle">Breaking changes to plan for</h3>
        <ul class="breaking-list">${pair.breakingChanges.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
      </section>

      <section class="dialog-section" aria-labelledby="envTitle">
        <span class="micro-label">Configuration swap</span>
        <h3 id="envTitle">Environment variables</h3>
        <div class="env-mapping">
          ${pair.envVars.map((envVar) => `<div class="env-row">
            <code class="env-old">${esc(envVar.from)}</code>
            <span class="env-arrow" aria-hidden="true">→</span>
            <code class="env-new">${esc(envVar.to)}</code>
            <p class="env-note">${esc(envVar.note)}</p>
          </div>`).join('')}
        </div>
      </section>

      <section class="dialog-section" aria-labelledby="stepsTitle">
        <span class="micro-label">Execute in order</span>
        <h3 id="stepsTitle">Step-by-step migration checklist</h3>
        <div class="checklist" id="checklist">
          ${pair.steps.map((step, index) => `<label class="check-item${done.has(index) ? ' is-done' : ''}" for="step-${pair.id}-${index}">
            <input class="check-input" type="checkbox" id="step-${pair.id}-${index}" data-step="${index}" ${done.has(index) ? 'checked' : ''}>
            <span class="check-box" aria-hidden="true"></span>
            <span class="check-copy">
              <span class="check-title">${index + 1}. ${esc(step.title)}</span>
              <span class="check-detail">${esc(step.detail)}</span>
            </span>
          </label>`).join('')}
        </div>
      </section>

      <section class="dialog-section" aria-labelledby="rollbackTitle">
        <span class="micro-label">If it goes sideways</span>
        <h3 id="rollbackTitle">Rollback path</h3>
        <div class="rollback-card"><p>${esc(pair.rollback)}</p></div>
      </section>

      <p class="dialog-disclaimer">Pricing, rate limits, and API details are planning estimates. Verify current vendor documentation and run a shadow test before production cutover.</p>
    </div>`;
  }

  function updateProgressUI(pair, done) {
    const total = pair.steps.length;
    const count = done.size;
    const pct = total ? Math.round((count / total) * 100) : 0;
    const fill = $('#progressFill');
    const track = $('#progressTrack');
    const countEl = $('#progressCount');
    const messageEl = $('#progressMessage');
    const resetBtn = $('#resetProgress');
    if (fill) fill.style.width = `${pct}%`;
    if (track) track.setAttribute('aria-valuenow', String(count));
    if (countEl) countEl.innerHTML = `<strong>${count}</strong> of ${total} steps complete`;
    if (messageEl) messageEl.textContent = progressMessage(count, total);
    if (resetBtn) resetBtn.disabled = count === 0;
  }

  function openDialog(pairId, originEl, fromCard = false) {
    const pair = pairById.get(pairId);
    if (!pair) return;
    dialogPairId = pair.id;
    dialogReturnFocus = originEl || document.activeElement;
    dialogReturnPairId = pair.id;
    dialogReturnFromCard = fromCard;
    renderDialogHeader(pair);
    renderDialogBody(pair);
    document.body.classList.add('has-dialog');

    if (typeof els.dialog.showModal === 'function') {
      if (!els.dialog.open) els.dialog.showModal();
    } else {
      els.dialog.setAttribute('open', '');
    }

    els.dialogScroll.scrollTop = 0;
    const title = $('#dialogTitle');
    if (title) title.focus({ preventScroll: true });
  }

  function closeDialog() {
    if (!els.dialog.open) return;
    if (typeof els.dialog.close === 'function') {
      els.dialog.close();
    } else {
      els.dialog.removeAttribute('open');
      handleDialogClosed();
    }
  }

  function handleDialogClosed() {
    document.body.classList.remove('has-dialog');
    dialogPairId = null;
    const target = dialogReturnFocus;
    const pairId = dialogReturnPairId;
    const fromCard = dialogReturnFromCard;
    dialogReturnFocus = null;
    dialogReturnPairId = null;
    dialogReturnFromCard = false;
    if (!target && !fromCard) return;
    /* The browser finishes its own dialog focus cleanup after the close
       event, and toggling a checklist item re-renders the card grid. Wait a
       task, then fall back to the current card for the same pair if needed. */
    window.setTimeout(() => {
      let focusTarget = target;
      if ((!focusTarget || !document.contains(focusTarget)) && fromCard && pairId) {
        focusTarget = els.altGrid.querySelector(`.alt-card[data-pair="${pairId}"]`);
      }
      if (focusTarget && document.contains(focusTarget) && typeof focusTarget.focus === 'function') {
        focusTarget.focus({ preventScroll: true });
      }
    }, 0);
  }

  function handleChecklistChange(event) {
    const input = event.target.closest('.check-input');
    if (!input) return;
    const pair = pairById.get(dialogPairId);
    if (!pair) return;
    const index = Number(input.dataset.step);
    const done = readProgress(pair.id);
    const wasComplete = done.size === pair.steps.length;
    if (input.checked) done.add(index);
    else done.delete(index);
    writeProgress(pair.id, done);

    const item = input.closest('.check-item');
    if (item) item.classList.toggle('is-done', input.checked);

    updateProgressUI(pair, done);
    renderAlternatives();

    if (input.checked && !wasComplete && done.size === pair.steps.length) {
      showToast('All steps checked. The migration plan is complete.');
    }
  }

  function resetDialogProgress() {
    const pair = pairById.get(dialogPairId);
    if (!pair) return;
    const scrollTop = els.dialogScroll.scrollTop;
    writeProgress(pair.id, new Set());
    renderDialogBody(pair);
    renderAlternatives();
    els.dialogScroll.scrollTop = scrollTop;
    const firstStep = $('#checklist .check-input');
    if (firstStep) firstStep.focus({ preventScroll: true });
    showToast('Checklist progress reset for this path.');
  }

  function escapeMarkdownTable(value) {
    return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  }

  function buildMarkdown(pair) {
    const fromTool = tools[pair.from];
    const toTool = tools[pair.to];
    const done = readProgress(pair.id);
    const info = effortInfo(pair.migrationEffort);
    const lines = [];

    lines.push(`# Migration checklist: ${fromTool.name} → ${toTool.name}`, '');
    lines.push(`> ${pair.keyTradeoff}`, '');
    lines.push(`- **Category:** ${getCategoryLabel(pair.category)}`);
    lines.push(`- **Interface:** ${pair.interfaceType}`);
    lines.push(`- **Migration effort:** ${info.label} (${pair.migrationEffort})`);
    lines.push(`- **Estimated time:** ${pair.estimate}`);
    lines.push(`- **Checklist progress:** ${done.size}/${pair.steps.length} complete`);
    lines.push(`- **Shareable comparison:** ${buildShareUrl(pair)}`, '');

    lines.push('## Why developers switch', '');
    pair.whySwitch.forEach((item) => lines.push(`- ${item}`));
    lines.push('', '## Where the alternative is worse', '');
    pair.whereWorse.forEach((item) => lines.push(`- ${item}`));

    lines.push('', '## Side-by-side snapshot', '');
    lines.push(`| Criterion | ${escapeMarkdownTable(fromTool.name)} (current) | ${escapeMarkdownTable(toTool.name)} (alternative) |`);
    lines.push('| --- | --- | --- |');
    CRITERIA.forEach((criterion) => {
      const row = pair.compare[criterion.key];
      lines.push(`| ${criterion.label} | ${escapeMarkdownTable(row.from)} | ${escapeMarkdownTable(row.to)} |`);
    });

    lines.push('', '## Breaking changes to plan for', '');
    pair.breakingChanges.forEach((item) => lines.push(`- ${item}`));

    lines.push('', '## Environment variables', '');
    lines.push('| From | To | Note |', '| --- | --- | --- |');
    pair.envVars.forEach((envVar) => {
      const fromLabel = envVar.from === '—' ? '—' : `\`${envVar.from}\``;
      const toLabel = envVar.to === '—' ? '—' : `\`${envVar.to}\``;
      lines.push(`| ${escapeMarkdownTable(fromLabel)} | ${escapeMarkdownTable(toLabel)} | ${escapeMarkdownTable(envVar.note)} |`);
    });

    lines.push('', '## Step-by-step checklist', '');
    pair.steps.forEach((step, index) => {
      lines.push(`- [${done.has(index) ? 'x' : ' '}] **${index + 1}. ${step.title}**`);
      lines.push(`  ${step.detail}`, '');
    });

    lines.push('## Rollback path', '', pair.rollback, '');
    lines.push('---', '', 'Generated with AgentAltFinder. Pricing, limits, and API details are planning estimates; verify current vendor documentation before a production cutover.', '');
    return lines.join('\n');
  }

  async function copyMarkdown() {
    const pair = pairById.get(dialogPairId);
    if (!pair) return;
    const ok = await copyText(buildMarkdown(pair));
    if (ok) {
      showToast(`${tools[pair.from].name} → ${tools[pair.to].name} checklist copied as Markdown.`);
    } else {
      showToast('Copy failed. Use Download .md or copy from the dialog manually.');
    }
  }

  function downloadMarkdown() {
    const pair = pairById.get(dialogPairId);
    if (!pair) return;
    const markdown = buildMarkdown(pair);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'migration-checklist.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Downloaded migration-checklist.md');
  }

  /* ------------------------------------------------------------------------
     FAQ accordion & mobile navigation
     ------------------------------------------------------------------------ */

  function initFaq() {
    $$('.faq-question').forEach((button) => {
      button.addEventListener('click', () => {
        const expanded = button.getAttribute('aria-expanded') === 'true';
        const panelId = button.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : null;
        button.setAttribute('aria-expanded', String(!expanded));
        if (panel) panel.hidden = expanded;
      });
    });
  }

  function setMobileMenu(open) {
    if (!els.menuToggle || !els.mobileNav) return;
    els.menuToggle.setAttribute('aria-expanded', String(open));
    els.menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    els.mobileNav.hidden = !open;
  }

  function initMobileNav() {
    if (!els.menuToggle || !els.mobileNav) return;
    els.menuToggle.addEventListener('click', () => {
      setMobileMenu(els.menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', els.mobileNav).forEach((link) => {
      link.addEventListener('click', () => setMobileMenu(false));
    });
    document.addEventListener('click', (event) => {
      if (els.menuToggle.getAttribute('aria-expanded') !== 'true') return;
      if (els.menuToggle.contains(event.target) || els.mobileNav.contains(event.target)) return;
      setMobileMenu(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1200 && els.menuToggle.getAttribute('aria-expanded') === 'true') {
        setMobileMenu(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Event wiring
     ------------------------------------------------------------------------ */

  function wireEvents() {
    // Category filter
    els.categoryTabs.addEventListener('click', (event) => {
      const button = event.target.closest('[data-category]');
      if (!button) return;
      const category = button.dataset.category;
      setCategory(category);
      const next = els.categoryTabs.querySelector(`[data-category="${category}"]`);
      if (next) next.focus({ preventScroll: true });
    });

    // Source rail
    els.sourceList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-from]');
      if (!button) return;
      const fromId = button.dataset.from;
      chooseSource(fromId);
      const next = els.sourceList.querySelector(`.source-btn[data-from="${fromId}"]`);
      if (next) next.focus({ preventScroll: true });
    });

    // Alternative cards open the migration plan
    els.altGrid.addEventListener('click', (event) => {
      const card = event.target.closest('[data-pair]');
      if (!card) return;
      selectPair(card.dataset.pair, { openDialog: true, originEl: card });
    });

    // Compare panel — open plan button
    els.compareMount.addEventListener('click', (event) => {
      const button = event.target.closest('#openPlanBtn');
      if (!button) return;
      openDialog(getPair().id, button, false);
    });

    // Copy share link
    els.copyLinkTop.addEventListener('click', () => handleCopyLink(els.copyLinkTop));

    // Quick chips
    els.quickChips.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-from]');
      if (!chip) return;
      const fromId = chip.dataset.from;
      const outgoing = pairs.filter((p) => p.from === fromId);
      if (!outgoing.length) return;
      const pair = outgoing.find((p) => p.id === rememberedAlt.get(fromId)) || outgoing[0];
      if (state.category !== 'all' && tools[pair.from].category !== state.category) {
        state.category = 'all';
      }
      closeSuggestions();
      els.searchInput.value = '';
      selectPair(pair.id, { push: true });
      els.searchStatus.textContent = `Showing migration paths for ${tools[pair.from].name}.`;
      scrollToWorkspace();
    });

    // Search: typing + combobox keyboard
    els.searchInput.addEventListener('input', () => renderSuggestions(els.searchInput.value));
    els.searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (!els.searchInput.value.trim()) return;
        if (els.suggestions.hidden) renderSuggestions(els.searchInput.value);
        const count = state.suggestions.length;
        if (!count) return;
        event.preventDefault();
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        let next = state.activeSuggestion + delta;
        if (next < 0) next = count - 1;
        if (next >= count) next = 0;
        setActiveSuggestion(next);
      } else if (event.key === 'Enter') {
        if (!els.suggestions.hidden && state.activeSuggestion >= 0) {
          event.preventDefault();
          const toolId = state.suggestions[state.activeSuggestion];
          if (toolId) chooseToolFromSearch(toolId);
        }
      } else if (event.key === 'Escape') {
        if (!els.suggestions.hidden) {
          event.preventDefault();
          closeSuggestions();
        }
      } else if (event.key === 'Tab') {
        closeSuggestions();
      }
    });
    els.searchInput.addEventListener('focus', () => {
      if (els.searchInput.value.trim()) renderSuggestions(els.searchInput.value);
    });

    els.searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      handleSearchSubmit();
    });

    // Suggestions: keep focus on input when clicking with a mouse
    els.suggestions.addEventListener('mousedown', (event) => {
      if (event.target.closest('.suggestion')) event.preventDefault();
    });
    els.suggestions.addEventListener('click', (event) => {
      const option = event.target.closest('.suggestion');
      if (!option) return;
      chooseToolFromSearch(option.dataset.tool);
    });

    // Close suggestions on outside click
    document.addEventListener('click', (event) => {
      if (els.suggestions.hidden) return;
      if (event.target.closest('.search-combo')) return;
      closeSuggestions();
    });

    // "/" focuses the hero search
    document.addEventListener('keydown', (event) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const tag = target && target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (target && target.isContentEditable)) return;
      if (els.dialog.open) return;
      event.preventDefault();
      els.searchInput.focus({ preventScroll: true });
      els.searchPanel.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    });

    // Escape closes the mobile menu
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && els.menuToggle.getAttribute('aria-expanded') === 'true') {
        setMobileMenu(false);
        els.menuToggle.focus();
      }
    });

    // Dialog controls
    els.dialogClose.addEventListener('click', closeDialog);
    els.dialogCopy.addEventListener('click', copyMarkdown);
    els.dialogDownload.addEventListener('click', downloadMarkdown);
    els.dialog.addEventListener('close', handleDialogClosed);
    els.dialog.addEventListener('click', (event) => {
      if (event.target === els.dialog) closeDialog();
    });
    els.dialogBodyMount.addEventListener('change', handleChecklistChange);
    els.dialogBodyMount.addEventListener('click', (event) => {
      if (event.target.closest('#resetProgress')) resetDialogProgress();
    });

    // Back / forward navigation across comparison pairs
    window.addEventListener('popstate', () => {
      const pair = readPairFromLocation() || DEFAULT_PAIR;
      if (els.dialog.open) closeDialog();
      state.pairId = pair.id;
      state.fromId = pair.from;
      rememberedAlt.set(pair.from, pair.id);
      if (!inActiveCategory(pair)) state.category = 'all';
      renderWorkspace();
    });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */

  function init() {
    if (els.statPairs) els.statPairs.textContent = String(pairs.length);
    if (els.statTools) els.statTools.textContent = String(Object.keys(tools).length);
    if (els.statCategories) els.statCategories.textContent = String(categories.length);

    const fromUrl = readPairFromLocation();
    const initial = fromUrl || DEFAULT_PAIR;
    state.pairId = initial.id;
    state.fromId = initial.from;
    state.category = 'all';
    rememberedAlt.set(initial.from, initial.id);
    if (els.searchInput) els.searchInput.setAttribute('aria-haspopup', 'listbox');

    initFaq();
    initMobileNav();
    wireEvents();
    renderWorkspace();
    syncUrl(initial, 'replace');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
