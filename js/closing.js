/**
 * DOOMSDAY Closing Page & High-Resolution Certificate Generator
 * Organized by: فريق مبادرون × فريق ترياق
 */

(function () {
  'use strict';

  let currentCertName = '';

  function showToast(message) {
    const toast = document.getElementById('comicToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  /* ================= AMBIENT EMBERS CANVAS ================= */
  function initAmbientEmbers() {
    const canvas = document.getElementById('ambientCanvas');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const count = window.innerWidth < 768 ? 20 : 38;
    const particles = [];

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }

    function spawn(randomY) {
      const isDoom = Math.random() < 0.5;
      return {
        x: isDoom ? Math.random() * (w * 0.5) : w * 0.5 + Math.random() * (w * 0.5),
        y: randomY ? Math.random() * h : h + 14,
        r: Math.random() * 1.7 + 0.6,
        vy: -(Math.random() * 0.4 + 0.16),
        vx: (Math.random() - 0.5) * 0.22,
        alpha: Math.random() * 0.42 + 0.12,
        color: isDoom ? '70, 201, 84' : '229, 57, 53'
      };
    }

    resize();
    for (let i = 0; i < count; i++) particles.push(spawn(true));
    window.addEventListener('resize', resize, { passive: true });

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -16) particles[i] = spawn(false);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ================= LUXURY HD CERTIFICATE RENDERER (1600x1130) ================= */
  async function renderCertificate(recipientName) {
    const canvas = document.getElementById('certCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Ensure Google Fonts (Cairo & Montserrat) are fully loaded before drawing
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const W = canvas.width;   // 1600
    const H = canvas.height;  // 1130
    ctx.clearRect(0, 0, W, H);

    // 1. Deep Obsidian Base
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#07090e');
    bgGrad.addColorStop(0.5, '#0c1018');
    bgGrad.addColorStop(1, '#07090e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle Dual Cinematic Auras (Doom Emerald Left / Avengers Crimson Right)
    const leftGlow = ctx.createRadialGradient(220, 240, 20, 220, 240, 560);
    leftGlow.addColorStop(0, 'rgba(70, 201, 84, 0.16)');
    leftGlow.addColorStop(1, 'rgba(70, 201, 84, 0)');
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, 0, W, H);

    const rightGlow = ctx.createRadialGradient(W - 220, H - 240, 20, W - 220, H - 240, 560);
    rightGlow.addColorStop(0, 'rgba(229, 57, 53, 0.16)');
    rightGlow.addColorStop(1, 'rgba(229, 57, 53, 0)');
    ctx.fillStyle = rightGlow;
    ctx.fillRect(0, 0, W, H);

    // Subtle Center Gold Halo
    const goldHalo = ctx.createRadialGradient(W / 2, H / 2 - 40, 40, W / 2, H / 2 - 40, 520);
    goldHalo.addColorStop(0, 'rgba(229, 184, 75, 0.08)');
    goldHalo.addColorStop(1, 'rgba(229, 184, 75, 0)');
    ctx.fillStyle = goldHalo;
    ctx.fillRect(0, 0, W, H);

    // 3. Metallic Gold Gradient Helper
    const goldGrad = ctx.createLinearGradient(250, 0, W - 250, 0);
    goldGrad.addColorStop(0, '#b8892d');
    goldGrad.addColorStop(0.28, '#f5d782');
    goldGrad.addColorStop(0.5, '#fff0be');
    goldGrad.addColorStop(0.72, '#e5b84b');
    goldGrad.addColorStop(1, '#a97b24');

    // Outer & Inner Ornate Borders
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    ctx.strokeStyle = 'rgba(229, 184, 75, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(58, 58, W - 116, H - 116);

    // Corner Architectural Brackets
    function drawCorner(x, y, dx, dy) {
      ctx.save();
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, y + dy * 48);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * 48, y);
      ctx.stroke();

      ctx.fillStyle = '#e5b84b';
      ctx.fillRect(x + dx * 12 - 3, y + dy * 12 - 3, 6, 6);
      ctx.restore();
    }
    drawCorner(70, 70, 1, 1);
    drawCorner(W - 70, 70, -1, 1);
    drawCorner(70, H - 70, 1, -1);
    drawCorner(W - 70, H - 70, -1, -1);

    // Top Dual Accent Line (Emerald -> Gold -> Crimson)
    const topBarGrad = ctx.createLinearGradient(340, 0, W - 340, 0);
    topBarGrad.addColorStop(0, 'rgba(70, 201, 84, 0)');
    topBarGrad.addColorStop(0.2, '#46c954');
    topBarGrad.addColorStop(0.5, '#f5d782');
    topBarGrad.addColorStop(0.8, '#e53935');
    topBarGrad.addColorStop(1, 'rgba(229, 57, 53, 0)');
    ctx.fillStyle = topBarGrad;
    ctx.fillRect(340, 118, W - 680, 3);

    // 4. Header Branding
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'ltr';
    ctx.fillStyle = '#c8d0dc';
    ctx.font = '800 22px "Montserrat", sans-serif';
    ctx.fillText('DOOMSDAY  •  AVENGERS VS DOCTOR DOOM', W / 2, 162);

    ctx.direction = 'rtl';
    ctx.fillStyle = '#e5b84b';
    ctx.font = '700 24px "Cairo", sans-serif';
    ctx.fillText('تنظيم مشترك: فريق مبادرون × فريق ترياق', W / 2, 206);

    // 5. Certificate Main Title
    ctx.fillStyle = goldGrad;
    ctx.font = '900 72px "Cairo", sans-serif';
    ctx.fillText('شهادة شكر وتقدير', W / 2, 315);

    ctx.direction = 'ltr';
    ctx.fillStyle = 'rgba(245, 215, 130, 0.72)';
    ctx.font = '700 18px "Montserrat", sans-serif';
    ctx.fillText('C E R T I F I C A T E   O F   A P P R E C I A T I O N', W / 2, 378);

    // 6. Presentation Line
    ctx.direction = 'rtl';
    ctx.fillStyle = '#b4bccb';
    ctx.font = '700 28px "Cairo", sans-serif';
    ctx.fillText('تتقدم إدارة فعالية DOOMSDAY بجزيل الشكر والتقدير إلى', W / 2, 468);

    // 7. Recipient Name (Auto-fit font size for long names)
    const cleanName = recipientName.trim();
    let nameSize = 74;
    ctx.font = `900 ${nameSize}px "Cairo", sans-serif`;
    while (ctx.measureText(cleanName).width > W - 280 && nameSize > 36) {
      nameSize -= 4;
      ctx.font = `900 ${nameSize}px "Cairo", sans-serif`;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(229, 184, 75, 0.35)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cleanName, W / 2, 575);
    ctx.restore();

    // Decorative Underline under Name
    const nameWidth = Math.min(Math.max(ctx.measureText(cleanName).width + 120, 380), W - 320);
    const ulGrad = ctx.createLinearGradient(W / 2 - nameWidth / 2, 0, W / 2 + nameWidth / 2, 0);
    ulGrad.addColorStop(0, 'rgba(229, 184, 75, 0)');
    ulGrad.addColorStop(0.5, '#f5d782');
    ulGrad.addColorStop(1, 'rgba(229, 184, 75, 0)');
    ctx.fillStyle = ulGrad;
    ctx.fillRect(W / 2 - nameWidth / 2, 636, nameWidth, 3);

    // 8. Appreciation Message
    ctx.fillStyle = '#d8dee9';
    ctx.font = '600 27px "Cairo", sans-serif';
    ctx.fillText('تقديراً لمشاركتكم الفاعلة وحضوركم المميز الذي أسهم في إنجاح فعالية DOOMSDAY', W / 2, 708);
    ctx.fillStyle = '#9aa3b2';
    ctx.font = '600 24px "Cairo", sans-serif';
    ctx.fillText('سائلين الله لكم دوام التوفيق والنجاح والتميّز في جميع مساعيكم.', W / 2, 758);

    // 9. Bottom Row: Date (Right) + Official Emblem Seal (Center) + Organizers (Left)
    const footerY = 930;

    // Right Block (Date)
    ctx.fillStyle = '#8b93a3';
    ctx.font = '700 20px "Cairo", sans-serif';
    ctx.fillText('تاريخ الفعالية', W - 320, footerY - 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px "Cairo", sans-serif';
    ctx.fillText('10 ديسمبر 2026', W - 320, footerY + 12);
    ctx.fillStyle = 'rgba(229, 184, 75, 0.45)';
    ctx.fillRect(W - 430, footerY + 38, 220, 2);

    // Left Block (Organizers)
    ctx.fillStyle = '#8b93a3';
    ctx.font = '700 20px "Cairo", sans-serif';
    ctx.fillText('الجهة المنظمة', 320, footerY - 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px "Cairo", sans-serif';
    ctx.fillText('فريق مبادرون × فريق ترياق', 320, footerY + 12);
    ctx.fillStyle = 'rgba(229, 184, 75, 0.45)';
    ctx.fillRect(210, footerY + 38, 220, 2);

    // Center Official Seal
    ctx.save();
    ctx.translate(W / 2, footerY - 2);
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fillStyle = '#0c1118';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = goldGrad;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(245, 215, 130, 0.6)';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.direction = 'ltr';
    ctx.fillStyle = '#f5d782';
    ctx.font = '900 18px "Montserrat", sans-serif';
    ctx.fillText('DOOMSDAY', 0, -12);
    ctx.fillStyle = '#46c954';
    ctx.font = '800 14px "Montserrat", sans-serif';
    ctx.fillText('OFFICIAL', 0, 10);
    ctx.fillStyle = '#c8d0dc';
    ctx.font = '700 13px "Montserrat", sans-serif';
    ctx.fillText('2026', 0, 30);
    ctx.restore();
  }

  function downloadCertificate() {
    const canvas = document.getElementById('certCanvas');
    if (!canvas || !currentCertName) return;

    const safeFileName = currentCertName.replace(/[^\u0600-\u06FFa-zA-Z0-9\s_-]/g, '').trim().replace(/\s+/g, '-') || 'DOOMSDAY';
    const link = document.createElement('a');
    link.download = `DOOMSDAY-Certificate-${safeFileName}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    showToast('تم حفظ الشهادة بجودة عالية بنجاح');
  }

  /* ================= MODAL INTERACTIONS ================= */
  function setupEvents() {
    const modal = document.getElementById('certModal');
    const openBtn = document.getElementById('openCertModalBtn');
    const closeBtn = document.getElementById('closeCertModalBtn');
    const form = document.getElementById('certNameForm');
    const nameInput = document.getElementById('certNameInput');
    const previewArea = document.getElementById('certPreviewArea');
    const downloadBtn = document.getElementById('downloadCertBtn');
    const editBtn = document.getElementById('editCertNameBtn');

    function openModal() {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      setTimeout(() => nameInput?.focus(), 100);
    }

    function closeModal() {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    }

    openBtn?.addEventListener('click', openModal);
    closeBtn?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = (nameInput?.value || '').trim().replace(/\s+/g, ' ');
      if (name.length < 2) {
        showToast('يرجى كتابة اسمك بشكل صحيح');
        return;
      }
      currentCertName = name;
      form.style.display = 'none';
      previewArea.style.display = 'block';
      await renderCertificate(name);
      showToast('تم إصدار شهادتك بنجاح — يمكنك حفظها الآن');
    });

    editBtn?.addEventListener('click', () => {
      previewArea.style.display = 'none';
      form.style.display = 'block';
      nameInput?.focus();
    });

    downloadBtn?.addEventListener('click', downloadCertificate);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initAmbientEmbers();
    setupEvents();
  });
})();
