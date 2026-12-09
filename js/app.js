/**
 * Main Event Website Logic — index.html
 * Dynamically renders all data from DoomsdayStore + Supabase and powers cinematic motion.
 */

(function () {
  'use strict';

  const Store = window.DoomsdayStore;
  const { escapeHtml, sanitizeUrl } = Store;

  let currentScheduleFilter = 'all';
  let countdownInterval = null;
  let revealObserver = null;
  let pendingBoothCode = '';

  const ICONS = {
    mic: '<svg class="ui-icon" viewBox="0 0 24 24"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>',
    pin: '<svg class="ui-icon" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    shield: '<svg class="ui-icon ui-icon-lg" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    bolt: '<svg class="ui-icon ui-icon-lg" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    star: '<svg class="ui-icon ui-icon-lg" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    chevron: '<svg class="ui-icon" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>'
  };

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
    const vsRegex = /\s+VS\s+/i;
    if (vsRegex.test(safe)) {
      const parts = safe.split(vsRegex);
      return `<span class="avengers-word">${parts[0]}</span> <span class="vs-spark">VS</span> <span class="doom-word">${parts.slice(1).join(' VS ')}</span>`;
    }
    return safe;
  }

  function getFactionMeta(faction) {
    if (faction === 'avengers') {
      return { label: 'TEAM AVENGERS', cls: 'tag-avengers' };
    }
    if (faction === 'doom') {
      return { label: 'TEAM DOCTOR DOOM', cls: 'tag-doom' };
    }
    return { label: 'مشترك للجميع', cls: 'tag-both' };
  }

  function getCardSvg(faction) {
    if (faction === 'avengers') return ICONS.shield;
    if (faction === 'doom') return ICONS.bolt;
    return ICONS.star;
  }

  function observeReveals() {
    const targets = document.querySelectorAll('.reveal-el:not(.is-visible)');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      );
    }

    targets.forEach((el, idx) => {
      if (!el.style.transitionDelay) {
        el.style.transitionDelay = `${Math.min(idx * 55, 240)}ms`;
      }
      revealObserver.observe(el);
    });
  }

  function renderBattleMeter() {
    const players = Store.getPlayers();
    const avengersCount = players.filter((p) => p.faction === 'avengers').length;
    const doomCount = players.filter((p) => p.faction === 'doom').length;
    const total = players.length;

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

      const labelEl = document.querySelector('.countdown-label');
      if (labelEl) {
        labelEl.textContent =
          diff === 0 ? 'المواجهة انطلقت الآن — DOOMSDAY LIVE' : 'العد التنازلي لانطلاق المواجهة';
      }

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
      if (sEl) {
        const nextSec = pad(secs);
        if (sEl.textContent !== nextSec) {
          sEl.textContent = nextSec;
          sEl.classList.remove('tick');
          void sEl.offsetWidth;
          sEl.classList.add('tick');
        }
      }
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
          <article class="comic-panel schedule-item ${factionClass} reveal-el">
            <div class="schedule-time-badge">${escapeHtml(item.time)}</div>
            <div>
              <span class="faction-tag ${tag.cls}">${tag.label}</span>
              <h3 style="margin:0 0 0.35rem; font-size:1.2rem; font-weight:800;">${escapeHtml(item.title)}</h3>
              <p style="margin:0; font-weight:600; color:var(--text-muted);">${escapeHtml(item.description)}</p>
              <div class="schedule-meta">
                ${item.speaker ? `<span style="display:inline-flex;align-items:center;gap:0.35rem;">${ICONS.mic} ${escapeHtml(item.speaker)}</span>` : ''}
                ${item.location ? `<span style="display:inline-flex;align-items:center;gap:0.35rem;">${ICONS.pin} ${escapeHtml(item.location)}</span>` : ''}
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    observeReveals();
  }

  function renderAll() {
    const data = Store.getData();
    const s = data.settings;

    document.title = `${s.siteTitle || 'DOOMSDAY'} | فريق مبادرون × فريق ترياق`;

    const annBar = document.getElementById('announcementBar');
    if (annBar) {
      if (s.announcementEnabled && s.announcementText) {
        annBar.textContent = s.announcementText.replace(/[⚡🔥🛡️]/g, '').trim();
        annBar.classList.remove('hidden');
      } else {
        annBar.classList.add('hidden');
      }
    }

    document.getElementById('issueNumber').textContent = s.issueNumber || 'ISSUE #01';
    document.getElementById('heroSuperTitle').textContent = s.heroSuperTitle || '';
    const heroMainEl = document.getElementById('heroMainTitle');
    if (heroMainEl) heroMainEl.innerHTML = formatHeroTitle(s.heroMainTitle);
    document.getElementById('heroArabicTitle').textContent = s.heroArabicTitle || '';
    document.getElementById('heroSubtitle').textContent = s.heroSubtitle || '';
    document.getElementById('heroDateChip').textContent = s.dateDisplay || '';
    document.getElementById('heroTimeChip').textContent = s.timeDisplay || '';
    document.getElementById('heroVenueChip').textContent = s.venueName || '';

    startCountdown(s.eventDate);
    renderBattleMeter();

    // Story (optional if section removed)
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val || '';
    };
    setText('storyBadge', data.story.badge);
    setText('storyTitle', data.story.title);
    setText('storyDescription', data.story.description);
    setText('avengersTitle', data.story.avengersTitle);
    setText('avengersDesc', data.story.avengersDesc);
    setText('doomTitle', data.story.doomTitle);
    setText('doomDesc', data.story.doomDesc);

    const highlightsEl = document.getElementById('highlightsStrip');
    if (highlightsEl) {
      highlightsEl.innerHTML = (data.story.highlights || [])
        .map(
          (h) => `
          <div class="highlight-card reveal-el">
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
          const iconColor =
            org.theme === 'avengers'
              ? 'var(--avengers-red)'
              : org.theme === 'doom'
              ? 'var(--doom-green)'
              : '#fff';
          const hasLink = org.link && org.link !== '#';
          return `
            <article class="comic-panel org-card ${panelTheme} reveal-el">
              <div class="org-header">
                <div class="org-icon-box" style="color:${iconColor};">${getCardSvg(org.theme)}</div>
                <div>
                  <h3 class="org-name">${escapeHtml(org.name)}</h3>
                  <span class="org-en comic-en">${escapeHtml(org.englishName || '')}</span>
                </div>
              </div>
              <span class="org-role-badge">${escapeHtml(org.role || '')}</span>
              <p style="margin:0; font-weight:600; color:var(--text-muted);">${escapeHtml(org.description || '')}</p>
              ${
                hasLink
                  ? `<a href="${sanitizeUrl(org.link)}" target="_blank" rel="noopener noreferrer" class="btn-comic btn-gold btn-sm" style="align-self:flex-start; margin-top:auto;">حساب الفريق</a>`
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
          const iconColor =
            act.faction === 'avengers'
              ? 'var(--avengers-red)'
              : act.faction === 'doom'
              ? 'var(--doom-green)'
              : '#fff';
          return `
            <article class="comic-panel activity-card ${panelCls} reveal-el">
              <div class="activity-top">
                <div class="activity-icon" style="color:${iconColor};">${getCardSvg(act.faction)}</div>
                <span class="faction-tag ${tag.cls}">${tag.label}</span>
              </div>
              <div style="font-size:0.82rem; font-weight:700; color:var(--text-muted);">${escapeHtml(act.category || '')}</div>
              <h3 style="margin:0; font-size:1.2rem; font-weight:800;">${escapeHtml(act.title)}</h3>
              <p style="margin:0; font-weight:600; color:var(--text-muted);">${escapeHtml(act.description)}</p>
              ${act.highlight ? `<div class="activity-highlight">${escapeHtml(act.highlight)}</div>` : ''}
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

    // FAQs (smooth accordion)
    const faqList = document.getElementById('faqList');
    if (faqList) {
      faqList.innerHTML = (data.faqs || [])
        .map(
          (faq, idx) => `
          <div class="faq-item ${idx === 0 ? 'open' : ''} reveal-el">
            <button type="button" class="faq-question" aria-expanded="${idx === 0 ? 'true' : 'false'}">
              <span>${escapeHtml(faq.question)}</span>
              <span class="faq-toggle">${ICONS.chevron}</span>
            </button>
            <div class="faq-answer-wrap">
              <div class="faq-answer">${escapeHtml(faq.answer)}</div>
            </div>
          </div>
        `
        )
        .join('');
    }

    // Footer
    document.getElementById('footerNote').textContent = s.footerNote || '';

    renderPassportAndLeaderboard();
    observeReveals();
  }

  /* ================= PASSPORT & LEADERBOARD ================= */
  function renderPassportAndLeaderboard() {
    const data = Store.getData();
    const booths = data.booths || [];
    const players = Store.getPlayers();
    const currentPlayer = Store.getCurrentPlayer();

    // Update Navbar Player Pill
    const navPill = document.getElementById('playerNavBadge');
    if (navPill) {
      if (currentPlayer) {
        navPill.style.display = 'inline-flex';
        navPill.innerHTML = `<span class="player-dot ${currentPlayer.faction === 'doom' ? 'dot-doom' : 'dot-avengers'}"></span> ${escapeHtml(currentPlayer.name)} • <strong>${currentPlayer.points || 0}</strong>`;
      } else {
        navPill.style.display = 'none';
      }
    }

    // Update Passport Header
    const pNameEl = document.getElementById('passportPlayerName');
    const pFactionEl = document.getElementById('passportPlayerFaction');
    const pStampsEl = document.getElementById('passportStampsCount');
    const pPtsEl = document.getElementById('passportPointsVal');
    const pBarEl = document.getElementById('passportProgressBar');

    const visitedList = currentPlayer?.visitedBooths || [];
    const visitedIds = new Set(visitedList.map((v) => v.boothId));
    const visitedCodes = new Set(visitedList.map((v) => (v.code || '').toLowerCase()));
    const totalBooths = booths.length;
    const completedCount = booths.filter(
      (b) => visitedIds.has(b.id) || visitedCodes.has((b.code || '').toLowerCase())
    ).length;
    const progressPct = totalBooths > 0 ? Math.round((completedCount / totalBooths) * 100) : 0;

    const changeBtn = document.getElementById('changePlayerBtn');
    if (changeBtn) {
      if (!currentPlayer) {
        changeBtn.style.display = 'inline-flex';
        changeBtn.textContent = 'تسجيل الاسم';
      } else if (Store.hasUsedNameChange(currentPlayer.id)) {
        changeBtn.style.display = 'none';
      } else {
        changeBtn.style.display = 'inline-flex';
        changeBtn.textContent = 'تغيير الاسم (مرة واحدة)';
      }
    }

    if (pNameEl) pNameEl.textContent = currentPlayer ? currentPlayer.name : 'سجّل اسمك أولاً';
    if (pFactionEl) {
      if (!currentPlayer) {
        pFactionEl.className = 'faction-tag tag-both';
        pFactionEl.textContent = 'غير محدد';
      } else if (currentPlayer.faction === 'doom') {
        pFactionEl.className = 'faction-tag tag-doom comic-en';
        pFactionEl.textContent = 'TEAM DOOM';
      } else {
        pFactionEl.className = 'faction-tag tag-avengers comic-en';
        pFactionEl.textContent = 'TEAM AVENGERS';
      }
    }
    if (pStampsEl) pStampsEl.textContent = `${completedCount} / ${totalBooths}`;
    if (pPtsEl) pPtsEl.textContent = String(currentPlayer ? currentPlayer.points || 0 : 0);
    if (pBarEl) pBarEl.style.width = `${progressPct}%`;

    // Render Booths Passport Grid
    const boothsGrid = document.getElementById('passportBoothsGrid');
    if (boothsGrid) {
      if (!booths.length) {
        boothsGrid.innerHTML = `<div class="comic-panel" style="grid-column:1/-1; text-align:center;">لم يتم إضافة بوثات ألعاب بعد.</div>`;
      } else {
        boothsGrid.innerHTML = booths
          .map((booth) => {
            const stamp = visitedList.find(
              (v) => v.boothId === booth.id || (v.code || '').toLowerCase() === (booth.code || '').toLowerCase()
            );
            const isVisited = Boolean(stamp);
            const tag = getFactionMeta(booth.faction);
            const cardCls = isVisited
              ? booth.faction === 'avengers'
                ? 'passport-booth-card visited visited-avengers'
                : 'passport-booth-card visited visited-doom'
              : 'passport-booth-card locked';

            return `
              <article class="comic-panel ${cardCls}">
                <div class="passport-booth-top">
                  <span class="faction-tag ${tag.cls}">${tag.label}</span>
                  <span class="booth-points-pill">+${Number(booth.points) || 0} نقطة</span>
                </div>
                <h3 style="margin:0.4rem 0 0.3rem; font-size:1.15rem; font-weight:800;">${escapeHtml(booth.name)}</h3>
                <p style="margin:0 0 0.7rem; font-size:0.88rem; color:var(--text-muted); font-weight:600;">${escapeHtml(booth.description || '')}</p>
                <div class="passport-booth-footer">
                  <span style="font-size:0.8rem; color:var(--text-muted); display:inline-flex; align-items:center; gap:0.3rem;">
                    ${ICONS.pin} ${escapeHtml(booth.location || 'ساحة الفعالية')}
                  </span>
                  <span class="stamp-status ${isVisited ? 'is-stamped' : ''}">
                    ${isVisited ? 'تمت الزيارة' : 'لم تُزر بعد'}
                  </span>
                </div>
              </article>
            `;
          })
          .join('');
      }
    }

    // Team Points Showdown
    const avPts = players
      .filter((p) => p.faction === 'avengers')
      .reduce((sum, p) => sum + (Number(p.points) || 0), 0);
    const doomPts = players
      .filter((p) => p.faction === 'doom')
      .reduce((sum, p) => sum + (Number(p.points) || 0), 0);
    const totalPts = avPts + doomPts;
    const avPct = totalPts === 0 ? 50 : Math.round((avPts / totalPts) * 100);

    const lbAvEl = document.getElementById('lbAvengersPts');
    const lbDoomEl = document.getElementById('lbDoomPts');
    const lbBarEl = document.getElementById('lbTeamBarAvengers');
    if (lbAvEl) lbAvEl.textContent = String(avPts);
    if (lbDoomEl) lbDoomEl.textContent = String(doomPts);
    if (lbBarEl) lbBarEl.style.width = `${avPct}%`;

    // Podium Top 3
    const podiumEl = document.getElementById('leaderboardPodium');
    if (podiumEl) {
      const top3 = players.slice(0, 3);
      if (!top3.length) {
        podiumEl.innerHTML = '';
      } else {
        podiumEl.innerHTML = top3
          .map((p, i) => {
            const rank = i + 1;
            const rankCls = rank === 1 ? 'podium-first' : rank === 2 ? 'podium-second' : 'podium-third';
            const tag = getFactionMeta(p.faction);
            return `
              <div class="comic-panel podium-card ${rankCls}">
                <div class="podium-rank comic-en">#${rank}</div>
                <div class="podium-name">${escapeHtml(p.name)}</div>
                <span class="faction-tag ${tag.cls}" style="margin:0.35rem 0;">${tag.label}</span>
                <div class="podium-pts comic-en">${Number(p.points) || 0} <span>PTS</span></div>
                <div style="font-size:0.78rem; color:var(--text-muted);">${(p.visitedBooths || []).length} بوثات</div>
              </div>
            `;
          })
          .join('');
      }
    }

    // Leaderboard Table
    const tbody = document.getElementById('leaderboardTableBody');
    if (tbody) {
      const q = (document.getElementById('lbSearchInput')?.value || '').trim().toLowerCase();
      const ranked = players.map((p, idx) => ({ ...p, rank: idx + 1 }));
      const filtered = q ? ranked.filter((p) => (p.name || '').toLowerCase().includes(q)) : ranked;

      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:1.5rem; color:var(--text-muted);">لا يوجد لاعبون مسجلون في لوحة المتصدرين بعد.</td></tr>`;
      } else {
        tbody.innerHTML = filtered
          .map((p) => {
            const isMe = currentPlayer && p.id === currentPlayer.id;
            const tag = getFactionMeta(p.faction);
            return `
              <tr class="${isMe ? 'lb-row-me' : ''}">
                <td><strong class="comic-en">#${p.rank}</strong></td>
                <td><strong>${escapeHtml(p.name)}</strong> ${isMe ? '<span class="me-badge">أنت</span>' : ''}</td>
                <td><span class="faction-tag ${tag.cls}">${tag.label}</span></td>
                <td>${(p.visitedBooths || []).length} / ${totalBooths}</td>
                <td><strong class="comic-en" style="font-size:1.05rem; color:${p.faction === 'doom' ? 'var(--doom-green)' : '#ff6b6b'};">${Number(p.points) || 0}</strong></td>
              </tr>
            `;
          })
          .join('');
      }
    }
  }

  let gateMode = 'register'; // 'register' | 'rename'

  function openPlayerGate(prefillSide, mode) {
    const modal = document.getElementById('playerGateModal');
    if (!modal) return;
    gateMode = mode === 'rename' ? 'rename' : 'register';

    const titleEl = document.getElementById('gateModalTitle');
    const submitBtn = document.getElementById('gateSubmitBtn');
    const cancelBtn = document.getElementById('gateCancelBtn');
    const errEl = document.getElementById('gateErrorMsg');
    if (errEl) {
      errEl.style.display = 'none';
      errEl.textContent = '';
    }

    const phoneGroup = document.getElementById('gatePhoneGroup');
    const phoneInput = document.getElementById('gatePlayerPhone');

    if (gateMode === 'rename') {
      if (titleEl) titleEl.textContent = 'تغيير الاسم (مرة واحدة فقط)';
      if (submitBtn) submitBtn.textContent = 'حفظ الاسم الجديد';
      if (cancelBtn) cancelBtn.style.display = 'inline-flex';
      if (phoneGroup) phoneGroup.style.display = 'none';
      if (phoneInput) phoneInput.required = false;
    } else {
      if (titleEl) titleEl.textContent = 'سجّل اسمك لدخول الفعالية';
      if (submitBtn) submitBtn.textContent = 'دخول وتفعيل جواز الفعالية';
      if (cancelBtn) cancelBtn.style.display = 'none';
      if (phoneGroup) phoneGroup.style.display = 'flex';
      if (phoneInput) phoneInput.required = true;
    }

    if (prefillSide) {
      const radio = modal.querySelector(`input[name="gateFaction"][value="${prefillSide}"]`);
      if (radio) radio.checked = true;
    }
    const notice = document.getElementById('gatePendingBoothNotice');
    if (notice) {
      if (pendingBoothCode && gateMode === 'register') {
        notice.textContent = `تم رصد باركود البوث (${pendingBoothCode}) — سجّل اسمك لاحتساب الزيارة والنقاط فوراً`;
        notice.style.display = 'block';
      } else {
        notice.style.display = 'none';
      }
    }
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => document.getElementById('gatePlayerName')?.focus(), 100);
  }

  function closePlayerGate() {
    const modal = document.getElementById('playerGateModal');
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  async function processBoothVisit(code) {
    if (Store.isCloudEnabled()) {
      await Store.syncFromCloud();
    }
    const player = Store.getCurrentPlayer();
    if (!player) {
      pendingBoothCode = code;
      openPlayerGate();
      return;
    }

    const res = Store.visitBooth(player.id, code);
    if (!res.ok) {
      showToast('كود البوث غير صحيح أو غير موجود');
      return;
    }

    renderBattleMeter();
    renderPassportAndLeaderboard();
    const passportSec = document.getElementById('passport');
    if (passportSec) {
      passportSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (res.alreadyVisited) {
      showToast(`لقد قمت بزيارة "${res.booth.name}" مسبقاً`);
    } else {
      showToast(`تم ختم "${res.booth.name}" بنجاح! +${res.earned} نقطة`);
    }

    // Clean ?booth= from URL without reloading
    if (window.location.search.includes('booth=')) {
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, '', cleanUrl);
    }
  }

  /* ================= CINEMATIC MOTION ENGINE ================= */
  function initCinematicEffects() {
    // 1) Scroll progress bar
    const progressEl = document.getElementById('scrollProgress');
    if (progressEl) {
      window.addEventListener(
        'scroll',
        () => {
          const docH = document.documentElement.scrollHeight - window.innerHeight;
          const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
          progressEl.style.width = `${pct}%`;
        },
        { passive: true }
      );
    }

    // 2) Interactive 3D tilt + spotlight + ambient aura on DOOM & AVENGERS cards
    const isTouch = window.matchMedia('(hover: none)').matches;
    document.querySelectorAll('[data-tilt-card]').forEach((card) => {
      const side = card.getAttribute('data-tilt-card');
      const hoverClass = side === 'doom' ? 'theme-hover-doom' : 'theme-hover-avengers';

      card.addEventListener('mouseenter', () => {
        document.body.classList.add(hoverClass);
      });

      card.addEventListener('mouseleave', () => {
        document.body.classList.remove(hoverClass);
        card.style.transform = '';
      });

      if (!isTouch) {
        card.addEventListener('mousemove', (e) => {
          const rect = card.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const px = (x / rect.width) * 100;
          const py = (y / rect.height) * 100;

          const rotY = ((x / rect.width) - 0.5) * 9;
          const rotX = (0.5 - (y / rect.height)) * 9;

          card.style.setProperty('--mx', `${px}%`);
          card.style.setProperty('--my', `${py}%`);
          card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-5px)`;
        });
      }
    });

    // 3) Lightweight Ambient Embers Canvas (Green left / Red right)
    const canvas = document.getElementById('ambientCanvas');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const particleCount = window.innerWidth < 768 ? 22 : 42;
    const particles = [];

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }

    function createParticle(randomY) {
      const isDoom = Math.random() < 0.5;
      return {
        x: isDoom ? Math.random() * (w * 0.5) : w * 0.5 + Math.random() * (w * 0.5),
        y: randomY ? Math.random() * h : h + 12,
        r: Math.random() * 1.8 + 0.6,
        vy: -(Math.random() * 0.45 + 0.18),
        vx: (Math.random() - 0.5) * 0.25,
        alpha: Math.random() * 0.45 + 0.15,
        color: isDoom ? '70, 201, 84' : '229, 57, 53'
      };
    }

    resize();
    for (let i = 0; i < particleCount; i++) {
      particles.push(createParticle(true));
    }
    window.addEventListener('resize', resize, { passive: true });

    function loop() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -15) {
          particles[i] = createParticle(false);
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  function setupInteractions() {
    // Mandatory Player Entry Gate Form (with duplicate-name prevention & 1-time rename)
    const gateForm = document.getElementById('playerGateForm');
    if (gateForm) {
      gateForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('gateErrorMsg');
        const submitBtn = document.getElementById('gateSubmitBtn');
        const name = (document.getElementById('gatePlayerName')?.value || '').trim();
        const phone = (document.getElementById('gatePlayerPhone')?.value || '').trim();
        const faction = gateForm.querySelector('input[name="gateFaction"]:checked')?.value || 'doom';

        if (errEl) {
          errEl.style.display = 'none';
          errEl.textContent = '';
        }

        if (submitBtn) submitBtn.disabled = true;
        // Sync latest players from Supabase before duplicate check
        if (Store.isCloudEnabled()) {
          await Store.syncFromCloud();
        }
        if (submitBtn) submitBtn.disabled = false;

        let res;
        if (gateMode === 'rename') {
          const cur = Store.getCurrentPlayer();
          if (!cur) {
            res = Store.registerNewPlayer(name, faction, phone);
          } else {
            res = await Store.renameCurrentPlayer(cur.id, name, faction);
          }
        } else {
          res = Store.registerNewPlayer(name, faction, phone);
        }

        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error;
            errEl.style.display = 'block';
          }
          showToast(res.error);
          return;
        }

        closePlayerGate();
        renderBattleMeter();
        renderPassportAndLeaderboard();
        showToast(
          gateMode === 'rename'
            ? `تم تحديث اسمك إلى "${res.player.name}" بنجاح`
            : `أهلاً بك يا ${res.player.name} — تم تفعيل جوازك في الفعالية`
        );

        if (pendingBoothCode) {
          const codeToProcess = pendingBoothCode;
          pendingBoothCode = '';
          processBoothVisit(codeToProcess);
        }
      });
    }

    document.getElementById('gateCancelBtn')?.addEventListener('click', () => {
      if (Store.getCurrentPlayer()) {
        closePlayerGate();
      }
    });

    // Change player name (allowed once only)
    const changePlayerBtn = document.getElementById('changePlayerBtn');
    if (changePlayerBtn) {
      changePlayerBtn.addEventListener('click', () => {
        const cur = Store.getCurrentPlayer();
        if (!cur) {
          document.getElementById('gatePlayerName').value = '';
          openPlayerGate(null, 'register');
          return;
        }
        if (Store.hasUsedNameChange(cur.id)) {
          showToast('لقد استخدمت فرصتك الوحيدة لتغيير الاسم مسبقاً');
          return;
        }
        document.getElementById('gatePlayerName').value = cur.name;
        openPlayerGate(cur.faction, 'rename');
      });
    }

    const playerNavBadge = document.getElementById('playerNavBadge');
    if (playerNavBadge) {
      playerNavBadge.addEventListener('click', () => {
        document.getElementById('passport')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // Manual Booth Code Check-in
    const manualBoothForm = document.getElementById('manualBoothForm');
    if (manualBoothForm) {
      manualBoothForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('manualBoothCode');
        const code = (input?.value || '').trim();
        if (!code) {
          showToast('أدخل كود البوث أولاً');
          return;
        }
        processBoothVisit(code);
        if (input) input.value = '';
      });
    }

    // Leaderboard search
    const lbSearch = document.getElementById('lbSearchInput');
    if (lbSearch) {
      lbSearch.addEventListener('input', renderPassportAndLeaderboard);
    }

    // Quick "JOIN DOOM" / "JOIN AVENGERS" buttons on the hero split cards
    document.querySelectorAll('[data-choose-side]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const side = btn.getAttribute('data-choose-side') === 'doom' ? 'doom' : 'avengers';
        const cur = Store.getCurrentPlayer();
        if (!cur) {
          openPlayerGate(side, 'register');
          return;
        }
        document.getElementById('passport')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast(
          side === 'doom'
            ? 'أكمل زيارة بوثات DOOM واجمع النقاط لفريقك'
            : 'أكمل زيارة بوثات AVENGERS واجمع النقاط لفريقك'
        );
      });
    });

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
      });
    }

    window.addEventListener('storage', (e) => {
      if (e.key === Store.STORAGE_KEY || e.key === Store.REGISTRATIONS_KEY || e.key === Store.PLAYERS_KEY) {
        renderAll();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    // Check for ?booth=CODE from QR scan
    const params = new URLSearchParams(window.location.search);
    const scannedBooth = (params.get('booth') || '').trim();
    if (scannedBooth) {
      pendingBoothCode = scannedBooth;
    }

    renderAll();
    setupInteractions();
    initCinematicEffects();

    if (Store.isCloudEnabled()) {
      const res = await Store.syncFromCloud();
      if (res.ok) {
        renderAll();
      }

      // Auto-refresh live leaderboard & battle meter every 20s when tab is active
      setInterval(async () => {
        if (document.hidden) return;
        const syncRes = await Store.syncFromCloud();
        if (syncRes.ok) {
          renderBattleMeter();
          renderPassportAndLeaderboard();
        }
      }, 20000);
    }

    // Enforce mandatory name entry for first-time visitors
    const currentPlayer = Store.getCurrentPlayer();
    if (!currentPlayer) {
      openPlayerGate();
    } else if (pendingBoothCode) {
      const code = pendingBoothCode;
      pendingBoothCode = '';
      processBoothVisit(code);
    }
  });
})();
