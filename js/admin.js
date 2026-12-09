/**
 * Admin Control Panel Logic — admin.html
 * Complete CRUD for all Doomsday event content, registrations, and JSON/CSV backup.
 */

(function () {
  'use strict';

  const Store = window.DoomsdayStore;
  const { escapeHtml } = Store;
  const AUTH_SESSION_KEY = 'doomsday_admin_authed';
  const AUTH_ROLE_KEY = 'doomsday_admin_role';
  const POINTS_ONLY_ROLE = 'مسجل نقاط';

  function isPointsRecorderOnly() {
    return (sessionStorage.getItem(AUTH_ROLE_KEY) || '') === POINTS_ONLY_ROLE;
  }

  function applyRolePermissions() {
    const restricted = isPointsRecorderOnly();
    document.querySelectorAll('.admin-nav-btn').forEach((btn) => {
      const tab = btn.getAttribute('data-tab');
      if (restricted) {
        btn.style.display = tab === 'tab-points' ? 'flex' : 'none';
      } else {
        btn.style.display = 'flex';
      }
    });
    if (restricted) {
      switchTab('tab-points');
    } else {
      const hasActive = document.querySelector('.admin-tab.active');
      if (!hasActive) switchTab('tab-overview');
    }
  }

  function showToast(message) {
    const toast = document.getElementById('comicToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3000);
  }

  function switchTab(tabId) {
    if (isPointsRecorderOnly() && tabId !== 'tab-points') {
      tabId = 'tab-points';
    }
    document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.admin-nav-btn').forEach((b) => b.classList.remove('active'));

    const targetTab = document.getElementById(tabId);
    const targetBtn = document.querySelector(`.admin-nav-btn[data-tab="${tabId}"]`);
    if (targetTab) targetTab.classList.add('active');
    if (targetBtn) targetBtn.classList.add('active');

    if (window.innerWidth <= 960 && targetTab) {
      targetTab.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function refreshAllViews() {
    const data = Store.getData();
    const players = Store.getPlayers();

    // Overview stats (reflects live participants from initial entry)
    const avCount = players.filter((p) => p.faction === 'avengers').length;
    const doomCount = players.filter((p) => p.faction === 'doom').length;
    document.getElementById('statTotalReg').textContent = String(players.length);
    document.getElementById('statAvengersReg').textContent = String(avCount);
    document.getElementById('statDoomReg').textContent = String(doomCount);
    const boothsStatEl = document.getElementById('statBoothsCount');
    if (boothsStatEl) boothsStatEl.textContent = String((data.booths || []).length);
    const schStatEl = document.getElementById('statScheduleCount');
    if (schStatEl) schStatEl.textContent = String((data.schedule || []).length);
    const actStatEl = document.getElementById('statActivitiesCount');
    if (actStatEl) actStatEl.textContent = String((data.activities || []).length);

    // Populate General Form
    const s = data.settings;
    document.getElementById('setSiteTitle').value = s.siteTitle || '';
    document.getElementById('setIssueNumber').value = s.issueNumber || '';
    document.getElementById('setHeroSuperTitle').value = s.heroSuperTitle || '';
    document.getElementById('setHeroMainTitle').value = s.heroMainTitle || '';
    document.getElementById('setHeroArabicTitle').value = s.heroArabicTitle || '';
    document.getElementById('setHeroSubtitle').value = s.heroSubtitle || '';
    document.getElementById('setHeroImage').value = s.heroImage || '';
    document.getElementById('setEventDate').value = s.eventDate || '';
    document.getElementById('setDateDisplay').value = s.dateDisplay || '';
    document.getElementById('setTimeDisplay').value = s.timeDisplay || '';
    document.getElementById('setVenueName').value = s.venueName || '';
    document.getElementById('setVenueAddress').value = s.venueAddress || '';
    document.getElementById('setMapUrl').value = s.mapUrl || '';
    document.getElementById('setTicketType').value = s.ticketType || '';
    document.getElementById('setTargetAudience').value = s.targetAudience || '';
    document.getElementById('setContactPhone').value = s.contactPhone || '';
    document.getElementById('setContactEmail').value = s.contactEmail || '';
    document.getElementById('setAnnouncementEnabled').checked = Boolean(s.announcementEnabled);
    document.getElementById('setAnnouncementText').value = s.announcementText || '';
    document.getElementById('setFooterNote').value = s.footerNote || '';

    // Populate Story Form
    const st = data.story;
    document.getElementById('storyBadgeInput').value = st.badge || '';
    document.getElementById('storyTitleInput').value = st.title || '';
    document.getElementById('storyDescInput').value = st.description || '';
    document.getElementById('storyAvTitle').value = st.avengersTitle || '';
    document.getElementById('storyAvDesc').value = st.avengersDesc || '';
    document.getElementById('storyDoomTitle').value = st.doomTitle || '';
    document.getElementById('storyDoomDesc').value = st.doomDesc || '';

    const hl = st.highlights || [];
    for (let i = 0; i < 3; i++) {
      document.getElementById(`hlNum${i}`).value = hl[i]?.number || '';
      document.getElementById(`hlLbl${i}`).value = hl[i]?.label || '';
    }

    renderOrganizersList(data.organizers || []);
    renderScheduleList(data.schedule || []);
    renderActivitiesList(data.activities || []);
    renderFaqList(data.faqs || []);
    renderAdminsList(data.admins || []);
    renderBoothsList(data.booths || []);
    renderPointsList();
    renderAllPlayersTable();
    renderRegistrationsTable();
    updateCloudStatusUI();
  }

  function updateCloudStatusUI() {
    const badge = document.getElementById('cloudStatusBadge');
    const urlInput = document.getElementById('sbUrlInput');
    const keyInput = document.getElementById('sbKeyInput');
    const cfg = Store.getSupabaseConfig();
    if (urlInput && !urlInput.value && cfg.url) urlInput.value = cfg.url;
    if (keyInput && !keyInput.value && cfg.anonKey) keyInput.value = cfg.anonKey;

    if (!badge) return;
    if (Store.isCloudEnabled()) {
      badge.textContent = '🟢 متصل بـ Supabase';
      badge.style.background = 'var(--doom-green)';
      badge.style.color = 'var(--ink)';
    } else {
      badge.textContent = '🟡 وضع محلي (Local)';
      badge.style.background = 'var(--stark-gold)';
      badge.style.color = 'var(--ink)';
    }
  }

  /* ================= ORGANIZERS ================= */
  function renderOrganizersList(list) {
    const el = document.getElementById('adminOrgList');
    if (!list.length) {
      el.innerHTML = '<div class="comic-panel">لا توجد فرق منظمة مضافة حالياً.</div>';
      return;
    }
    el.innerHTML = list
      .map(
        (org) => `
        <div class="admin-item-row">
          <div>
            <strong>${escapeHtml(org.icon || '⚡')} ${escapeHtml(org.name)}</strong>
            <span style="color:var(--text-muted); font-size:0.85rem; margin-inline-start:0.5rem;">(${escapeHtml(org.role || '')})</span>
            <div style="font-size:0.88rem; color:var(--text-muted); margin-top:0.25rem;">${escapeHtml(org.description || '')}</div>
          </div>
          <div class="admin-item-actions">
            <button type="button" class="btn-comic btn-gold btn-sm" data-edit-org="${escapeHtml(org.id)}">✏️ تعديل</button>
            <button type="button" class="btn-comic btn-red btn-sm" data-del-org="${escapeHtml(org.id)}">🗑️ حذف</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  /* ================= SCHEDULE ================= */
  function renderScheduleList(list) {
    const el = document.getElementById('adminScheduleList');
    if (!list.length) {
      el.innerHTML = '<div class="comic-panel">لا توجد فقرات في الجدول حالياً.</div>';
      return;
    }
    el.innerHTML = list
      .map(
        (item, idx) => `
        <div class="admin-item-row">
          <div>
            <span class="faction-tag ${item.faction === 'avengers' ? 'tag-avengers' : item.faction === 'doom' ? 'tag-doom' : 'tag-both'}">
              ${escapeHtml(item.time)}
            </span>
            <strong style="margin-inline-start:0.4rem;">${escapeHtml(item.title)}</strong>
            <div style="font-size:0.86rem; color:var(--text-muted); margin-top:0.25rem;">
              ${escapeHtml(item.speaker || '')} ${item.location ? '• ' + escapeHtml(item.location) : ''}
            </div>
          </div>
          <div class="admin-item-actions">
            ${idx > 0 ? `<button type="button" class="btn-comic btn-paper btn-sm" data-move-sch="${idx}" data-dir="-1" title="تحريك لأعلى">⬆️</button>` : ''}
            ${idx < list.length - 1 ? `<button type="button" class="btn-comic btn-paper btn-sm" data-move-sch="${idx}" data-dir="1" title="تحريك لأسفل">⬇️</button>` : ''}
            <button type="button" class="btn-comic btn-gold btn-sm" data-edit-sch="${escapeHtml(item.id)}">✏️ تعديل</button>
            <button type="button" class="btn-comic btn-red btn-sm" data-del-sch="${escapeHtml(item.id)}">🗑️ حذف</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  /* ================= ACTIVITIES ================= */
  function renderActivitiesList(list) {
    const el = document.getElementById('adminActivitiesList');
    if (!list.length) {
      el.innerHTML = '<div class="comic-panel">لا توجد تحديات مضافة حالياً.</div>';
      return;
    }
    el.innerHTML = list
      .map(
        (act) => `
        <div class="admin-item-row">
          <div>
            <strong>${escapeHtml(act.icon || '⚔️')} ${escapeHtml(act.title)}</strong>
            <span style="color:var(--text-muted); font-size:0.85rem; margin-inline-start:0.5rem;">[${escapeHtml(act.category || '')}]</span>
            <div style="font-size:0.88rem; color:var(--text-muted); margin-top:0.25rem;">${escapeHtml(act.description || '')}</div>
          </div>
          <div class="admin-item-actions">
            <button type="button" class="btn-comic btn-gold btn-sm" data-edit-act="${escapeHtml(act.id)}">✏️ تعديل</button>
            <button type="button" class="btn-comic btn-red btn-sm" data-del-act="${escapeHtml(act.id)}">🗑️ حذف</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  /* ================= FAQS ================= */
  function renderFaqList(list) {
    const el = document.getElementById('adminFaqList');
    if (!list.length) {
      el.innerHTML = '<div class="comic-panel">لا توجد أسئلة شائعة مضافة حالياً.</div>';
      return;
    }
    el.innerHTML = list
      .map(
        (faq) => `
        <div class="admin-item-row">
          <div>
            <strong>❓ ${escapeHtml(faq.question)}</strong>
            <div style="font-size:0.88rem; color:var(--text-muted); margin-top:0.25rem;">${escapeHtml(faq.answer)}</div>
          </div>
          <div class="admin-item-actions">
            <button type="button" class="btn-comic btn-gold btn-sm" data-edit-faq="${escapeHtml(faq.id)}">✏️ تعديل</button>
            <button type="button" class="btn-comic btn-red btn-sm" data-del-faq="${escapeHtml(faq.id)}">🗑️ حذف</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  function exportPlayersCsv() {
    const players = Store.getPlayers();
    const headers = ['المركز', 'الاسم', 'رقم الجوال', 'الفصيل', 'النقاط', 'عدد البوثات المزارة', 'تاريخ التسجيل'];
    const csvEscape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = players.map((p, i) => [
      i + 1,
      p.name,
      p.phone || '',
      p.faction === 'doom' ? 'TEAM DOCTOR DOOM' : 'TEAM AVENGERS',
      Number(p.points) || 0,
      (p.visitedBooths || []).length,
      p.createdAt || ''
    ]);

    const csvContent = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doomsday-participants-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تصدير قائمة جميع المشاركين بنجاح');
  }

  /* ================= REGISTRATIONS ================= */
  function renderRegistrationsTable() {
    const tbody = document.getElementById('adminRegTableBody');
    if (!tbody) return;
    const query = (document.getElementById('regSearchInput').value || '').trim().toLowerCase();
    const factionFilter = document.getElementById('regFactionFilter').value || 'all';

    let regs = Store.getRegistrations();
    if (factionFilter !== 'all') {
      regs = regs.filter((r) => r.faction === factionFilter);
    }
    if (query) {
      regs = regs.filter(
        (r) =>
          (r.name || '').toLowerCase().includes(query) ||
          (r.email || '').toLowerCase().includes(query) ||
          (r.phone || '').toLowerCase().includes(query)
      );
    }

    if (!regs.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:1.5rem;">لا يوجد مسجلون مطابقون للبحث.</td></tr>`;
      return;
    }

    tbody.innerHTML = regs
      .map((r) => {
        const dt = r.createdAt ? new Date(r.createdAt).toLocaleString('ar-SA') : '-';
        const tag =
          r.faction === 'doom'
            ? '<span class="faction-tag tag-doom">⚡ DOOM</span>'
            : '<span class="faction-tag tag-avengers">🛡️ AVENGERS</span>';
        return `
          <tr>
            <td>${escapeHtml(r.name)}</td>
            <td>${tag}</td>
            <td dir="ltr">${escapeHtml(r.phone)}</td>
            <td dir="ltr">${escapeHtml(r.email)}</td>
            <td>${escapeHtml(r.notes || '—')}</td>
            <td style="font-size:0.82rem;">${escapeHtml(dt)}</td>
            <td>
              <button type="button" class="btn-comic btn-red btn-sm" data-del-reg="${escapeHtml(r.id)}">🗑️</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function exportRegistrationsCsv() {
    const regs = Store.getRegistrations();
    const headers = ['الاسم', 'الفصيل', 'الجوال', 'البريد الإلكتروني', 'ملاحظات', 'تاريخ التسجيل'];
    const csvEscape = (val) => `"${String(val || '').replace(/"/g, '""')}"`;

    const rows = regs.map((r) => [
      r.name,
      r.faction === 'doom' ? 'TEAM DOCTOR DOOM' : 'TEAM AVENGERS',
      r.phone,
      r.email,
      r.notes,
      r.createdAt
    ]);

    const csvContent = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doomsday-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('📥 تم تصدير قائمة المسجلين بنجاح!');
  }

  /* ================= BOOTHS & QR GENERATOR ================= */
  let activeQrBooth = null;

  function getQrBaseUrl() {
    const input = document.getElementById('qrBaseUrlInput');
    if (input && input.value.trim()) {
      return input.value.trim().replace(/\?.*$/, '');
    }
    const loc = window.location;
    const base = `${loc.origin}${loc.pathname.replace(/admin\.html$/i, 'index.html')}`;
    if (input && !input.value) input.value = base;
    return base;
  }

  function renderBoothsList(list) {
    const el = document.getElementById('adminBoothsList');
    if (!el) return;
    getQrBaseUrl();
    if (!list.length) {
      el.innerHTML = '<div class="comic-panel">لا توجد بوثات ألعاب مضافة حالياً.</div>';
      return;
    }
    el.innerHTML = list
      .map((b) => {
        const tagCls = b.faction === 'avengers' ? 'tag-avengers' : b.faction === 'doom' ? 'tag-doom' : 'tag-both';
        return `
          <div class="admin-item-row">
            <div>
              <strong>${escapeHtml(b.name)}</strong>
              <span class="faction-tag ${tagCls}" style="margin-inline-start:0.45rem;" dir="ltr">${escapeHtml(b.code)}</span>
              <span class="faction-tag tag-both" style="margin-inline-start:0.35rem;">+${Number(b.points) || 0} نقطة</span>
              <div style="font-size:0.86rem; color:var(--text-muted); margin-top:0.25rem;">
                ${escapeHtml(b.location || '')} ${b.description ? '— ' + escapeHtml(b.description) : ''}
              </div>
            </div>
            <div class="admin-item-actions">
              <button type="button" class="btn-comic btn-green btn-sm" data-qr-booth="${escapeHtml(b.id)}">توليد باركود QR</button>
              <button type="button" class="btn-comic btn-gold btn-sm" data-edit-booth="${escapeHtml(b.id)}">تعديل</button>
              <button type="button" class="btn-comic btn-red btn-sm" data-del-booth="${escapeHtml(b.id)}">حذف</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function openQrPreview(booth) {
    activeQrBooth = booth;
    const card = document.getElementById('qrPreviewCard');
    const titleEl = document.getElementById('qrPreviewTitle');
    const codeEl = document.getElementById('qrPreviewCode');
    const host = document.getElementById('qrCanvasHost');
    const urlInput = document.getElementById('qrPreviewUrl');
    if (!card || !host) return;

    const baseUrl = getQrBaseUrl();
    const scanUrl = `${baseUrl}?booth=${encodeURIComponent(booth.code)}`;

    titleEl.textContent = booth.name;
    codeEl.textContent = `CODE: ${booth.code} • +${Number(booth.points) || 0} PTS`;
    urlInput.value = scanUrl;
    host.innerHTML = '';

    if (typeof window.QRCode === 'function') {
      new window.QRCode(host, {
        text: scanUrl,
        width: 220,
        height: 220,
        colorDark: '#050608',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.H
      });
    } else {
      host.innerHTML = '<div style="color:#000; padding:1rem;">تعذر تحميل مكتبة QRCode (تحقق من الإنترنت)</div>';
    }

    card.style.display = 'block';
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function downloadActiveQrPng() {
    if (!activeQrBooth) return;
    const host = document.getElementById('qrCanvasHost');
    const qrCanvas = host?.querySelector('canvas');
    const qrImg = host?.querySelector('img');
    const source = qrCanvas || qrImg;
    if (!source) {
      showToast('لم يتم توليد الباركود بعد');
      return;
    }

    const out = document.createElement('canvas');
    out.width = 420;
    out.height = 520;
    const ctx = out.getContext('2d');

    ctx.fillStyle = '#090b0f';
    ctx.fillRect(0, 0, out.width, out.height);

    ctx.strokeStyle = activeQrBooth.faction === 'avengers' ? '#e53935' : '#46c954';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, out.width - 24, out.height - 24);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOOMSDAY • EVENT PASSPORT', out.width / 2, 54);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(85, 78, 250, 250);
    ctx.drawImage(source, 100, 93, 220, 220);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(activeQrBooth.name, out.width / 2, 378);

    ctx.fillStyle = activeQrBooth.faction === 'avengers' ? '#ff6b6b' : '#46c954';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`CODE: ${activeQrBooth.code}  |  +${Number(activeQrBooth.points) || 0} PTS`, out.width / 2, 418);

    ctx.fillStyle = '#9aa1b0';
    ctx.font = '15px sans-serif';
    ctx.fillText('امسح الباركود بكاميرا الجوال لختم البوث', out.width / 2, 464);

    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `doomsday-qr-${activeQrBooth.code}.png`;
    a.click();
    showToast('تم تحميل صورة الباركود الجاهزة للطباعة');
  }

  /* ================= ADD POINTS & LEADERBOARD ADMIN ================= */
  function renderPointsList() {
    const el = document.getElementById('adminPointsList');
    if (!el) return;

    const query = (document.getElementById('pointsSearchInput')?.value || '').trim().toLowerCase();
    const factionFilter = document.getElementById('pointsFactionFilter')?.value || 'all';

    let players = Store.getPlayers().map((p, idx) => ({ ...p, rank: idx + 1 }));
    if (factionFilter !== 'all') {
      players = players.filter((p) => p.faction === factionFilter);
    }
    if (query) {
      players = players.filter(
        (p) =>
          (p.name || '').toLowerCase().includes(query) ||
          (p.phone || '').toLowerCase().includes(query)
      );
    }

    if (!players.length) {
      el.innerHTML = '<div class="comic-panel" style="text-align:center; color:var(--text-muted);">لا يوجد مشاركون مطابقون للبحث حالياً.</div>';
      return;
    }

    el.innerHTML = players
      .map((p) => {
        const tag =
          p.faction === 'doom'
            ? '<span class="faction-tag tag-doom">TEAM DOOM</span>'
            : '<span class="faction-tag tag-avengers">TEAM AVENGERS</span>';
        const phoneHtml = p.phone
          ? `<span style="color:var(--text-muted); font-size:0.86rem; margin-inline-start:0.5rem;" dir="ltr">${escapeHtml(p.phone)}</span>`
          : '';
        return `
          <div class="admin-item-row points-player-row">
            <div>
              <span class="comic-en" style="color:var(--text-muted); margin-inline-end:0.45rem;">#${p.rank}</span>
              <strong style="font-size:1.05rem;">${escapeHtml(p.name)}</strong>
              ${phoneHtml}
              <span style="margin-inline-start:0.45rem;">${tag}</span>
              <div style="font-size:0.84rem; color:var(--text-muted); margin-top:0.25rem;">
                النقاط الحالية: <strong style="color:#fff; font-size:1rem;">${Number(p.points) || 0}</strong>
                • البوثات المزارة: <strong>${(p.visitedBooths || []).length}</strong>
              </div>
            </div>

            <div class="points-actions-bar">
              <button type="button" class="btn-comic btn-green btn-sm" data-add-pts="${escapeHtml(p.id)}" data-delta="10">+10</button>
              <button type="button" class="btn-comic btn-green btn-sm" data-add-pts="${escapeHtml(p.id)}" data-delta="25">+25</button>
              <button type="button" class="btn-comic btn-green btn-sm" data-add-pts="${escapeHtml(p.id)}" data-delta="50">+50</button>
              <button type="button" class="btn-comic btn-gold btn-sm" data-add-pts="${escapeHtml(p.id)}" data-delta="100">+100</button>
              <div class="custom-pts-group">
                <input type="number" class="comic-input custom-pts-input" data-custom-pts-input="${escapeHtml(p.id)}" placeholder="+/-" dir="ltr" />
                <button type="button" class="btn-comic btn-paper btn-sm" data-apply-custom-pts="${escapeHtml(p.id)}">تطبيق</button>
              </div>
              ${isPointsRecorderOnly() ? '' : `<button type="button" class="btn-comic btn-red btn-sm" data-del-player="${escapeHtml(p.id)}" title="حذف اللاعب">حذف</button>`}
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* ================= ALL PARTICIPANTS TABLE ================= */
  function renderAllPlayersTable() {
    const tbody = document.getElementById('allPlayersTableBody');
    const countEl = document.getElementById('allPlayersTotalCount');
    if (!tbody) return;

    const query = (document.getElementById('allPlayersSearchInput')?.value || '').trim().toLowerCase();
    const factionFilter = document.getElementById('allPlayersFactionFilter')?.value || 'all';
    const totalBooths = (Store.getData().booths || []).length;

    let players = Store.getPlayers();
    if (countEl) countEl.textContent = String(players.length);

    if (factionFilter !== 'all') {
      players = players.filter((p) => p.faction === factionFilter);
    }
    if (query) {
      players = players.filter(
        (p) =>
          (p.name || '').toLowerCase().includes(query) ||
          (p.phone || '').toLowerCase().includes(query)
      );
    }

    if (!players.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:1.5rem; color:var(--text-muted);">لا يوجد مشاركون مطابقون للبحث.</td></tr>`;
      return;
    }

    tbody.innerHTML = players
      .map((p, idx) => {
        const dt = p.createdAt ? new Date(p.createdAt).toLocaleString('ar-SA') : '—';
        const tag =
          p.faction === 'doom'
            ? '<span class="faction-tag tag-doom">TEAM DOOM</span>'
            : '<span class="faction-tag tag-avengers">TEAM AVENGERS</span>';
        return `
          <tr>
            <td><strong class="comic-en">#${idx + 1}</strong></td>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td dir="ltr">${escapeHtml(p.phone || '—')}</td>
            <td>${tag}</td>
            <td>${(p.visitedBooths || []).length} / ${totalBooths}</td>
            <td><strong class="comic-en" style="color:${p.faction === 'doom' ? 'var(--doom-green)' : '#ff6b6b'};">${Number(p.points) || 0}</strong></td>
            <td style="font-size:0.82rem; color:var(--text-muted);">${escapeHtml(dt)}</td>
            <td>
              <button type="button" class="btn-comic btn-red btn-sm" data-del-all-player="${escapeHtml(p.id)}">حذف</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  /* ================= ADMINS ================= */
  function renderAdminsList(list) {
    const el = document.getElementById('adminAccountsList');
    if (!el) return;
    if (!list.length) {
      el.innerHTML = '<div class="comic-panel">لا يوجد أدمنية حالياً.</div>';
      return;
    }
    el.innerHTML = list
      .map(
        (adm) => `
        <div class="admin-item-row">
          <div>
            <strong>👤 ${escapeHtml(adm.name)}</strong>
            <span class="faction-tag tag-both" style="margin-inline-start:0.5rem;">${escapeHtml(adm.role || 'أدمن')}</span>
            <div style="font-size:0.86rem; color:var(--text-muted); margin-top:0.25rem;" dir="ltr">
              Username: <strong>${escapeHtml(adm.username)}</strong>
            </div>
          </div>
          <div class="admin-item-actions">
            <button type="button" class="btn-comic btn-gold btn-sm" data-edit-adm="${escapeHtml(adm.id)}">✏️ تعديل</button>
            <button type="button" class="btn-comic btn-red btn-sm" data-del-adm="${escapeHtml(adm.id)}">🗑️ حذف</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  /* ================= AUTH ================= */
  function showAdminShell() {
    document.getElementById('adminLoginScreen').style.display = 'none';
    document.getElementById('adminShell').style.display = 'grid';
    const currentName = sessionStorage.getItem('doomsday_admin_name') || 'المدير العام';
    const currentRole = sessionStorage.getItem(AUTH_ROLE_KEY) || '';
    const badge = document.getElementById('currentAdminBadge');
    if (badge) {
      badge.textContent = currentRole ? `${currentName} (${currentRole})` : currentName;
    }
    applyRolePermissions();
    refreshAllViews();
  }

  function showLoginScreen() {
    document.getElementById('adminShell').style.display = 'none';
    document.getElementById('adminLoginScreen').style.display = 'flex';
  }

  function initAdmin() {
    // Auth check
    if (sessionStorage.getItem(AUTH_SESSION_KEY) === '1') {
      showAdminShell();
    } else {
      showLoginScreen();
    }

    document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const inputUser = (document.getElementById('adminUserInput').value || '').trim().toLowerCase();
      const inputPass = document.getElementById('adminPassInput').value;
      const errEl = document.getElementById('loginErrorMsg');

      // Sync latest admins from Supabase before checking login
      if (Store.isCloudEnabled()) {
        await Store.syncFromCloud();
      }

      const data = Store.getData();
      const admins = data.admins || [];

      const matched = admins.find(
        (a) => (a.username || '').trim().toLowerCase() === inputUser && a.password === inputPass
      );

      // Backward compatibility fallback for default password on 'admin'
      const fallbackOk =
        !matched &&
        inputUser === 'admin' &&
        inputPass === (data.settings.adminPassword || 'doomsday2026');

      if (matched || fallbackOk) {
        sessionStorage.setItem(AUTH_SESSION_KEY, '1');
        sessionStorage.setItem('doomsday_admin_name', matched ? matched.name : 'المدير العام');
        sessionStorage.setItem(AUTH_ROLE_KEY, matched ? matched.role || 'مدير عام — صلاحية كاملة' : 'مدير عام — صلاحية كاملة');
        errEl.style.display = 'none';
        document.getElementById('adminPassInput').value = '';
        showAdminShell();
        if (!isPointsRecorderOnly()) {
          switchTab('tab-overview');
        }
        showToast(`مرحباً بك يا ${matched ? matched.name : 'المدير العام'}`);
      } else {
        errEl.style.display = 'block';
      }
    });

    document.getElementById('adminLogoutBtn').addEventListener('click', () => {
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      sessionStorage.removeItem('doomsday_admin_name');
      sessionStorage.removeItem(AUTH_ROLE_KEY);
      showLoginScreen();
    });

    // Sidebar navigation & quick jump buttons
    document.querySelectorAll('.admin-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });
    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-jump-tab')));
    });

    // Hero image file upload -> base64
    document.getElementById('setHeroImageFile').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 2.5 * 1024 * 1024) {
        showToast('⚠️ حجم الصورة كبير جداً (الحد الأقصى 2.5 ميجا)');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        document.getElementById('setHeroImage').value = reader.result;
        showToast('🖼️ تم تحميل الصورة! اضغط "حفظ جميع الإعدادات" لتطبيقها.');
      };
      reader.readAsDataURL(file);
    });

    // Save General Settings
    document.getElementById('generalForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Store.getData();
      data.settings = Object.assign({}, data.settings, {
        siteTitle: document.getElementById('setSiteTitle').value.trim(),
        issueNumber: document.getElementById('setIssueNumber').value.trim(),
        heroSuperTitle: document.getElementById('setHeroSuperTitle').value.trim(),
        heroMainTitle: document.getElementById('setHeroMainTitle').value.trim(),
        heroArabicTitle: document.getElementById('setHeroArabicTitle').value.trim(),
        heroSubtitle: document.getElementById('setHeroSubtitle').value.trim(),
        heroImage: document.getElementById('setHeroImage').value.trim() || 'assets/hero-clash.jpg',
        eventDate: document.getElementById('setEventDate').value,
        dateDisplay: document.getElementById('setDateDisplay').value.trim(),
        timeDisplay: document.getElementById('setTimeDisplay').value.trim(),
        venueName: document.getElementById('setVenueName').value.trim(),
        venueAddress: document.getElementById('setVenueAddress').value.trim(),
        mapUrl: document.getElementById('setMapUrl').value.trim(),
        ticketType: document.getElementById('setTicketType').value.trim(),
        targetAudience: document.getElementById('setTargetAudience').value.trim(),
        contactPhone: document.getElementById('setContactPhone').value.trim(),
        contactEmail: document.getElementById('setContactEmail').value.trim(),
        announcementEnabled: document.getElementById('setAnnouncementEnabled').checked,
        announcementText: document.getElementById('setAnnouncementText').value.trim(),
        footerNote: document.getElementById('setFooterNote').value.trim()
      });

      if (Store.saveData(data)) {
        showToast('✅ تم حفظ الإعدادات الأساسية بنجاح!');
      } else {
        showToast('❌ تعذر الحفظ (قد تكون الصورة المرفوعة كبيرة جداً)');
      }
    });

    // Save Story
    document.getElementById('storyForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Store.getData();
      data.story = {
        badge: document.getElementById('storyBadgeInput').value.trim(),
        title: document.getElementById('storyTitleInput').value.trim(),
        description: document.getElementById('storyDescInput').value.trim(),
        avengersTitle: document.getElementById('storyAvTitle').value.trim(),
        avengersDesc: document.getElementById('storyAvDesc').value.trim(),
        doomTitle: document.getElementById('storyDoomTitle').value.trim(),
        doomDesc: document.getElementById('storyDoomDesc').value.trim(),
        highlights: [0, 1, 2].map((i) => ({
          number: document.getElementById(`hlNum${i}`).value.trim(),
          label: document.getElementById(`hlLbl${i}`).value.trim()
        }))
      };
      Store.saveData(data);
      showToast('✅ تم حفظ قصة الفعالية بنجاح!');
    });

    // Organizers CRUD
    function resetOrgForm() {
      document.getElementById('orgForm').reset();
      document.getElementById('orgEditId').value = '';
      document.getElementById('orgFormHeading').textContent = '➕ إضافة فريق منظم أو شريك';
      document.getElementById('orgCancelBtn').style.display = 'none';
    }

    document.getElementById('orgCancelBtn').addEventListener('click', resetOrgForm);
    document.getElementById('orgForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Store.getData();
      const editId = document.getElementById('orgEditId').value;
      const payload = {
        id: editId || Store.generateId('org'),
        name: document.getElementById('orgName').value.trim(),
        englishName: document.getElementById('orgEnglishName').value.trim(),
        role: document.getElementById('orgRole').value.trim(),
        theme: document.getElementById('orgTheme').value,
        icon: document.getElementById('orgIcon').value.trim() || '⚡',
        link: document.getElementById('orgLink').value.trim() || '#',
        description: document.getElementById('orgDesc').value.trim()
      };

      if (editId) {
        data.organizers = data.organizers.map((o) => (o.id === editId ? payload : o));
      } else {
        data.organizers.push(payload);
      }
      Store.saveData(data);
      resetOrgForm();
      refreshAllViews();
      showToast('✅ تم حفظ بيانات الفريق!');
    });

    document.getElementById('adminOrgList').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-org]');
      const delBtn = e.target.closest('[data-del-org]');
      const data = Store.getData();

      if (editBtn) {
        const org = data.organizers.find((o) => o.id === editBtn.getAttribute('data-edit-org'));
        if (!org) return;
        document.getElementById('orgEditId').value = org.id;
        document.getElementById('orgName').value = org.name || '';
        document.getElementById('orgEnglishName').value = org.englishName || '';
        document.getElementById('orgRole').value = org.role || '';
        document.getElementById('orgTheme').value = org.theme || 'avengers';
        document.getElementById('orgIcon').value = org.icon || '';
        document.getElementById('orgLink').value = org.link === '#' ? '' : org.link || '';
        document.getElementById('orgDesc').value = org.description || '';
        document.getElementById('orgFormHeading').textContent = `✏️ تعديل: ${org.name}`;
        document.getElementById('orgCancelBtn').style.display = 'inline-flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (delBtn) {
        const id = delBtn.getAttribute('data-del-org');
        data.organizers = data.organizers.filter((o) => o.id !== id);
        Store.saveData(data);
        refreshAllViews();
        showToast('🗑️ تم حذف الفريق');
      }
    });

    // Schedule CRUD
    function resetSchForm() {
      document.getElementById('scheduleForm').reset();
      document.getElementById('schEditId').value = '';
      document.getElementById('schFormHeading').textContent = '➕ إضافة فقرة جديدة للجدول';
      document.getElementById('schCancelBtn').style.display = 'none';
    }

    document.getElementById('schCancelBtn').addEventListener('click', resetSchForm);
    document.getElementById('scheduleForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Store.getData();
      const editId = document.getElementById('schEditId').value;
      const payload = {
        id: editId || Store.generateId('sch'),
        time: document.getElementById('schTime').value.trim(),
        title: document.getElementById('schTitle').value.trim(),
        speaker: document.getElementById('schSpeaker').value.trim(),
        location: document.getElementById('schLocation').value.trim(),
        faction: document.getElementById('schFaction').value,
        description: document.getElementById('schDesc').value.trim()
      };

      if (editId) {
        data.schedule = data.schedule.map((s) => (s.id === editId ? payload : s));
      } else {
        data.schedule.push(payload);
      }
      Store.saveData(data);
      resetSchForm();
      refreshAllViews();
      showToast('✅ تم حفظ فقرة الجدول!');
    });

    document.getElementById('adminScheduleList').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-sch]');
      const delBtn = e.target.closest('[data-del-sch]');
      const moveBtn = e.target.closest('[data-move-sch]');
      const data = Store.getData();

      if (moveBtn) {
        const idx = Number(moveBtn.getAttribute('data-move-sch'));
        const dir = Number(moveBtn.getAttribute('data-dir'));
        const target = idx + dir;
        if (target >= 0 && target < data.schedule.length) {
          const temp = data.schedule[idx];
          data.schedule[idx] = data.schedule[target];
          data.schedule[target] = temp;
          Store.saveData(data);
          refreshAllViews();
        }
      } else if (editBtn) {
        const item = data.schedule.find((s) => s.id === editBtn.getAttribute('data-edit-sch'));
        if (!item) return;
        document.getElementById('schEditId').value = item.id;
        document.getElementById('schTime').value = item.time || '';
        document.getElementById('schTitle').value = item.title || '';
        document.getElementById('schSpeaker').value = item.speaker || '';
        document.getElementById('schLocation').value = item.location || '';
        document.getElementById('schFaction').value = item.faction || 'both';
        document.getElementById('schDesc').value = item.description || '';
        document.getElementById('schFormHeading').textContent = `✏️ تعديل: ${item.title}`;
        document.getElementById('schCancelBtn').style.display = 'inline-flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (delBtn) {
        const id = delBtn.getAttribute('data-del-sch');
        data.schedule = data.schedule.filter((s) => s.id !== id);
        Store.saveData(data);
        refreshAllViews();
        showToast('🗑️ تم حذف الفقرة');
      }
    });

    // Activities CRUD
    function resetActForm() {
      document.getElementById('activityForm').reset();
      document.getElementById('actEditId').value = '';
      document.getElementById('actFormHeading').textContent = '➕ إضافة تحدي أو ركن جديد';
      document.getElementById('actCancelBtn').style.display = 'none';
    }

    document.getElementById('actCancelBtn').addEventListener('click', resetActForm);
    document.getElementById('activityForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Store.getData();
      const editId = document.getElementById('actEditId').value;
      const payload = {
        id: editId || Store.generateId('act'),
        title: document.getElementById('actTitle').value.trim(),
        category: document.getElementById('actCategory').value.trim(),
        faction: document.getElementById('actFaction').value,
        icon: document.getElementById('actIcon').value.trim() || '⚔️',
        highlight: document.getElementById('actHighlight').value.trim(),
        description: document.getElementById('actDesc').value.trim()
      };

      if (editId) {
        data.activities = data.activities.map((a) => (a.id === editId ? payload : a));
      } else {
        data.activities.push(payload);
      }
      Store.saveData(data);
      resetActForm();
      refreshAllViews();
      showToast('✅ تم حفظ التحدي بنجاح!');
    });

    document.getElementById('adminActivitiesList').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-act]');
      const delBtn = e.target.closest('[data-del-act]');
      const data = Store.getData();

      if (editBtn) {
        const act = data.activities.find((a) => a.id === editBtn.getAttribute('data-edit-act'));
        if (!act) return;
        document.getElementById('actEditId').value = act.id;
        document.getElementById('actTitle').value = act.title || '';
        document.getElementById('actCategory').value = act.category || '';
        document.getElementById('actFaction').value = act.faction || 'avengers';
        document.getElementById('actIcon').value = act.icon || '';
        document.getElementById('actHighlight').value = act.highlight || '';
        document.getElementById('actDesc').value = act.description || '';
        document.getElementById('actFormHeading').textContent = `✏️ تعديل: ${act.title}`;
        document.getElementById('actCancelBtn').style.display = 'inline-flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (delBtn) {
        const id = delBtn.getAttribute('data-del-act');
        data.activities = data.activities.filter((a) => a.id !== id);
        Store.saveData(data);
        refreshAllViews();
        showToast('🗑️ تم حذف التحدي');
      }
    });

    // FAQs CRUD
    function resetFaqForm() {
      document.getElementById('faqForm').reset();
      document.getElementById('faqEditId').value = '';
      document.getElementById('faqFormHeading').textContent = '➕ إضافة سؤال شائع';
      document.getElementById('faqCancelBtn').style.display = 'none';
    }

    document.getElementById('faqCancelBtn').addEventListener('click', resetFaqForm);
    document.getElementById('faqForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Store.getData();
      const editId = document.getElementById('faqEditId').value;
      const payload = {
        id: editId || Store.generateId('faq'),
        question: document.getElementById('faqQuestion').value.trim(),
        answer: document.getElementById('faqAnswer').value.trim()
      };

      if (editId) {
        data.faqs = data.faqs.map((f) => (f.id === editId ? payload : f));
      } else {
        data.faqs.push(payload);
      }
      Store.saveData(data);
      resetFaqForm();
      refreshAllViews();
      showToast('✅ تم حفظ السؤال الشائع!');
    });

    document.getElementById('adminFaqList').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-faq]');
      const delBtn = e.target.closest('[data-del-faq]');
      const data = Store.getData();

      if (editBtn) {
        const faq = data.faqs.find((f) => f.id === editBtn.getAttribute('data-edit-faq'));
        if (!faq) return;
        document.getElementById('faqEditId').value = faq.id;
        document.getElementById('faqQuestion').value = faq.question || '';
        document.getElementById('faqAnswer').value = faq.answer || '';
        document.getElementById('faqFormHeading').textContent = '✏️ تعديل السؤال';
        document.getElementById('faqCancelBtn').style.display = 'inline-flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (delBtn) {
        const id = delBtn.getAttribute('data-del-faq');
        data.faqs = data.faqs.filter((f) => f.id !== id);
        Store.saveData(data);
        refreshAllViews();
        showToast('🗑️ تم حذف السؤال');
      }
    });

    // Registrations search, filter, delete, CSV export (guarded if tab removed)
    document.getElementById('regSearchInput')?.addEventListener('input', renderRegistrationsTable);
    document.getElementById('regFactionFilter')?.addEventListener('change', renderRegistrationsTable);
    document.getElementById('exportCsvBtn')?.addEventListener('click', exportRegistrationsCsv);

    document.getElementById('adminRegTableBody')?.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-del-reg]');
      if (!delBtn) return;
      Store.deleteRegistration(delBtn.getAttribute('data-del-reg'));
      refreshAllViews();
      showToast('تم حذف المسجل');
    });

    // Booths & QR Generator CRUD
    function resetBoothForm() {
      document.getElementById('boothForm')?.reset();
      document.getElementById('boothEditId').value = '';
      document.getElementById('boothFormHeading').textContent = 'إضافة بوث / لعبة جديدة';
      document.getElementById('boothCancelBtn').style.display = 'none';
    }

    document.getElementById('boothCancelBtn')?.addEventListener('click', resetBoothForm);
    document.getElementById('boothForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Store.getData();
      data.booths = data.booths || [];
      const editId = document.getElementById('boothEditId').value;
      const cleanCode = document
        .getElementById('boothCode')
        .value.trim()
        .toUpperCase()
        .replace(/\s+/g, '-');

      if (!cleanCode) {
        showToast('يرجى إدخال كود البوث');
        return;
      }

      const dup = data.booths.find(
        (b) => (b.code || '').toUpperCase() === cleanCode && b.id !== editId
      );
      if (dup) {
        showToast('كود البوث مستخدم بالفعل، اختر كوداً آخر');
        return;
      }

      const payload = {
        id: editId || Store.generateId('booth'),
        name: document.getElementById('boothName').value.trim(),
        code: cleanCode,
        points: Math.max(0, Number(document.getElementById('boothPoints').value) || 0),
        faction: document.getElementById('boothFaction').value,
        location: document.getElementById('boothLocation').value.trim(),
        description: document.getElementById('boothDesc').value.trim()
      };

      if (editId) {
        data.booths = data.booths.map((b) => (b.id === editId ? payload : b));
      } else {
        data.booths.push(payload);
      }
      Store.saveData(data);
      resetBoothForm();
      refreshAllViews();
      showToast('تم حفظ البوث بنجاح');
    });

    document.getElementById('adminBoothsList')?.addEventListener('click', (e) => {
      const qrBtn = e.target.closest('[data-qr-booth]');
      const editBtn = e.target.closest('[data-edit-booth]');
      const delBtn = e.target.closest('[data-del-booth]');
      const data = Store.getData();
      data.booths = data.booths || [];

      if (qrBtn) {
        const b = data.booths.find((x) => x.id === qrBtn.getAttribute('data-qr-booth'));
        if (b) openQrPreview(b);
      } else if (editBtn) {
        const b = data.booths.find((x) => x.id === editBtn.getAttribute('data-edit-booth'));
        if (!b) return;
        document.getElementById('boothEditId').value = b.id;
        document.getElementById('boothName').value = b.name || '';
        document.getElementById('boothCode').value = b.code || '';
        document.getElementById('boothPoints').value = Number(b.points) || 0;
        document.getElementById('boothFaction').value = b.faction || 'doom';
        document.getElementById('boothLocation').value = b.location || '';
        document.getElementById('boothDesc').value = b.description || '';
        document.getElementById('boothFormHeading').textContent = `تعديل البوث: ${b.name}`;
        document.getElementById('boothCancelBtn').style.display = 'inline-flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (delBtn) {
        const id = delBtn.getAttribute('data-del-booth');
        data.booths = data.booths.filter((b) => b.id !== id);
        Store.saveData(data);
        refreshAllViews();
        showToast('تم حذف البوث');
      }
    });

    document.getElementById('downloadQrPngBtn')?.addEventListener('click', downloadActiveQrPng);
    document.getElementById('copyQrUrlBtn')?.addEventListener('click', () => {
      const val = document.getElementById('qrPreviewUrl')?.value || '';
      if (!val) return;
      navigator.clipboard?.writeText(val).then(
        () => showToast('تم نسخ رابط مسح البوث'),
        () => showToast('انسخ الرابط يدوياً من الخانة')
      );
    });
    document.getElementById('closeQrPreviewBtn')?.addEventListener('click', () => {
      document.getElementById('qrPreviewCard').style.display = 'none';
    });

    // Add Points & Players Management
    document.getElementById('pointsSearchInput')?.addEventListener('input', renderPointsList);
    document.getElementById('pointsFactionFilter')?.addEventListener('change', renderPointsList);
    document.getElementById('exportPlayersCsvBtn')?.addEventListener('click', exportPlayersCsv);
    document.getElementById('refreshPointsBtn')?.addEventListener('click', async () => {
      if (Store.isCloudEnabled()) {
        await Store.syncFromCloud();
      }
      refreshAllViews();
      showToast('تم تحديث قائمة المشاركين والنقاط');
    });

    document.getElementById('adminAddPlayerForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('newPlayerName').value.trim();
      const phone = (document.getElementById('newPlayerPhone')?.value || '').trim();
      const faction = document.getElementById('newPlayerFaction').value;
      const initPts = Number(document.getElementById('newPlayerInitPts').value) || 0;
      if (Store.isCloudEnabled()) {
        await Store.syncFromCloud();
      }
      const res = Store.createPlayerAsAdmin(name, faction, initPts, phone);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      e.target.reset();
      refreshAllViews();
      showToast(`تمت إضافة المشارك "${res.player.name}" بنجاح`);
    });

    // All Participants Tab Listeners
    document.getElementById('allPlayersSearchInput')?.addEventListener('input', renderAllPlayersTable);
    document.getElementById('allPlayersFactionFilter')?.addEventListener('change', renderAllPlayersTable);
    document.getElementById('exportAllPlayersCsvBtn')?.addEventListener('click', exportPlayersCsv);
    document.getElementById('refreshAllPlayersBtn')?.addEventListener('click', async () => {
      if (Store.isCloudEnabled()) {
        await Store.syncFromCloud();
      }
      refreshAllViews();
      showToast('تم تحديث قائمة جميع المشاركين');
    });
    document.getElementById('allPlayersTableBody')?.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-del-all-player]');
      if (!delBtn || isPointsRecorderOnly()) return;
      Store.deletePlayer(delBtn.getAttribute('data-del-all-player'));
      refreshAllViews();
      showToast('تم حذف المشارك');
    });

    document.getElementById('adminPointsList')?.addEventListener('click', async (e) => {
      const addBtn = e.target.closest('[data-add-pts]');
      const customBtn = e.target.closest('[data-apply-custom-pts]');
      const delBtn = e.target.closest('[data-del-player]');

      if (addBtn) {
        if (addBtn.disabled) return;
        addBtn.disabled = true;
        const id = addBtn.getAttribute('data-add-pts');
        const delta = Number(addBtn.getAttribute('data-delta')) || 0;
        const updated = await Store.adjustPlayerPointsAsync(id, delta);
        if (updated) {
          refreshAllViews();
          showToast(`تمت إضافة +${delta} نقطة لـ ${updated.name} (الإجمالي: ${updated.points})`);
        } else {
          addBtn.disabled = false;
        }
      } else if (customBtn) {
        if (customBtn.disabled) return;
        const id = customBtn.getAttribute('data-apply-custom-pts');
        const input = document.querySelector(`[data-custom-pts-input="${id}"]`);
        const delta = Number(input?.value);
        if (!input || input.value === '' || Number.isNaN(delta)) {
          showToast('أدخل عدد النقاط أولاً');
          return;
        }
        customBtn.disabled = true;
        const updated = await Store.adjustPlayerPointsAsync(id, delta);
        if (updated) {
          refreshAllViews();
          const sign = delta >= 0 ? `+${delta}` : String(delta);
          showToast(`تم تحديث نقاط ${updated.name} (${sign}) — الإجمالي: ${updated.points}`);
        } else {
          customBtn.disabled = false;
        }
      } else if (delBtn && !isPointsRecorderOnly()) {
        const id = delBtn.getAttribute('data-del-player');
        Store.deletePlayer(id);
        refreshAllViews();
        showToast('تم حذف المشارك');
      }
    });

    // Admins CRUD
    function resetAdmForm() {
      document.getElementById('adminAccountForm').reset();
      document.getElementById('admEditId').value = '';
      document.getElementById('admFormHeading').textContent = '➕ إضافة أدمن جديد';
      document.getElementById('admCancelBtn').style.display = 'none';
    }

    document.getElementById('admCancelBtn').addEventListener('click', resetAdmForm);
    document.getElementById('adminAccountForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Store.getData();
      data.admins = data.admins || [];
      const editId = document.getElementById('admEditId').value;
      const username = document.getElementById('admUsername').value.trim();
      const password = document.getElementById('admPassword').value.trim();

      if (password.length < 4) {
        showToast('⚠️ يجب أن تكون كلمة المرور 4 أحرف على الأقل');
        return;
      }

      const duplicate = data.admins.find(
        (a) => a.username.toLowerCase() === username.toLowerCase() && a.id !== editId
      );
      if (duplicate) {
        showToast('⚠️ اسم المستخدم هذا مستخدم بالفعل، اختر اسماً آخر');
        return;
      }

      const payload = {
        id: editId || Store.generateId('adm'),
        name: document.getElementById('admName').value.trim(),
        username,
        password,
        role: document.getElementById('admRole').value
      };

      if (editId) {
        data.admins = data.admins.map((a) => (a.id === editId ? payload : a));
      } else {
        data.admins.push(payload);
      }

      Store.saveData(data);
      resetAdmForm();
      refreshAllViews();
      showToast('✅ تم حفظ حساب الأدمن بنجاح!');
    });

    document.getElementById('adminAccountsList').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-adm]');
      const delBtn = e.target.closest('[data-del-adm]');
      const data = Store.getData();
      data.admins = data.admins || [];

      if (editBtn) {
        const adm = data.admins.find((a) => a.id === editBtn.getAttribute('data-edit-adm'));
        if (!adm) return;
        document.getElementById('admEditId').value = adm.id;
        document.getElementById('admName').value = adm.name || '';
        document.getElementById('admUsername').value = adm.username || '';
        document.getElementById('admPassword').value = adm.password || '';
        document.getElementById('admRole').value = adm.role || 'مدير عام — صلاحية كاملة';
        document.getElementById('admFormHeading').textContent = `✏️ تعديل الأدمن: ${adm.name}`;
        document.getElementById('admCancelBtn').style.display = 'inline-flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (delBtn) {
        if (data.admins.length <= 1) {
          showToast('⚠️ لا يمكن حذف آخر أدمن متبقٍ في النظام!');
          return;
        }
        const id = delBtn.getAttribute('data-del-adm');
        data.admins = data.admins.filter((a) => a.id !== id);
        Store.saveData(data);
        refreshAllViews();
        showToast('🗑️ تم حذف الأدمن');
      }
    });

    // Supabase Cloud Settings
    const sbForm = document.getElementById('supabaseConfigForm');
    if (sbForm) {
      sbForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const url = document.getElementById('sbUrlInput').value.trim();
        const key = document.getElementById('sbKeyInput').value.trim();
        const resEl = document.getElementById('sbTestResult');
        Store.saveSupabaseConfig(url, key);
        updateCloudStatusUI();

        if (!url || !key) {
          if (resEl) resEl.textContent = '🟡 تم الرجوع للوضع المحلي.';
          showToast('🟡 تم التحويل إلى الوضع المحلي');
          return;
        }

        if (resEl) resEl.textContent = '⏳ جاري اختبار الاتصال...';
        const res = await Store.testSupabaseConnection();
        updateCloudStatusUI();
        if (res.ok) {
          if (resEl) resEl.textContent = '✅ متصل بـ Supabase وتمت المزامنة بنجاح!';
          refreshAllViews();
          showToast('🟢 تم الربط والمزامنة مع Supabase بنجاح!');
        } else {
          if (resEl) resEl.textContent = `❌ فشل الاتصال: ${res.error || 'تحقق من البيانات'}`;
          showToast('❌ تعذر الاتصال بـ Supabase');
        }
      });
    }

    const syncNowBtn = document.getElementById('syncCloudNowBtn');
    if (syncNowBtn) {
      syncNowBtn.addEventListener('click', async () => {
        const res = await Store.syncFromCloud();
        updateCloudStatusUI();
        if (res.ok) {
          refreshAllViews();
          showToast('🔄 تمت مزامنة أحدث البيانات من Supabase!');
        } else {
          showToast('⚠️ غير متصل بـ Supabase حالياً');
        }
      });
    }

    // Security & Backup
    document.getElementById('passwordForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const newPass = document.getElementById('newAdminPass').value.trim();
      if (newPass.length < 4) {
        showToast('⚠️ يجب أن تكون كلمة المرور 4 أحرف على الأقل');
        return;
      }
      const data = Store.getData();
      data.settings.adminPassword = newPass;
      if (Array.isArray(data.admins) && data.admins.length > 0) {
        const mainAdm = data.admins.find((a) => a.username === 'admin') || data.admins[0];
        mainAdm.password = newPass;
      }
      Store.saveData(data);
      document.getElementById('newAdminPass').value = '';
      refreshAllViews();
      showToast('🔐 تم تحديث كلمة مرور المدير العام بنجاح!');
    });

    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      const backup = {
        exportedAt: new Date().toISOString(),
        eventData: Store.getData(),
        players: Store.getPlayers()
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `doomsday-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('تم تصدير النسخة الاحتياطية بنجاح');
    });

    document.getElementById('importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed.eventData) Store.saveData(parsed.eventData);
          if (Array.isArray(parsed.players)) Store.savePlayers(parsed.players);
          refreshAllViews();
          showToast('تم استيراد النسخة الاحتياطية بنجاح');
        } catch (err) {
          showToast('ملف JSON غير صالح');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('resetDefaultBtn').addEventListener('click', () => {
      if (window.confirm('هل أنت متأكد من استعادة جميع الإعدادات الافتراضية؟')) {
        Store.resetData();
        refreshAllViews();
        showToast('🔄 تمت استعادة الإعدادات الافتراضية');
      }
    });

    // Sync if registrations arrive from main site in another tab
    window.addEventListener('storage', (e) => {
      if (e.key === Store.STORAGE_KEY || e.key === Store.REGISTRATIONS_KEY || e.key === Store.PLAYERS_KEY) {
        refreshAllViews();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (Store.isCloudEnabled()) {
      await Store.syncFromCloud();
    }
    initAdmin();
  });
})();
