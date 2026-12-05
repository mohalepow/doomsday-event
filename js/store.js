/**
 * DoomsdayStore — Shared Data & Persistence Layer
 * Powers both index.html (Event Site) and admin.html (Admin Control Panel)
 */

(function (window) {
  'use strict';

  const STORAGE_KEY = 'doomsday_event_data_v2';
  const REGISTRATIONS_KEY = 'doomsday_event_registrations_v1';
  const SUPABASE_OVERRIDE_KEY = 'doomsday_supabase_override_v1';
  const CONFIG_ROW_ID = 'main';

  let supabaseClient = null;
  let lastCloudError = null;

  const DEFAULT_DATA = {
    settings: {
      adminPassword: 'doomsday2026',
      issueNumber: 'ISSUE #01 • 2026',
      siteTitle: 'DOOMSDAY — يوم القيامة',
      heroSuperTitle: 'فريق مبادرون × فريق ترياق يقدّمان',
      heroMainTitle: 'AVENGERS VS DOCTOR DOOM',
      heroArabicTitle: 'فعالية دوومزداي الكبرى',
      heroSubtitle:
        'المواجهة الأضخم التي تجمع الأبطال في ليلة استثنائية من التحديات، المعرفة، والإثارة بأجواء الكوميكس الأسطورية! اختر فريقك واستعد للمعركة.',
      heroImage: 'assets/hero-clash.jpg',
      eventDate: '2026-12-10T19:30',
      dateDisplay: 'الخميس — 10 ديسمبر 2026',
      timeDisplay: '7:30 مساءً — 11:00 مساءً',
      venueName: 'القاعة الكبرى — مسرح الأبطال',
      venueAddress: 'المدينة الجامعية — البوابة الرئيسية',
      mapUrl: 'https://maps.google.com',
      ticketType: 'الدخول مجاني بالتسجيل المسبق',
      targetAudience: 'مفتوحة لجميع الطلاب والمهتمين',
      announcementEnabled: true,
      announcementText: '⚡ التسجيل مفتوح الآن! اختر صفك: فريق الأبطال (AVENGERS) أم فريق دكتور دووم (DOCTOR DOOM)؟',
      contactEmail: 'events@mubadiroon-tiryaq.org',
      contactPhone: '+966 50 000 0000',
      footerNote: 'تنظيم مشترك بكل شغف بين فريق مبادرون و فريق ترياق — فعالية DOOMSDAY.'
    },

    story: {
      badge: 'قصة المواجهة • THE SAGA',
      title: 'عندما يلتقي دهاء دكتور دووم بعزيمة الأبطال!',
      description:
        'في ليلة تتقاطع فيها العوالم، ينطلق حدث DOOMSDAY بتنظيم مشترك بين فريق مبادرون وفريق ترياق ليقدم تجربة تفاعلية متكاملة تمزج بين التحدي الذهني، الإبداع الجماعي، وروح المنافسة الحماسية. كل مشارك هو بطل له دور حاسم في ترجيح كفة المعركة!',
      avengersTitle: 'معسكر الأبطال — TEAM AVENGERS',
      avengersDesc:
        'قوة الاتحاد والعمل الجماعي! يعتمد فريق الأبطال على المبادرة، الشجاعة، وتكامل المهارات لحماية التوازن وتحقيق الفوز.',
      doomTitle: 'إمبراطورية دووم — TEAM DOCTOR DOOM',
      doomDesc:
        'العبقرية التكتيكية والطموح اللامحدود! يعتمد فريق دكتور دووم على التخطيط الذكي، الابتكار التقني، والسيطرة على مجريات التحدي.',
      highlights: [
        { number: '+500', label: 'مشارك وبطل' },
        { number: '6', label: 'تحديات وفقرات نارية' },
        { number: '2', label: 'فرق منظمة أسطورية' }
      ]
    },

    organizers: [
      {
        id: 'org-1',
        name: 'فريق مبادرون',
        englishName: 'MUBADIROON TEAM',
        role: 'الشريك المنظم والمؤسس للمبادرات',
        theme: 'avengers',
        icon: '🛡️',
        description:
          'فريق شبابي طموح يهدف إلى صناعة المبادرات الإبداعية وتمكين الطاقات الطلابية والمجتمعية عبر فعاليات نوعية تترك أثراً حقيقياً ومستداماً.',
        link: '#'
      },
      {
        id: 'org-2',
        name: 'فريق ترياق',
        englishName: 'TIRYAQ TEAM',
        role: 'الشريك المنظم وصانع الأثر',
        theme: 'doom',
        icon: '⚡',
        description:
          'فريق تطوعي إبداعي يجمع بين الشغف والابتكار لتقديم تجارب تفاعلية وملهمة تعزز الوعي، المهارات، والعمل الجماعي بروح متجددة.',
        link: '#'
      }
    ],

    schedule: [
      {
        id: 'sch-1',
        time: '07:30 م',
        title: 'استقبال الأبطال وتوزيع الشارات',
        speaker: 'لجنة الاستقبال — مبادرون × ترياق',
        location: 'بهو القاعة الرئيسية',
        faction: 'both',
        description: 'تسجيل الحضور، اختيار الفصيل (Avengers أو Doctor Doom)، واستلام شارة المعركة.'
      },
      {
        id: 'sch-2',
        time: '08:00 م',
        title: 'الافتتاح الرسمي: إعلان حالة DOOMSDAY',
        speaker: 'قادة فريق مبادرون وفريق ترياق',
        location: 'المسرح الرئيسي',
        faction: 'avengers',
        description: 'كلمة ترحيبية وعرض بصري ملحمي يشرح قصة الفعالية ونظام النقاط بين الفريقين.'
      },
      {
        id: 'sch-3',
        time: '08:40 م',
        title: 'الجولة الأولى: تحدي عقول لاتفيريا',
        speaker: 'لجنة التحديات الذهنية',
        location: 'ساحة المواجهة A',
        faction: 'doom',
        description: 'مسابقة تفاعلية سريعة في الذكاء، الألغاز، وحل المشكلات تحت ضغط الوقت.'
      },
      {
        id: 'sch-4',
        time: '09:20 م',
        title: 'استراحة الأبطال وركن التصوير الكوميكي',
        speaker: 'الركن التفاعلي',
        location: 'منطقة الأركان',
        faction: 'both',
        description: 'استراحة، ضيافة، وتجربة التصوير داخل إطارات كوميكس حقيقية وتبادل الأحاديث.'
      },
      {
        id: 'sch-5',
        time: '09:50 م',
        title: 'المواجهة الكبرى: AVENGERS VS DOOM',
        speaker: 'جميع الفرق المتأهلة',
        location: 'المسرح الرئيسي',
        faction: 'avengers',
        description: 'التحدي الختامي الحاسم بين ممثلي الفريقين لتحديد المنتصر في ليلة Doomsday.'
      },
      {
        id: 'sch-6',
        time: '10:35 م',
        title: 'التكريم وإعلان الفصيل المنتصر (حتى 11:00 م)',
        speaker: 'فريق مبادرون × فريق ترياق',
        location: 'المسرح الرئيسي',
        faction: 'doom',
        description: 'توزيع الجوائز، تكريم الفائزين والمنظمين، والتقاط الصورة الجماعية الختامية.'
      }
    ],

    activities: [
      {
        id: 'act-1',
        title: 'ساحة التحديات الجماعية',
        category: 'تحدي ومنافسة',
        faction: 'avengers',
        icon: '⚔️',
        highlight: 'نقاط مضاعفة للفصيل',
        description: 'مهام جماعية سريعة تتطلب التنسيق والقيادة الذكية لجمع أكبر عدد من نقاط القوة لفريقك.'
      },
      {
        id: 'act-2',
        title: 'مختبر دكتور دووم للألغاز',
        category: 'ذكاء واستراتيجية',
        faction: 'doom',
        icon: '🧪',
        highlight: 'جوائز فورية',
        description: 'فك الشيفرات السرية وتجاوز بوابات الحماية الذكية في تحدٍ يختبر سرعة البديهة والتحليل.'
      },
      {
        id: 'act-3',
        title: 'ركن التصوير الكوميكي',
        category: 'تجربة تفاعلية',
        faction: 'both',
        icon: '📸',
        highlight: 'صور احترافية مجانية',
        description: 'التقط صورتك كبطل خارق داخل أغلفة كوميكس مصممة خصيصاً لفعالية Doomsday.'
      },
      {
        id: 'act-4',
        title: 'سحب الجوائز الكبرى',
        category: 'جوائز وهدايا',
        faction: 'avengers',
        icon: '🏆',
        highlight: 'للمسجلين والحضور',
        description: 'سحوبات حماسية على جوائز قيمة وهدايا تذكارية حصرية طوال ساعات الفعالية.'
      }
    ],

    faqs: [
      {
        id: 'faq-1',
        question: 'هل التسجيل في الفعالية مجاني؟',
        answer: 'نعم، الدخول مجاني بالكامل لجميع المسجلين عبر الموقع، ويُنصح بالتسجيل المبكر لضمان مقعدك واختيار فريقك المفضل.'
      },
      {
        id: 'faq-2',
        question: 'كيف أختار بين فريق Avengers وفريق Doctor Doom؟',
        answer: 'أثناء التسجيل في النموذج أسفل الصفحة، يمكنك اختيار الفصيل الذي تود الانضمام إليه، وستُحتسب مشاركتك مباشرة في عدّاد المواجهة!'
      },
      {
        id: 'faq-3',
        question: 'هل الفعالية مخصصة لفئة معينة؟',
        answer: 'الفعالية مفتوحة لجميع الطلاب والشباب والمهتمين بالفعاليات التفاعلية والثقافية والترفيهية الهادفة.'
      },
      {
        id: 'faq-4',
        question: 'هل توجد شهادات حضور أو جوائز للمشاركين؟',
        answer: 'بالتأكيد! توجد جوائز قيمة للفائزين في التحديات بالإضافة إلى مفاجآت وتكريمات مقدمة من فريق مبادرون وفريق ترياق.'
      }
    ],

    admins: [
      {
        id: 'adm-1',
        name: 'المدير العام',
        username: 'admin',
        password: 'doomsday2026',
        role: 'مدير عام — صلاحية كاملة'
      }
    ]
  };

  const DEFAULT_REGISTRATIONS = [
    {
      id: 'reg-101',
      name: 'أحمد العتيبي',
      email: 'ahmed@example.com',
      phone: '0551234567',
      faction: 'avengers',
      notes: 'متحمس جداً للمواجهة!',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
      id: 'reg-102',
      name: 'سارة القحطاني',
      email: 'sara@example.com',
      phone: '0507654321',
      faction: 'doom',
      notes: 'دكتور دووم سينتصر!',
      createdAt: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: 'reg-103',
      name: 'خالد الشمري',
      email: 'khalid@example.com',
      phone: '0549876543',
      faction: 'avengers',
      notes: '',
      createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
    }
  ];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeDefaults(saved, defaults) {
    if (!saved || typeof saved !== 'object') return deepClone(defaults);
    const result = deepClone(defaults);
    result.settings = Object.assign({}, result.settings, saved.settings || {});
    result.story = Object.assign({}, result.story, saved.story || {});
    if (Array.isArray(saved.story?.highlights)) {
      result.story.highlights = saved.story.highlights;
    }
    if (Array.isArray(saved.organizers)) result.organizers = saved.organizers;
    if (Array.isArray(saved.schedule)) result.schedule = saved.schedule;
    if (Array.isArray(saved.activities)) result.activities = saved.activities;
    if (Array.isArray(saved.faqs)) result.faqs = saved.faqs;
    if (Array.isArray(saved.admins) && saved.admins.length > 0) result.admins = saved.admins;
    return result;
  }

  function getData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(DEFAULT_DATA);
      return mergeDefaults(JSON.parse(raw), DEFAULT_DATA);
    } catch (e) {
      console.error('Failed to read event data from localStorage:', e);
      return deepClone(DEFAULT_DATA);
    }
  }

  function normalizeSupabaseUrl(raw) {
    return String(raw || '')
      .trim()
      .replace(/\/rest\/v1\/?$/i, '')
      .replace(/\/+$/, '');
  }

  function getSupabaseConfig() {
    const fileCfg = window.DOOMSDAY_SUPABASE_CONFIG || {};
    let overrideCfg = {};
    try {
      const raw = localStorage.getItem(SUPABASE_OVERRIDE_KEY);
      if (raw) overrideCfg = JSON.parse(raw) || {};
    } catch (e) {
      overrideCfg = {};
    }
    const url = normalizeSupabaseUrl(overrideCfg.url || fileCfg.url || '');
    const anonKey = String(overrideCfg.anonKey || fileCfg.anonKey || '').trim();
    return { url, anonKey };
  }

  function saveSupabaseConfig(url, anonKey) {
    const cleanUrl = String(url || '').trim();
    const cleanKey = String(anonKey || '').trim();
    if (!cleanUrl && !cleanKey) {
      localStorage.removeItem(SUPABASE_OVERRIDE_KEY);
    } else {
      localStorage.setItem(
        SUPABASE_OVERRIDE_KEY,
        JSON.stringify({ url: cleanUrl, anonKey: cleanKey })
      );
    }
    supabaseClient = null;
    initCloud();
  }

  function initCloud() {
    const { url, anonKey } = getSupabaseConfig();
    if (!url || !anonKey) {
      supabaseClient = null;
      return false;
    }
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      lastCloudError = 'مكتبة Supabase لم تُحمّل بعد (تحقق من الاتصال بالإنترنت)';
      supabaseClient = null;
      return false;
    }
    try {
      supabaseClient = window.supabase.createClient(url, anonKey);
      lastCloudError = null;
      return true;
    } catch (e) {
      lastCloudError = e.message || 'فشل إنشاء اتصال Supabase';
      supabaseClient = null;
      return false;
    }
  }

  function isCloudEnabled() {
    if (!supabaseClient) initCloud();
    return Boolean(supabaseClient);
  }

  function getLastCloudError() {
    return lastCloudError;
  }

  async function syncFromCloud() {
    if (!isCloudEnabled()) {
      return { ok: false, mode: 'local' };
    }
    try {
      // 1) Fetch event_config
      const { data: cfgRow, error: cfgErr } = await supabaseClient
        .from('event_config')
        .select('data')
        .eq('id', CONFIG_ROW_ID)
        .maybeSingle();

      if (cfgErr) throw cfgErr;

      if (cfgRow && cfgRow.data) {
        const merged = mergeDefaults(cfgRow.data, DEFAULT_DATA);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      } else {
        // Seed initial default config into Supabase if empty
        const current = getData();
        await supabaseClient
          .from('event_config')
          .upsert({ id: CONFIG_ROW_ID, data: current, updated_at: new Date().toISOString() });
      }

      // 2) Fetch registrations
      const { data: regRows, error: regErr } = await supabaseClient
        .from('registrations')
        .select('id, name, email, phone, faction, notes, created_at')
        .order('created_at', { ascending: false });

      if (regErr) throw regErr;

      if (Array.isArray(regRows)) {
        const mapped = regRows.map((r) => ({
          id: r.id,
          name: r.name,
          email: r.email,
          phone: r.phone,
          faction: r.faction === 'doom' ? 'doom' : 'avengers',
          notes: r.notes || '',
          createdAt: r.created_at
        }));
        localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(mapped));
      }

      lastCloudError = null;
      return { ok: true, mode: 'cloud' };
    } catch (e) {
      console.error('Supabase sync error:', e);
      lastCloudError = e.message || 'خطأ في المزامنة مع Supabase';
      return { ok: false, mode: 'error', error: lastCloudError };
    }
  }

  async function pushDataToCloud(data) {
    if (!isCloudEnabled()) return { ok: false, mode: 'local' };
    try {
      const { error } = await supabaseClient
        .from('event_config')
        .upsert({ id: CONFIG_ROW_ID, data, updated_at: new Date().toISOString() });
      if (error) throw error;
      lastCloudError = null;
      return { ok: true, mode: 'cloud' };
    } catch (e) {
      console.error('Supabase saveData error:', e);
      lastCloudError = e.message || 'فشل الحفظ في Supabase';
      return { ok: false, mode: 'error', error: lastCloudError };
    }
  }

  async function testSupabaseConnection() {
    if (!isCloudEnabled()) {
      return { ok: false, error: 'يرجى إدخال Project URL و Anon Key أولاً' };
    }
    return await syncFromCloud();
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      // Fire-and-forget cloud sync when connected
      if (isCloudEnabled()) {
        pushDataToCloud(data);
      }
      return true;
    } catch (e) {
      console.error('Failed to save event data:', e);
      return false;
    }
  }

  function resetData() {
    const fresh = deepClone(DEFAULT_DATA);
    saveData(fresh);
    return fresh;
  }

  function getRegistrations() {
    try {
      const raw = localStorage.getItem(REGISTRATIONS_KEY);
      if (!raw) {
        if (!isCloudEnabled()) {
          localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(DEFAULT_REGISTRATIONS));
          return deepClone(DEFAULT_REGISTRATIONS);
        }
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error('Failed to read registrations:', e);
      return [];
    }
  }

  function saveRegistrations(list) {
    try {
      localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      console.error('Failed to save registrations:', e);
      return false;
    }
  }

  function addRegistration(entry) {
    const list = getRegistrations();
    const record = {
      id: 'reg-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      name: String(entry.name || '').trim(),
      email: String(entry.email || '').trim(),
      phone: String(entry.phone || '').trim(),
      faction: entry.faction === 'doom' ? 'doom' : 'avengers',
      notes: String(entry.notes || '').trim(),
      createdAt: new Date().toISOString()
    };
    list.unshift(record);
    saveRegistrations(list);

    if (isCloudEnabled()) {
      supabaseClient
        .from('registrations')
        .insert({
          id: record.id,
          name: record.name,
          email: record.email,
          phone: record.phone,
          faction: record.faction,
          notes: record.notes,
          created_at: record.createdAt
        })
        .then(({ error }) => {
          if (error) console.error('Supabase insert registration error:', error);
        });
    }

    return record;
  }

  function deleteRegistration(id) {
    const list = getRegistrations().filter((item) => item.id !== id);
    saveRegistrations(list);

    if (isCloudEnabled()) {
      supabaseClient
        .from('registrations')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.error('Supabase delete registration error:', error);
        });
    }

    return list;
  }

  function generateId(prefix) {
    return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    if (!url) return '#';
    const trimmed = String(url).trim();
    if (
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('mailto:') ||
      trimmed.startsWith('tel:') ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('assets/') ||
      trimmed.startsWith('data:image/')
    ) {
      return trimmed;
    }
    return '#';
  }

  window.DoomsdayStore = {
    STORAGE_KEY,
    REGISTRATIONS_KEY,
    DEFAULT_DATA,
    getData,
    saveData,
    resetData,
    getRegistrations,
    saveRegistrations,
    addRegistration,
    deleteRegistration,
    generateId,
    escapeHtml,
    sanitizeUrl,
    getSupabaseConfig,
    saveSupabaseConfig,
    initCloud,
    isCloudEnabled,
    getLastCloudError,
    syncFromCloud,
    pushDataToCloud,
    testSupabaseConnection
  };
})(window);
