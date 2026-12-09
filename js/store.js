/**
 * DoomsdayStore — Shared Data & Persistence Layer
 * Powers both index.html (Event Site) and admin.html (Admin Control Panel)
 */

(function (window) {
  'use strict';

  const STORAGE_KEY = 'doomsday_event_data_v2';
  const REGISTRATIONS_KEY = 'doomsday_event_registrations_v1';
  const PLAYERS_KEY = 'doomsday_players_v1';
  const CURRENT_PLAYER_KEY = 'doomsday_current_player_id_v1';
  const RENAME_LOCKS_KEY = 'doomsday_player_renames_v1';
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
    ],

    booths: [
      {
        id: 'booth-1',
        code: 'DOOM-LAB',
        name: 'مختبر دكتور دووم',
        location: 'المنطقة الخضراء A',
        faction: 'doom',
        points: 50,
        description: 'تحدي فك الشيفرات والألغاز التكتيكية داخل مختبر لاتفيريا.'
      },
      {
        id: 'booth-2',
        code: 'STARK-ARENA',
        name: 'ساحة ستارك للتحدي',
        location: 'المنطقة الحمراء B',
        faction: 'avengers',
        points: 50,
        description: 'اختبار سرعة البديهة والتعاون الجماعي لجمع نقاط فريق الأبطال.'
      },
      {
        id: 'booth-3',
        code: 'MULTIVERSE-VR',
        name: 'بوابة الأكوان المتعددة',
        location: 'الساحة الوسطى',
        faction: 'both',
        points: 75,
        description: 'تجربة لعبة تفاعلية سريعة تمنحك نقاطاً إضافية في لوحة المتصدرين.'
      },
      {
        id: 'booth-4',
        code: 'SHIELD-OPS',
        name: 'غرفة عمليات الأبطال',
        location: 'الجناح الشرقي',
        faction: 'avengers',
        points: 60,
        description: 'مهمة سرية لتعزيز رصيدك وإكمال ختم جواز الفعالية.'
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
    if (Array.isArray(saved.booths)) result.booths = saved.booths;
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

      // 3) Fetch players (gracefully skip if players table not created yet)
      try {
        const { data: playerRows, error: plrErr } = await supabaseClient
          .from('players')
          .select('id, name, faction, points, visited_booths, created_at, updated_at')
          .order('points', { ascending: false });

        if (!plrErr && Array.isArray(playerRows)) {
          const mappedPlayers = playerRows.map((p) => {
            const rawBooths = Array.isArray(p.visited_booths) ? p.visited_booths : [];
            const metaEntry = rawBooths.find((x) => x && x.__meta === true);
            const cleanBooths = rawBooths.filter((x) => !x || x.__meta !== true);
            const renamedInCloud = Boolean(metaEntry && metaEntry.renamed);
            const cloudPhone = metaEntry && typeof metaEntry.phone === 'string' ? metaEntry.phone : '';
            if (renamedInCloud) markNameChangeUsed(p.id);
            return {
              id: p.id,
              name: p.name,
              phone: cloudPhone,
              faction: p.faction === 'doom' ? 'doom' : 'avengers',
              points: Number(p.points) || 0,
              visitedBooths: cleanBooths,
              nameChangesCount: renamedInCloud ? 1 : 0,
              createdAt: p.created_at,
              updatedAt: p.updated_at
            };
          });
          localStorage.setItem(PLAYERS_KEY, JSON.stringify(mappedPlayers));
        }
      } catch (plrSyncErr) {
        // Table may not exist yet; local fallback stays active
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

  /* ================= PLAYERS, LEADERBOARD & PASSPORT ================= */
  function getPlayers() {
    try {
      const raw = localStorage.getItem(PLAYERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.sort((a, b) => {
        const diff = (Number(b.points) || 0) - (Number(a.points) || 0);
        if (diff !== 0) return diff;
        return (b.visitedBooths?.length || 0) - (a.visitedBooths?.length || 0);
      });
    } catch (e) {
      return [];
    }
  }

  function savePlayers(list) {
    try {
      localStorage.setItem(PLAYERS_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  function serializeBoothsForCloud(player) {
    const clean = (Array.isArray(player.visitedBooths) ? player.visitedBooths : []).filter(
      (x) => x && x.__meta !== true
    );
    const hasRenamed = Number(player.nameChangesCount || 0) >= 1 || hasUsedNameChange(player.id);
    const phone = String(player.phone || '').trim();
    if (hasRenamed || phone) {
      clean.push({ __meta: true, renamed: hasRenamed, phone });
    }
    return clean;
  }

  async function syncPlayerToCloud(player) {
    if (!isCloudEnabled() || !player) return { ok: false };
    try {
      const { error } = await supabaseClient.from('players').upsert({
        id: player.id,
        name: player.name,
        faction: player.faction,
        points: Number(player.points) || 0,
        visited_booths: serializeBoothsForCloud(player),
        created_at: player.createdAt || new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      if (error) {
        console.warn('Supabase player sync skipped:', error.message);
        return { ok: false, error: error.message };
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  function getCurrentPlayerId() {
    return localStorage.getItem(CURRENT_PLAYER_KEY) || '';
  }

  function setCurrentPlayerId(id) {
    if (!id) localStorage.removeItem(CURRENT_PLAYER_KEY);
    else localStorage.setItem(CURRENT_PLAYER_KEY, id);
  }

  function getCurrentPlayer() {
    const id = getCurrentPlayerId();
    if (!id) return null;
    return getPlayers().find((p) => p.id === id) || null;
  }

  function normalizePlayerName(name) {
    return String(name || '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي');
  }

  function getRenameLocks() {
    try {
      return JSON.parse(localStorage.getItem(RENAME_LOCKS_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  }

  function hasUsedNameChange(playerId) {
    if (!playerId) return false;
    const locks = getRenameLocks();
    if (locks[playerId]) return true;
    const plr = getPlayers().find((p) => p.id === playerId);
    return Boolean(plr && Number(plr.nameChangesCount || 0) >= 1);
  }

  function markNameChangeUsed(playerId) {
    if (!playerId) return;
    const locks = getRenameLocks();
    locks[playerId] = true;
    try {
      localStorage.setItem(RENAME_LOCKS_KEY, JSON.stringify(locks));
    } catch (e) {}
  }

  function isNameTaken(name, excludePlayerId) {
    const norm = normalizePlayerName(name);
    if (!norm) return false;
    return getPlayers().some(
      (p) => p.id !== excludePlayerId && normalizePlayerName(p.name) === norm
    );
  }

  function normalizePhoneDigits(phone) {
    return String(phone || '')
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/\D/g, '');
  }

  function registerNewPlayer(name, faction, phone) {
    const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
    const cleanPhone = normalizePhoneDigits(phone);
    if (cleanName.length < 2) {
      return { ok: false, error: 'يرجى إدخال اسم لا يقل عن حرفين' };
    }
    if (cleanPhone.length !== 10) {
      return { ok: false, error: 'يجب أن يتكون رقم الجوال من 10 أرقام بالضبط (مثال: 05XXXXXXXX)' };
    }
    if (isNameTaken(cleanName, null)) {
      return { ok: false, error: 'هذا الاسم مسجل مسبقاً! اختر اسماً مختلفاً أو أضف اسمك الثنائي.' };
    }

    const cleanFaction = faction === 'doom' ? 'doom' : 'avengers';
    const list = getPlayers();

    const player = {
      id: 'plr-' + Date.now() + '-' + Math.floor(Math.random() * 10000),
      name: cleanName,
      phone: cleanPhone,
      faction: cleanFaction,
      points: 0,
      visitedBooths: [],
      nameChangesCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    list.push(player);
    savePlayers(list);
    setCurrentPlayerId(player.id);
    syncPlayerToCloud(player);
    return { ok: true, player };
  }

  async function renameCurrentPlayer(playerId, newName, newFaction) {
    const cleanName = String(newName || '').trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) {
      return { ok: false, error: 'يرجى إدخال اسم لا يقل عن حرفين' };
    }

    if (isCloudEnabled()) {
      await syncFromCloud();
    }

    const list = getPlayers();
    const player = list.find((p) => p.id === playerId);
    if (!player) {
      return { ok: false, error: 'لم يتم العثور على ملفك الشخصي' };
    }

    if (hasUsedNameChange(playerId)) {
      return { ok: false, error: 'لقد استخدمت فرصتك الوحيدة لتغيير الاسم مسبقاً!' };
    }

    if (isNameTaken(cleanName, playerId)) {
      return { ok: false, error: 'هذا الاسم مستخدم بالفعل من مشارك آخر! اختر اسماً مختلفاً.' };
    }

    player.name = cleanName;
    if (newFaction === 'doom' || newFaction === 'avengers') {
      player.faction = newFaction;
    }
    player.nameChangesCount = 1;
    markNameChangeUsed(playerId);
    player.updatedAt = new Date().toISOString();

    savePlayers(list);
    await syncPlayerToCloud(player);
    return { ok: true, player, nameChanged: true };
  }

  // Admin helper: create player without changing current browser player session
  function createPlayerAsAdmin(name, faction, initialPoints, phone) {
    const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
    const cleanPhone = normalizePhoneDigits(phone);
    if (cleanName.length < 2) {
      return { ok: false, error: 'يرجى إدخال اسم صحيح' };
    }
    if (cleanPhone && cleanPhone.length !== 10) {
      return { ok: false, error: 'يجب أن يتكون رقم الجوال من 10 أرقام بالضبط' };
    }
    if (isNameTaken(cleanName, null)) {
      return { ok: false, error: 'هذا الاسم موجود بالفعل في لوحة المتصدرين!' };
    }
    const list = getPlayers();
    const player = {
      id: 'plr-' + Date.now() + '-' + Math.floor(Math.random() * 10000),
      name: cleanName,
      phone: cleanPhone,
      faction: faction === 'doom' ? 'doom' : 'avengers',
      points: Math.max(0, Number(initialPoints) || 0),
      visitedBooths: [],
      nameChangesCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    list.push(player);
    savePlayers(list);
    syncPlayerToCloud(player);
    return { ok: true, player };
  }

  function normalizeBoothCode(code) {
    return String(code || '')
      .trim()
      .toLowerCase()
      .replace(/[\s_]+/g, '-');
  }

  function visitBooth(playerId, rawCode) {
    const cleanCode = normalizeBoothCode(rawCode);
    if (!cleanCode) return { ok: false, reason: 'invalid_code' };

    const data = getData();
    const booth = (data.booths || []).find(
      (b) =>
        normalizeBoothCode(b.code) === cleanCode ||
        normalizeBoothCode(b.id) === cleanCode
    );
    if (!booth) return { ok: false, reason: 'not_found' };

    const list = getPlayers();
    const player = list.find((p) => p.id === playerId);
    if (!player) return { ok: false, reason: 'no_player' };

    player.visitedBooths = Array.isArray(player.visitedBooths) ? player.visitedBooths : [];
    const already = player.visitedBooths.some(
      (v) => v.boothId === booth.id || normalizeBoothCode(v.code) === normalizeBoothCode(booth.code)
    );
    if (already) {
      return { ok: true, alreadyVisited: true, booth, player };
    }

    const earned = Number(booth.points) || 0;
    player.visitedBooths.push({
      boothId: booth.id,
      code: booth.code,
      name: booth.name,
      points: earned,
      visitedAt: new Date().toISOString()
    });
    player.points = (Number(player.points) || 0) + earned;
    player.updatedAt = new Date().toISOString();

    savePlayers(list);
    syncPlayerToCloud(player);
    return { ok: true, alreadyVisited: false, booth, player, earned };
  }

  async function adjustPlayerPointsAsync(playerId, delta) {
    const amount = Number(delta);
    if (Number.isNaN(amount)) return null;

    // Fetch latest row from Supabase first to avoid overwriting another scorer's points
    if (isCloudEnabled()) {
      try {
        const { data: freshRow, error } = await supabaseClient
          .from('players')
          .select('id, name, faction, points, visited_booths, created_at, updated_at')
          .eq('id', playerId)
          .maybeSingle();

        if (!error && freshRow) {
          const list = getPlayers();
          const idx = list.findIndex((p) => p.id === playerId);
          const rawBooths = Array.isArray(freshRow.visited_booths) ? freshRow.visited_booths : [];
          const metaEntry = rawBooths.find((x) => x && x.__meta === true);
          const cleanBooths = rawBooths.filter((x) => !x || x.__meta !== true);
          const renamedInCloud = Boolean(metaEntry && metaEntry.renamed) || hasUsedNameChange(playerId);
          const cloudPhone = metaEntry && typeof metaEntry.phone === 'string' ? metaEntry.phone : (list[idx]?.phone || '');
          const merged = {
            id: freshRow.id,
            name: freshRow.name,
            phone: cloudPhone,
            faction: freshRow.faction === 'doom' ? 'doom' : 'avengers',
            points: Math.max(0, (Number(freshRow.points) || 0) + amount),
            visitedBooths: cleanBooths,
            nameChangesCount: renamedInCloud ? 1 : 0,
            createdAt: freshRow.created_at,
            updatedAt: new Date().toISOString()
          };
          if (idx >= 0) list[idx] = merged;
          else list.push(merged);
          savePlayers(list);
          await syncPlayerToCloud(merged);
          return merged;
        }
      } catch (e) {
        console.warn('Cloud point update fallback to local:', e);
      }
    }

    return adjustPlayerPoints(playerId, amount);
  }

  function adjustPlayerPoints(playerId, delta) {
    const amount = Number(delta);
    if (Number.isNaN(amount)) return null;
    const list = getPlayers();
    const player = list.find((p) => p.id === playerId);
    if (!player) return null;

    player.points = Math.max(0, (Number(player.points) || 0) + amount);
    player.updatedAt = new Date().toISOString();
    savePlayers(list);
    syncPlayerToCloud(player);
    return player;
  }

  function deletePlayer(playerId) {
    const list = getPlayers().filter((p) => p.id !== playerId);
    savePlayers(list);
    if (getCurrentPlayerId() === playerId) {
      setCurrentPlayerId('');
    }
    if (isCloudEnabled()) {
      supabaseClient
        .from('players')
        .delete()
        .eq('id', playerId)
        .then(({ error }) => {
          if (error) console.warn('Supabase player delete skipped:', error.message);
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
    PLAYERS_KEY,
    CURRENT_PLAYER_KEY,
    DEFAULT_DATA,
    getData,
    saveData,
    resetData,
    getRegistrations,
    saveRegistrations,
    addRegistration,
    deleteRegistration,
    getPlayers,
    savePlayers,
    getCurrentPlayerId,
    setCurrentPlayerId,
    getCurrentPlayer,
    hasUsedNameChange,
    isNameTaken,
    registerNewPlayer,
    renameCurrentPlayer,
    createPlayerAsAdmin,
    visitBooth,
    adjustPlayerPoints,
    adjustPlayerPointsAsync,
    deletePlayer,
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
