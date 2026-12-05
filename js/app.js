/**
 * Main Event Website Logic — index.html
 * Dynamically renders all data from DoomsdayStore and syncs live with Admin edits.
 */

(function () {
  'use strict';

  const Store = window.DoomsdayStore;
  const { escapeHtml, sanitizeUrl } = Store;

  let currentScheduleFilter = 'all';
  let countdownInterval = null;

  function showToast(message) {
    const toast = document.getElementById('comicToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function formatHeroTitle(rawTitle) {
    const safe = escapeHtml(rawTitle || 'AVENGERS VS DOCTOR DOOM');
    // Highlight "VS" in a comic burst if present
    const vsRegex = /\s+VS\s+/i;
    if (vsRegex.test(safe)) {
      const parts = safe.split(vsRegex);
      return `<span class="avengers-word">${parts[0]}</span> <span class="vs-spark">VS</span> <span class="doom-word">${parts.slice(1).join(' VS ')}</span>`;
    }
    return safe;
  }

  function getFactionMeta(faction) {
    if (faction === 'avengers') {
      return { label: '🛡️ TEAM AVENGERS', cls: 'tag-avengers' };
    }
    if (faction === 'doom') {
      return { label: '⚡ TEAM DOCTOR DOOM', cls: 'tag-doom' };
    }
    return { label: '⭐ مشترك للجميع', cls: 'tag-both' };
  }

  function renderBattleMeter() {
    const regs = Store.getRegistrations();
    const avengersCount = regs.filter((r) => r.faction === 'avengers').length;
    const doomCount = regs.filter((r) => r.faction === 'doom').length;
    const total = regs.length;

    const avengersPct = total === 0 ? 50 : Math.round((avengersCount / total) * 100);

    const barEl = document.getElementById('battleBarAvengers');
    const avEl = document.getElementById('countAvengers');
    const doomEl = document.getElementById('countDoom');
    const totalEl = document.getElementById('totalRegisteredBadge');

    if (barEl) barEl.style.width = `${avengersPct}%`;
    if (avEl) avEl.textContent = String(avengersCount);
    if (doomEl) doomEl.textContent = String(doomCount);
    if (totalEl) totalEl.textContent = `${total} HEROES`;
  }

  function startCountdown(isoDateStr) {
    if (countdownInterval) clearInterval(countdownInterval);

    const targetTime = new Date(isoDateStr).getTime();

    function tick() {
      const now = Date.now();
      const diff = Number.isNaN(targetTime) ? 0 : Math.max(0, targetTime - now);

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      const pad = (n) => String(n).padStart(2, '0');
      const dEl = document.getElementById('cdDays');
      const hEl = document.getElementById('cdHours');
      const mEl = document.getElementById('cdMins');
      const sEl = document.getElementById('cdSecs');

      if (dEl) dEl.textContent = pad(days);
      if (hEl) hEl.textContent = pad(hours);
      if (mEl) mEl.textContent = pad(mins);
      if (sEl) sEl.textContent = pad(secs);
    }

    tick();
    countdownInterval = setInterval(tick, 1000);
  }

  function renderSchedule(scheduleItems) {
    const container = document.getElementById('scheduleList');
    if (!container) return;

    const filtered =
      currentScheduleFilter === 'all'
        ? scheduleItems
        : scheduleItems.filter((item) => item.faction === currentScheduleFilter);

    if (!filtered.length) {
      container.innerHTML = `
        <div class="comic-panel" style="text-align:center;">
          <strong>لا توجد فقرات في هذا التصنيف حالياً.</strong>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((item) => {
        const tag = getFactionMeta(item.faction);
        const factionClass = item.faction === 'avengers' ? 'faction-avengers' : 'faction-doom';
        return `
          <article class="comic-panel schedule-item ${factionClass}">
            <div class="schedule-time-badge">${escapeHtml(item.time)}</div>
            <div>
              <span class="faction-tag ${tag.cls}">${tag.label}</span>
              <h3 style="margin:0 0 0.35rem; font-size:1.25rem; font-weight:900;">${escapeHtml(item.title)}</h3>
              <p style="margin:0; font-weight:600;">${escapeHtml(item.description)}</p>
              <div class="schedule-meta">
                ${item.speaker ? `<span>🎙️ ${escapeHtml(item.speaker)}</span>` : ''}
                ${item.location ? `<span>📍 ${escapeHtml(item.location)}</span>` : ''}
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderAll() {
    const data = Store.getData();
    const s = data.settings;

    // Document title
    document.title = `${s.siteTitle || 'DOOMSDAY'} | فريق مبادرون × فريق ترياق`;

    // Announcement bar
    const annBar = document.getElementById('announcementBar');
    if (annBar) {
      if (s.announcementEnabled && s.announcementText) {
        annBar.textContent = s.announcementText;
        annBar.classList.remove('hidden');
      } else {
        annBar.classList.add('hidden');
      }
    }

    // Hero
    const heroImg = document.getElementById('heroBgArt');
    if (heroImg && s.heroImage) {
      heroImg.src = sanitizeUrl(s.heroImage);
    }

    document.getElementById('issueNumber').textContent = s.issueNumber || 'ISSUE #01';
    document.getElementById('heroSuperTitle').textContent = s.heroSuperTitle || '';
    document.getElementById('heroMainTitle').innerHTML = formatHeroTitle(s.heroMainTitle);
    document.getElementById('heroArabicTitle').textContent = s.heroArabicTitle || '';
    document.getElementById('heroSubtitle').textContent = s.heroSubtitle || '';
    document.getElementById('heroDateChip').textContent = s.dateDisplay || '';
    document.getElementById('heroTimeChip').textContent = s.timeDisplay || '';
    document.getElementById('heroVenueChip').textContent = s.venueName || '';

    startCountdown(s.eventDate);
    renderBattleMeter();

    // Story
    document.getElementById('storyBadge').textContent = data.story.badge || '';
    document.getElementById('storyTitle').textContent = data.story.title || '';
    document.getElementById('storyDescription').textContent = data.story.description || '';
    document.getElementById('avengersTitle').textContent = data.story.avengersTitle || '';
    document.getElementById('avengersDesc').textContent = data.story.avengersDesc || '';
    document.getElementById('doomTitle').textContent = data.story.doomTitle || '';
    document.getElementById('doomDesc').textContent = data.story.doomDesc || '';

    const highlightsEl = document.getElementById('highlightsStrip');
    if (highlightsEl) {
      highlightsEl.innerHTML = (data.story.highlights || [])
        .map(
          (h) => `
          <div class="highlight-card">
            <div class="highlight-num">${escapeHtml(h.number)}</div>
            <div class="highlight-label">${escapeHtml(h.label)}</div>
          </div>
        `
        )
        .join('');
    }

    // Organizers
    const orgGrid = document.getElementById('organizersGrid');
    if (orgGrid) {
      orgGrid.innerHTML = (data.organizers || [])
        .map((org) => {
          const panelTheme =
            org.theme === 'avengers'
              ? 'panel-avengers theme-avengers'
              : org.theme === 'doom'
              ? 'panel-doom theme-doom'
              : 'panel-gold';
          const hasLink = org.link && org.link !== '#';
          return `
            <article class="comic-panel org-card ${panelTheme}">
              <div class="org-header">
                <div class="org-icon-box">${escapeHtml(org.icon || '⚡')}</div>
                <div>
                  <h3 class="org-name">${escapeHtml(org.name)}</h3>
                  <span class="org-en comic-en">${escapeHtml(org.englishName || '')}</span>
                </div>
              </div>
              <span class="org-role-badge">${escapeHtml(org.role || '')}</span>
              <p style="margin:0; font-weight:600;">${escapeHtml(org.description || '')}</p>
              ${
                hasLink
                  ? `<a href="${sanitizeUrl(org.link)}" target="_blank" rel="noopener noreferrer" class="btn-comic btn-gold btn-sm" style="align-self:flex-start; margin-top:auto;">🌐 حساب الفريق</a>`
                  : ''
              }
            </article>
          `;
        })
        .join('');
    }

    // Schedule
    renderSchedule(data.schedule || []);

    // Activities
    const actGrid = document.getElementById('activitiesGrid');
    if (actGrid) {
      actGrid.innerHTML = (data.activities || [])
        .map((act) => {
          const tag = getFactionMeta(act.faction);
          const panelCls =
            act.faction === 'avengers'
              ? 'panel-avengers'
              : act.faction === 'doom'
              ? 'panel-doom'
              : 'panel-gold';
          return `
            <article class="comic-panel activity-card ${panelCls}">
              <div class="activity-top">
                <div class="activity-icon">${escapeHtml(act.icon || '💥')}</div>
                <span class="faction-tag ${tag.cls}">${tag.label}</span>
              </div>
              <div style="font-size:0.82rem; font-weight:800; color:#555;">${escapeHtml(act.category || '')}</div>
              <h3 style="margin:0; font-size:1.25rem; font-weight:900;">${escapeHtml(act.title)}</h3>
              <p style="margin:0; font-weight:600;">${escapeHtml(act.description)}</p>
              ${act.highlight ? `<div class="activity-highlight">⭐ ${escapeHtml(act.highlight)}</div>` : ''}
            </article>
          `;
        })
        .join('');
    }

    // Event Info
    document.getElementById('infoDate').textContent = s.dateDisplay || '';
    document.getElementById('infoTime').textContent = s.timeDisplay || '';
    document.getElementById('infoVenue').textContent = s.venueName || '';
    document.getElementById('infoAddress').textContent = s.venueAddress || '';
    document.getElementById('infoTicket').textContent = s.ticketType || '';
    document.getElementById('infoAudience').textContent = s.targetAudience || '';
    document.getElementById('infoPhone').textContent = s.contactPhone || '';
    document.getElementById('infoEmail').textContent = s.contactEmail || '';

    const mapBtn = document.getElementById('infoMapBtn');
    if (mapBtn) {
      if (s.mapUrl && s.mapUrl !== '#') {
        mapBtn.href = sanitizeUrl(s.mapUrl);
        mapBtn.style.display = 'inline-flex';
      } else {
        mapBtn.style.display = 'none';
      }
    }

    // FAQs
    const faqList = document.getElementById('faqList');
    if (faqList) {
      faqList.innerHTML = (data.faqs || [])
        .map(
          (faq, idx) => `
          <div class="faq-item ${idx === 0 ? 'open' : ''}">
            <button type="button" class="faq-question" aria-expanded="${idx === 0 ? 'true' : 'false'}">
              <span>${escapeHtml(faq.question)}</span>
              <span class="faq-toggle">${idx === 0 ? '−' : '+'}</span>
            </button>
            <div class="faq-answer">${escapeHtml(faq.answer)}</div>
          </div>
        `
        )
        .join('');
    }

    // Footer
    document.getElementById('footerNote').textContent = s.footerNote || '';
  }

  function setupInteractions() {
    // Mobile menu toggle
    const menuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');
    if (menuBtn && navLinks) {
      menuBtn.addEventListener('click', () => {
        navLinks.classList.toggle('open');
      });
      navLinks.addEventListener('click', (e) => {
        if (e.target.tagName === 'A') {
          navLinks.classList.remove('open');
        }
      });
    }

    // Schedule filter buttons
    document.querySelectorAll('[data-schedule-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-schedule-filter]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentScheduleFilter = btn.getAttribute('data-schedule-filter') || 'all';
        renderSchedule(Store.getData().schedule || []);
      });
    });

    // FAQ accordion (event delegation)
    const faqList = document.getElementById('faqList');
    if (faqList) {
      faqList.addEventListener('click', (e) => {
        const btn = e.target.closest('.faq-question');
        if (!btn) return;
        const item = btn.closest('.faq-item');
        const isOpen = item.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(isOpen));
        const toggle = btn.querySelector('.faq-toggle');
        if (toggle) toggle.textContent = isOpen ? '−' : '+';
      });
    }

    // Registration form
    const regForm = document.getElementById('registrationForm');
    if (regForm) {
      regForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value.trim();
        const phone = document.getElementById('regPhone').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const factionInput = regForm.querySelector('input[name="faction"]:checked');
        const faction = factionInput ? factionInput.value : 'avengers';
        const notes = document.getElementById('regNotes').value.trim();

        if (!name || !phone || !email) {
          showToast('⚠️ يرجى تعبئة جميع الحقول المطلوبة');
          return;
        }

        Store.addRegistration({ name, phone, email, faction, notes });
        renderBattleMeter();

        const factionArabic = faction === 'doom' ? 'فريق دكتور دووم (TEAM DOCTOR DOOM)' : 'فريق الأبطال (TEAM AVENGERS)';
        const successCard = document.getElementById('regSuccessCard');
        const successMsg = document.getElementById('regSuccessMsg');
        if (successMsg) {
          successMsg.textContent = `أهلاً بك يا ${name}! تم تسجيلك رسمياً في ${factionArabic}. نراك في ساحة DOOMSDAY!`;
        }
        if (successCard) {
          successCard.classList.add('show');
        }

        regForm.reset();
        showToast('💥 تم تأكيد تسجيلك في الفعالية بنجاح!');
      });
    }

    // Live sync when Admin edits data in another tab
    window.addEventListener('storage', (e) => {
      if (e.key === Store.STORAGE_KEY || e.key === Store.REGISTRATIONS_KEY) {
        renderAll();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    renderAll();
    setupInteractions();
    if (Store.isCloudEnabled()) {
      const res = await Store.syncFromCloud();
      if (res.ok) {
        renderAll();
      }
    }
  });
})();
