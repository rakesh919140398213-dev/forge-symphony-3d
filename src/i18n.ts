/**
 * Lightweight UI localization driven exclusively by `ytgame.system.getLanguage()`.
 * Never reads `navigator.language` and never persists locale inside cloud save data.
 */

export interface UiLocaleStrings {
  play: string;
  levels: string;
  contracts: string;
  tournament: string;
  enchant: string;
  gallery: string;
  guild: string;
  exoticOres: string;
  wall: string;
  guestbook: string;
  trophies: string;
  scores: string;
  menu: string;
  forgeAgain: string;
  viewWall: string;
  engraveRunes: string;
  soundOn: string;
  soundOff: string;
  soundPlatformOff: string;
  sfx: string;
  mute: string;
  loading: string;
  loadingSub: string;
  paused: string;
  pausedSub: string;
  resumeHint: string;
  bonusGoldAd: string;
  bonusOreAd: string;
  doubleGoldAd: string;
  adClaimed: string;
  adNotEarned: string;
  adUnavailable: string;
  bladeQuality: string;
  bladeHeat: string;
  combo: string;
  score: string;
  quality: string;
  accuracy: string;
  maxCombo: string;
  totalAccuracyScore: string;
  close: string;
  titleSub: string;
  forgeSurge: string;
  contextLost: string;
}

const EN: UiLocaleStrings = {
  play: 'PLAY',
  levels: '55 Levels',
  contracts: 'Contracts',
  tournament: 'Tournament',
  enchant: 'Enchant',
  gallery: 'Gallery',
  guild: 'Guild',
  exoticOres: 'Exotic Ores',
  wall: 'Wall',
  guestbook: 'Guestbook',
  trophies: 'Trophies',
  scores: 'Scores',
  menu: 'Menu',
  forgeAgain: 'Forge Again',
  viewWall: 'View Wall',
  engraveRunes: 'Engrave Runes',
  soundOn: 'SOUND: ON',
  soundOff: 'SOUND: OFF',
  soundPlatformOff: 'SOUND: YT OFF',
  sfx: 'SFX',
  mute: 'MUTE',
  loading: 'HEATING THE FORGE…',
  loadingSub: 'Preparing anvil, blades & workshop acoustics',
  paused: 'PAUSED',
  pausedSub: 'Waiting for YouTube to resume the forge',
  resumeHint: 'Your progress has been saved safely.',
  bonusGoldAd: 'AD: +200 GOLD',
  bonusOreAd: 'AD: +2 ORE',
  doubleGoldAd: 'AD: 2X GOLD',
  adClaimed: 'REWARD CLAIMED',
  adNotEarned: 'Ad not completed — no reward granted.',
  adUnavailable: 'Ad unavailable right now.',
  bladeQuality: 'BLADE QUALITY',
  bladeHeat: 'BLADE HEAT',
  combo: 'COMBO',
  score: 'SCORE',
  quality: 'QUALITY',
  accuracy: 'ACCURACY',
  maxCombo: 'MAX COMBO',
  totalAccuracyScore: 'TOTAL ACCURACY SCORE',
  close: 'CLOSE',
  titleSub: 'Strike on the ring. Draw the steel. Temper & engrave the blade.',
  forgeSurge: 'FORGE SURGE · 1.5X',
  contextLost: 'Graphics context lost — restoring forge…',
};

const LOCALES: Record<string, Partial<UiLocaleStrings>> = {
  en: EN,
  es: {
    play: 'JUGAR',
    levels: '55 Niveles',
    contracts: 'Contratos',
    tournament: 'Torneo',
    enchant: 'Encantar',
    gallery: 'Galería',
    guild: 'Gremio',
    exoticOres: 'Minerales',
    wall: 'Muro',
    guestbook: 'Visitas',
    trophies: 'Trofeos',
    scores: 'Puntos',
    menu: 'Menú',
    forgeAgain: 'Forjar de nuevo',
    viewWall: 'Ver muro',
    engraveRunes: 'Grabar runas',
    soundOn: 'SONIDO: SÍ',
    soundOff: 'SONIDO: NO',
    soundPlatformOff: 'SONIDO: YT NO',
    loading: 'CALENTANDO LA FORJA…',
    loadingSub: 'Preparando yunque, hojas y acústica',
    paused: 'PAUSA',
    pausedSub: 'Esperando a que YouTube reanude la forja',
    resumeHint: 'Tu progreso se ha guardado de forma segura.',
    bonusGoldAd: 'ANUNCIO: +200 ORO',
    bonusOreAd: 'ANUNCIO: +2 MINERAL',
    doubleGoldAd: 'ANUNCIO: ORO x2',
    adClaimed: 'RECOMPENSA OBTENIDA',
    adNotEarned: 'Anuncio no completado.',
    adUnavailable: 'Anuncio no disponible ahora.',
    bladeQuality: 'CALIDAD',
    bladeHeat: 'CALOR',
    score: 'PUNTOS',
    quality: 'CALIDAD',
    accuracy: 'PRECISIÓN',
    maxCombo: 'COMBO MÁX',
    totalAccuracyScore: 'PUNTUACIÓN TOTAL',
    close: 'CERRAR',
    titleSub: 'Golpea al ritmo. Estira el acero. Templa y graba la hoja.',
  },
  fr: {
    play: 'JOUER',
    levels: '55 Niveaux',
    contracts: 'Contrats',
    tournament: 'Tournoi',
    enchant: 'Enchanter',
    gallery: 'Galerie',
    guild: 'Guilde',
    exoticOres: 'Minerais',
    wall: 'Mur',
    guestbook: 'Livre d’or',
    trophies: 'Trophées',
    scores: 'Scores',
    menu: 'Menu',
    forgeAgain: 'Reforger',
    viewWall: 'Voir le mur',
    engraveRunes: 'Graver runes',
    soundOn: 'SON : OUI',
    soundOff: 'SON : NON',
    soundPlatformOff: 'SON : YT OFF',
    loading: 'CHAUFFE DE LA FORGE…',
    loadingSub: 'Préparation de l’enclume et des lames',
    paused: 'PAUSE',
    pausedSub: 'En attente de reprise par YouTube',
    resumeHint: 'Votre progression est sauvegardée.',
    bonusGoldAd: 'PUB : +200 OR',
    bonusOreAd: 'PUB : +2 MINERAI',
    doubleGoldAd: 'PUB : OR x2',
    adClaimed: 'RÉCOMPENSE REÇUE',
    adNotEarned: 'Publicité non terminée.',
    adUnavailable: 'Publicité indisponible.',
    bladeQuality: 'QUALITÉ',
    bladeHeat: 'CHALEUR',
    quality: 'QUALITÉ',
    accuracy: 'PRÉCISION',
    maxCombo: 'COMBO MAX',
    totalAccuracyScore: 'SCORE TOTAL DE PRÉCISION',
    close: 'FERMER',
    titleSub: 'Frappez en rythme. Étirez l’acier. Trempez et gravez la lame.',
  },
  de: {
    play: 'SPIELEN',
    levels: '55 Level',
    contracts: 'Aufträge',
    tournament: 'Turnier',
    enchant: 'Verzaubern',
    gallery: 'Galerie',
    guild: 'Gilde',
    exoticOres: 'Erze',
    wall: 'Wand',
    guestbook: 'Gästebuch',
    trophies: 'Trophäen',
    scores: 'Bestliste',
    menu: 'Menü',
    forgeAgain: 'Erneut schmieden',
    viewWall: 'Wand ansehen',
    engraveRunes: 'Runen gravieren',
    soundOn: 'TON: AN',
    soundOff: 'TON: AUS',
    soundPlatformOff: 'TON: YT AUS',
    loading: 'SCHMIEDE HEIZT AUF…',
    loadingSub: 'Amboss, Klingen und Akustik werden geladen',
    paused: 'PAUSIERT',
    pausedSub: 'Warten auf Fortsetzung durch YouTube',
    resumeHint: 'Dein Fortschritt wurde sicher gespeichert.',
    bonusGoldAd: 'WERBUNG: +200 GOLD',
    bonusOreAd: 'WERBUNG: +2 ERZ',
    doubleGoldAd: 'WERBUNG: 2x GOLD',
    adClaimed: 'BELOHNUNG ERHALTEN',
    adNotEarned: 'Werbung nicht abgeschlossen.',
    adUnavailable: 'Werbung derzeit nicht verfügbar.',
    bladeQuality: 'QUALITÄT',
    bladeHeat: 'HITZE',
    score: 'PUNKTE',
    quality: 'QUALITÄT',
    accuracy: 'GENAUIGKEIT',
    maxCombo: 'MAX-COMBO',
    totalAccuracyScore: 'GESAMTPUNKTZAHL',
    close: 'SCHLIESSEN',
  },
  pt: {
    play: 'JOGAR',
    levels: '55 Níveis',
    contracts: 'Contratos',
    tournament: 'Torneio',
    enchant: 'Encantar',
    gallery: 'Galeria',
    guild: 'Guilda',
    exoticOres: 'Minérios',
    wall: 'Parede',
    guestbook: 'Visitas',
    trophies: 'Troféus',
    scores: 'Pontos',
    menu: 'Menu',
    forgeAgain: 'Forjar novamente',
    viewWall: 'Ver parede',
    engraveRunes: 'Gravar runas',
    soundOn: 'SOM: LIG',
    soundOff: 'SOM: DES',
    soundPlatformOff: 'SOM: YT OFF',
    loading: 'AQUECENDO A FORJA…',
    loadingSub: 'Preparando bigorna, lâminas e acústica',
    paused: 'PAUSADO',
    pausedSub: 'Aguardando o YouTube retomar a forja',
    resumeHint: 'Seu progresso foi salvo com segurança.',
    bonusGoldAd: 'ANÚNCIO: +200 OURO',
    bonusOreAd: 'ANÚNCIO: +2 MINÉRIO',
    doubleGoldAd: 'ANÚNCIO: OURO x2',
    adClaimed: 'RECOMPENSA OBTIDA',
    adNotEarned: 'Anúncio não concluído.',
    adUnavailable: 'Anúncio indisponível.',
    bladeQuality: 'QUALIDADE',
    bladeHeat: 'CALOR',
    score: 'PONTOS',
    quality: 'QUALIDADE',
    accuracy: 'PRECISÃO',
    totalAccuracyScore: 'PONTUAÇÃO TOTAL',
    close: 'FECHAR',
  },
  it: {
    play: 'GIOCA',
    levels: '55 Livelli',
    contracts: 'Contratti',
    tournament: 'Torneo',
    enchant: 'Incanta',
    gallery: 'Galleria',
    guild: 'Gilda',
    exoticOres: 'Minerali',
    wall: 'Parete',
    guestbook: 'Ospiti',
    trophies: 'Trofei',
    scores: 'Punti',
    menu: 'Menu',
    forgeAgain: 'Forgia di nuovo',
    viewWall: 'Vedi parete',
    engraveRunes: 'Incidi rune',
    soundOn: 'AUDIO: SÌ',
    soundOff: 'AUDIO: NO',
    soundPlatformOff: 'AUDIO: YT OFF',
    loading: 'RISCALDANDO LA FORGIA…',
    paused: 'IN PAUSA',
    pausedSub: 'In attesa che YouTube riprenda la forgia',
    resumeHint: 'I tuoi progressi sono stati salvati.',
    bonusGoldAd: 'AD: +200 ORO',
    bonusOreAd: 'AD: +2 MINERALE',
    doubleGoldAd: 'AD: ORO x2',
    adClaimed: 'RICOMPENSA OTTENUTA',
    adNotEarned: 'Annuncio non completato.',
    adUnavailable: 'Annuncio non disponibile.',
    bladeQuality: 'QUALITÀ',
    bladeHeat: 'CALORE',
    score: 'PUNTEGGIO',
    quality: 'QUALITÀ',
    accuracy: 'PRECISIONE',
    totalAccuracyScore: 'PUNTEGGIO TOTALE',
    close: 'CHIUDI',
  },
  ja: {
    play: 'プレイ',
    levels: '55ステージ',
    contracts: '依頼',
    tournament: '大会',
    enchant: '付与',
    gallery: '展示室',
    guild: 'ギルド',
    exoticOres: '希少鉱石',
    wall: '壁',
    guestbook: '芳名録',
    trophies: 'トロフィー',
    scores: 'スコア',
    menu: 'メニュー',
    forgeAgain: 'もう一度鍛える',
    viewWall: '壁を見る',
    engraveRunes: 'ルーン刻印',
    soundOn: '音: ON',
    soundOff: '音: OFF',
    soundPlatformOff: '音: YT OFF',
    loading: '炉を熱しています…',
    loadingSub: '金床・刀身・工房の音響を準備中',
    paused: '一時停止',
    pausedSub: 'YouTubeからの再開を待っています',
    resumeHint: '進行状況は安全に保存されました。',
    bonusGoldAd: '広告: +200G',
    bonusOreAd: '広告: +2 鉱石',
    doubleGoldAd: '広告: 報酬2倍',
    adClaimed: '報酬獲得',
    adNotEarned: '視聴が完了していません。',
    adUnavailable: '現在広告を利用できません。',
    bladeQuality: '品質',
    bladeHeat: '温度',
    score: 'スコア',
    quality: '品質',
    accuracy: '精度',
    maxCombo: '最大コンボ',
    totalAccuracyScore: '合計精度スコア',
    close: '閉じる',
  },
  ko: {
    play: '플레이',
    levels: '55 레벨',
    contracts: '의뢰',
    tournament: '토너먼트',
    enchant: '마법부여',
    gallery: '갤러리',
    guild: '길드',
    exoticOres: '희귀 광석',
    wall: '벽',
    guestbook: '방명록',
    trophies: '트로피',
    scores: '점수',
    menu: '메뉴',
    forgeAgain: '다시 단조',
    viewWall: '벽 보기',
    engraveRunes: '룬 각인',
    soundOn: '소리: 켜짐',
    soundOff: '소리: 꺼짐',
    soundPlatformOff: '소리: YT 꺼짐',
    loading: '대장간을 달구는 중…',
    paused: '일시정지',
    pausedSub: 'YouTube에서 다시 시작되기를 기다리는 중',
    resumeHint: '진행 상황이 안전하게 저장되었습니다.',
    bonusGoldAd: '광고: +200 골드',
    bonusOreAd: '광고: +2 광석',
    doubleGoldAd: '광고: 골드 2배',
    adClaimed: '보상 획득',
    adNotEarned: '광고 시청이 완료되지 않았습니다.',
    adUnavailable: '현재 광고를 볼 수 없습니다.',
    bladeQuality: '품질',
    bladeHeat: '온도',
    score: '점수',
    quality: '품질',
    accuracy: '정확도',
    maxCombo: '최대 콤보',
    totalAccuracyScore: '총 정확도 점수',
    close: '닫기',
  },
  zh: {
    play: '开始',
    levels: '55 关卡',
    contracts: '委托',
    tournament: '锦标赛',
    enchant: '附魔',
    gallery: '珍品馆',
    guild: '公会',
    exoticOres: '稀有矿石',
    wall: '武器墙',
    guestbook: '访客簿',
    trophies: '奖杯',
    scores: '分数',
    menu: '菜单',
    forgeAgain: '再次锻造',
    viewWall: '查看武器墙',
    engraveRunes: '铭刻符文',
    soundOn: '音效: 开',
    soundOff: '音效: 关',
    soundPlatformOff: '音效: YT 关',
    loading: '正在点燃熔炉…',
    paused: '已暂停',
    pausedSub: '等待 YouTube 恢复游戏',
    resumeHint: '您的进度已安全保存。',
    bonusGoldAd: '广告: +200 金币',
    bonusOreAd: '广告: +2 矿石',
    doubleGoldAd: '广告: 双倍金币',
    adClaimed: '已领取奖励',
    adNotEarned: '未完整观看广告，无法领取奖励。',
    adUnavailable: '当前暂无可用广告。',
    bladeQuality: '刀刃品质',
    bladeHeat: '温度',
    score: '得分',
    quality: '品质',
    accuracy: '精准度',
    maxCombo: '最高连击',
    totalAccuracyScore: '总精准分数',
    close: '关闭',
  },
  hi: {
    play: 'खेलें',
    levels: '55 स्तर',
    contracts: 'अनुबंध',
    tournament: 'टूर्नामेंट',
    enchant: 'मंत्रित करें',
    gallery: 'गैलरी',
    guild: 'गिल्ड',
    exoticOres: 'दुर्लभ अयस्क',
    wall: 'दीवार',
    guestbook: 'अतिथि पुस्तिका',
    trophies: 'ट्रॉफी',
    scores: 'स्कोर',
    menu: 'मेन्यू',
    forgeAgain: 'फिर गढ़ें',
    viewWall: 'दीवार देखें',
    engraveRunes: 'रून उकेरें',
    soundOn: 'ध्वनि: चालू',
    soundOff: 'ध्वनि: बंद',
    soundPlatformOff: 'ध्वनि: YT बंद',
    loading: 'भट्ठी गर्म हो रही है…',
    paused: 'रोका गया',
    pausedSub: 'YouTube के पुनः प्रारंभ की प्रतीक्षा है',
    resumeHint: 'आपकी प्रगति सुरक्षित सहेजी गई है।',
    bonusGoldAd: 'विज्ञापन: +200 सोना',
    bonusOreAd: 'विज्ञापन: +2 अयस्क',
    doubleGoldAd: 'विज्ञापन: 2X सोना',
    adClaimed: 'इनाम मिल गया',
    adNotEarned: 'विज्ञापन पूरा नहीं हुआ।',
    adUnavailable: 'अभी विज्ञापन उपलब्ध नहीं है।',
    bladeQuality: 'गुणवत्ता',
    bladeHeat: 'तापमान',
    score: 'स्कोर',
    quality: 'गुणवत्ता',
    accuracy: 'सटीकता',
    totalAccuracyScore: 'कुल सटीकता स्कोर',
    close: 'बंद करें',
  },
  ru: {
    play: 'ИГРАТЬ',
    levels: '55 уровней',
    contracts: 'Контракты',
    tournament: 'Турнир',
    enchant: 'Чары',
    gallery: 'Галерея',
    guild: 'Гильдия',
    exoticOres: 'Руды',
    wall: 'Стена',
    guestbook: 'Гости',
    trophies: 'Трофеи',
    scores: 'Счёт',
    menu: 'Меню',
    forgeAgain: 'Ковать снова',
    viewWall: 'К стене',
    engraveRunes: 'Руны',
    soundOn: 'ЗВУК: ВКЛ',
    soundOff: 'ЗВУК: ВЫКЛ',
    soundPlatformOff: 'ЗВУК: YT ВЫКЛ',
    loading: 'РАЗЖИГАЕМ ГОРН…',
    paused: 'ПАУЗА',
    pausedSub: 'Ожидание возобновления от YouTube',
    resumeHint: 'Прогресс надёжно сохранён.',
    bonusGoldAd: 'РЕКЛАМА: +200 ЗОЛОТА',
    bonusOreAd: 'РЕКЛАМА: +2 РУДЫ',
    doubleGoldAd: 'РЕКЛАМА: x2 ЗОЛОТА',
    adClaimed: 'НАГРАДА ПОЛУЧЕНА',
    adNotEarned: 'Реклама не завершена.',
    adUnavailable: 'Реклама сейчас недоступна.',
    bladeQuality: 'КАЧЕСТВО',
    bladeHeat: 'ЖАР',
    score: 'ОЧКИ',
    quality: 'КАЧЕСТВО',
    accuracy: 'ТОЧНОСТЬ',
    totalAccuracyScore: 'ОБЩИЙ СЧЁТ ТОЧНОСТИ',
    close: 'ЗАКРЫТЬ',
  },
};

let activeTag = 'en';
let activeStrings: UiLocaleStrings = EN;

export function setLocaleFromLanguageTag(bcp47Tag: string): UiLocaleStrings {
  const clean = (bcp47Tag || 'en').trim();
  activeTag = clean || 'en';
  const base = activeTag.toLowerCase().split(/[-_]/)[0] || 'en';
  const overrides = LOCALES[base] || EN;
  activeStrings = { ...EN, ...overrides };
  try {
    document.documentElement.lang = activeTag;
  } catch {
    // Non-DOM guard
  }
  return activeStrings;
}

export function getLocaleTag(): string {
  return activeTag;
}

export function t(): UiLocaleStrings {
  return activeStrings;
}

function setText(id: string, value: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/** Applies localized strings to static UI chrome elements. */
export function applyStaticTranslations(): void {
  const s = activeStrings;
  setText('loading-title', s.loading);
  setText('loading-sub', s.loadingSub);
  setText('pause-title', s.paused);
  setText('pause-sub', s.pausedSub);
  setText('pause-hint', s.resumeHint);
  setText('btn-play', s.play);
  setText('btn-levels', s.levels);
  setText('btn-contracts', s.contracts);
  setText('btn-tournament-title', s.tournament);
  setText('btn-enchant-title', s.enchant);
  setText('btn-gallery-title', s.gallery);
  setText('btn-apprentices', s.guild);
  setText('btn-select-metal', s.exoticOres);
  setText('btn-open-wall', s.wall);
  setText('btn-guestbook-title', s.guestbook);
  setText('btn-trophy-room', s.trophies);
  setText('btn-leaderboard', s.scores);
  setText('btn-sum-again', s.forgeAgain);
  setText('btn-sum-wall', s.viewWall);
  setText('btn-sum-engrave', s.engraveRunes);
  setText('btn-sum-menu', s.menu);
  setText('btn-sum-trophies', s.trophies);
  setText('btn-hud-menu', s.menu.toUpperCase());
  setText('btn-ad-gold-title', s.bonusGoldAd);
  setText('btn-ad-ore-title', s.bonusOreAd);
  setText('btn-sum-ad-double', s.doubleGoldAd);
  setText('hud-surge-banner', s.forgeSurge);
  const sub = document.querySelector('.title-sub');
  if (sub) sub.textContent = s.titleSub;
  const lbTotalLabel = document.querySelector('#leaderboard-modal .lb-total-bar span');
  if (lbTotalLabel) lbTotalLabel.textContent = s.totalAccuracyScore;
  const closeIds = [
    'btn-close-levels',
    'btn-close-contracts',
    'btn-close-apprentices',
    'btn-close-trophy',
    'btn-close-tournament',
    'btn-close-metal',
    'btn-close-leaderboard',
  ];
  for (const id of closeIds) {
    setText(id, s.close);
  }
}
