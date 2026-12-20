import type {
  ActiveSessionConfig,
  BladeSilhouette,
  MetalId,
  TournamentBracketMatch,
  TournamentRuntimeState,
  TournamentStageIndex,
  TournamentTrophyRecord,
} from './types';

export interface TournamentStageConfig {
  stageIndex: TournamentStageIndex;
  stageName: string;
  shortName: string;
  rivalName: string;
  rivalTitle: string;
  rivalOrigin: string;
  rivalCrest: string;
  rivalTunicColor: number;
  rivalApronColor: number;
  rivalAccentHex: string;
  weaponName: string;
  metalId: MetalId;
  silhouette: BladeSilhouette;
  bpm: number;
  durationSec: number;
  trackMeasures: number;
  approachTime: number;
  windowScale: number;
  complexity: number;
  minQuality: number;
  minAccuracy: number;
  rivalPointsPerSec: number;
  stageRewardGold: number;
  crowdEnergyBase: number;
  rivalTaunt: string;
  rivalDefeatQuote: string;
}

export const TOURNAMENT_STAGES: TournamentStageConfig[] = [
  {
    stageIndex: 0,
    stageName: 'Quarterfinal',
    shortName: 'QF',
    rivalName: 'Alden Ironhand',
    rivalTitle: 'Northern Peaks Champion',
    rivalOrigin: 'Frostpeak Guildhall',
    rivalCrest: '⚒',
    rivalTunicColor: 0x355872,
    rivalApronColor: 0x1b1e24,
    rivalAccentHex: '#76c4ff',
    weaponName: 'Northwind Tournament Sabre',
    metalId: 'steel',
    silhouette: 'sabre',
    bpm: 118,
    durationSec: 22,
    trackMeasures: 12,
    approachTime: 1.14,
    windowScale: 0.90,
    complexity: 0.50,
    minQuality: 70,
    minAccuracy: 74,
    rivalPointsPerSec: 360,
    stageRewardGold: 260,
    crowdEnergyBase: 0.55,
    rivalTaunt: 'The Northern Peaks sent their finest steel. Show the crowd your cadence!',
    rivalDefeatQuote: 'Clean strikes and thunderous rhythm—you earned the roar of the hall!',
  },
  {
    stageIndex: 1,
    stageName: 'Semifinal',
    shortName: 'SF',
    rivalName: 'Lyra Emberweaver',
    rivalTitle: 'Sovereign of the Crimson Kiln',
    rivalOrigin: 'Cinderreach Spire',
    rivalCrest: '◈',
    rivalTunicColor: 0x8c2a3a,
    rivalApronColor: 0x261214,
    rivalAccentHex: '#ff7066',
    weaponName: 'Crimson Kiln Falchion',
    metalId: 'damascus',
    silhouette: 'falchion',
    bpm: 132,
    durationSec: 24,
    trackMeasures: 14,
    approachTime: 1.06,
    windowScale: 0.84,
    complexity: 0.68,
    minQuality: 74,
    minAccuracy: 78,
    rivalPointsPerSec: 470,
    stageRewardGold: 420,
    crowdEnergyBase: 0.78,
    rivalTaunt: 'My Damascus folds glow hotter than any forge here. Keep pace if you dare!',
    rivalDefeatQuote: 'Magnificent heat control! The Grand Final awaits your hammer.',
  },
  {
    stageIndex: 2,
    stageName: 'Grand Final',
    shortName: 'FINAL',
    rivalName: 'Arch-Smith Vaelor',
    rivalTitle: 'Reigning Grand Master of the Realm',
    rivalOrigin: 'Imperial Citadel Forge',
    rivalCrest: '♛',
    rivalTunicColor: 0x5c2f85,
    rivalApronColor: 0x191226,
    rivalAccentHex: '#ffd166',
    weaponName: 'Grand Master Sovereign Blade',
    metalId: 'dragonsteel',
    silhouette: 'greatsword',
    bpm: 146,
    durationSec: 26,
    trackMeasures: 16,
    approachTime: 0.98,
    windowScale: 0.78,
    complexity: 0.84,
    minQuality: 78,
    minAccuracy: 80,
    rivalPointsPerSec: 590,
    stageRewardGold: 1200,
    crowdEnergyBase: 1.0,
    rivalTaunt: 'Every smith in the realm watches tonight. Claim the Grand Master Chalice—if you can!',
    rivalDefeatQuote: 'Hail the new Grand Master Smith! The realm’s anvil rings in your honor!',
  },
];

const TROPHY_NAMES = [
  'Grand Master Chalice',
  'Sovereign Anvil Cup',
  'Eternal Forge Crown',
  'Starfall Hammer Goblet',
  'Imperial Crucible Crest',
];

const ROMAN_YEARS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function formatTournamentYear(year: number): string {
  const idx = Math.max(0, year - 1);
  return idx < ROMAN_YEARS.length ? `Year ${ROMAN_YEARS[idx]}` : `Year ${year}`;
}

export function buildTournamentTrophy(
  year: number,
  bestScore: number,
  finalWeaponName: string
): TournamentTrophyRecord {
  const baseName = TROPHY_NAMES[(year - 1) % TROPHY_NAMES.length];
  return {
    id: `trophy_year_${year}_${Date.now()}`,
    year,
    name: `${formatTournamentYear(year)} · ${baseName}`,
    finalWeaponName,
    bestScore,
    awardedAt: Date.now(),
  };
}

export function createInitialTournamentBracket(year: number): TournamentRuntimeState {
  const qfMatches: TournamentBracketMatch[] = [
    {
      id: 'qf_1',
      round: 0,
      slotA: 'You (Master Smith)',
      slotB: TOURNAMENT_STAGES[0].rivalName,
      winner: null,
      isPlayerMatch: true,
    },
    {
      id: 'qf_2',
      round: 0,
      slotA: TOURNAMENT_STAGES[1].rivalName,
      slotB: 'Thane Korrin',
      winner: TOURNAMENT_STAGES[1].rivalName,
      isPlayerMatch: false,
    },
    {
      id: 'qf_3',
      round: 0,
      slotA: TOURNAMENT_STAGES[2].rivalName,
      slotB: 'Brynja Frostforge',
      winner: TOURNAMENT_STAGES[2].rivalName,
      isPlayerMatch: false,
    },
    {
      id: 'qf_4',
      round: 0,
      slotA: 'Dorian Goldveil',
      slotB: 'Sable Ashwright',
      winner: 'Dorian Goldveil',
      isPlayerMatch: false,
    },
  ];

  const sfMatches: TournamentBracketMatch[] = [
    {
      id: 'sf_1',
      round: 1,
      slotA: 'TBD (QF 1)',
      slotB: TOURNAMENT_STAGES[1].rivalName,
      winner: null,
      isPlayerMatch: true,
    },
    {
      id: 'sf_2',
      round: 1,
      slotA: TOURNAMENT_STAGES[2].rivalName,
      slotB: 'Dorian Goldveil',
      winner: null,
      isPlayerMatch: false,
    },
  ];

  const finalMatch: TournamentBracketMatch = {
    id: 'final_1',
    round: 2,
    slotA: 'TBD (SF 1)',
    slotB: 'TBD (SF 2)',
    winner: null,
    isPlayerMatch: true,
  };

  return {
    active: true,
    year,
    stageIndex: 0,
    completedStages: 0,
    eliminated: false,
    champion: false,
    totalTournamentScore: 0,
    crowdEnergy: TOURNAMENT_STAGES[0].crowdEnergyBase,
    matches: [...qfMatches, ...sfMatches, finalMatch],
  };
}

export function advanceTournamentBracket(
  state: TournamentRuntimeState,
  stageWon: boolean,
  stageScore: number
): TournamentRuntimeState {
  const next: TournamentRuntimeState = {
    ...state,
    matches: state.matches.map((m) => ({ ...m })),
  };
  next.totalTournamentScore += Math.round(stageScore);

  const stage = TOURNAMENT_STAGES[state.stageIndex];
  const playerLabel = 'You (Master Smith)';

  if (!stageWon) {
    next.eliminated = true;
    next.active = false;
    const matchId = state.stageIndex === 0 ? 'qf_1' : state.stageIndex === 1 ? 'sf_1' : 'final_1';
    const match = next.matches.find((m) => m.id === matchId);
    if (match) match.winner = stage.rivalName;
    return next;
  }

  next.completedStages = state.stageIndex + 1;

  if (state.stageIndex === 0) {
    const qf1 = next.matches.find((m) => m.id === 'qf_1');
    const sf1 = next.matches.find((m) => m.id === 'sf_1');
    const sf2 = next.matches.find((m) => m.id === 'sf_2');
    if (qf1) qf1.winner = playerLabel;
    if (sf1) sf1.slotA = playerLabel;
    if (sf2) sf2.winner = TOURNAMENT_STAGES[2].rivalName;
    const fin = next.matches.find((m) => m.id === 'final_1');
    if (fin) fin.slotB = TOURNAMENT_STAGES[2].rivalName;
    next.stageIndex = 1;
    next.crowdEnergy = TOURNAMENT_STAGES[1].crowdEnergyBase;
  } else if (state.stageIndex === 1) {
    const sf1 = next.matches.find((m) => m.id === 'sf_1');
    const fin = next.matches.find((m) => m.id === 'final_1');
    if (sf1) sf1.winner = playerLabel;
    if (fin) {
      fin.slotA = playerLabel;
      fin.slotB = TOURNAMENT_STAGES[2].rivalName;
    }
    next.stageIndex = 2;
    next.crowdEnergy = TOURNAMENT_STAGES[2].crowdEnergyBase;
  } else {
    const fin = next.matches.find((m) => m.id === 'final_1');
    if (fin) fin.winner = playerLabel;
    next.champion = true;
    next.active = false;
    next.crowdEnergy = 1.0;
  }

  return next;
}

export function getTournamentStageConfig(
  stageIndex: TournamentStageIndex
): TournamentStageConfig {
  return TOURNAMENT_STAGES[stageIndex] || TOURNAMENT_STAGES[0];
}

export function createTournamentStageSession(
  stage: TournamentStageConfig,
  year: number
): ActiveSessionConfig {
  return {
    mode: 'tournament',
    tournamentStageIndex: stage.stageIndex,
    tournamentYear: year,
    rivalryDurationSec: stage.durationSec,
    rivalryPointsPerSec: stage.rivalPointsPerSec,
    rivalryRewardGold: stage.stageRewardGold,
    rivalryChampionName: 'Master Smith',
    rivalryRivalName: stage.rivalName,
    visitorCrest: stage.rivalCrest,
    visitorAccentHex: stage.rivalAccentHex,
    title: stage.weaponName,
    subtitle: `${formatTournamentYear(year).toUpperCase()} ${stage.stageName.toUpperCase()} · VS ${stage.rivalName.toUpperCase()}`,
    metalId: stage.metalId,
    silhouette: stage.silhouette,
    bpm: stage.bpm,
    approachTime: stage.approachTime,
    trackMeasures: stage.trackMeasures,
    windowScale: stage.windowScale,
    complexity: stage.complexity,
    minQuality: stage.minQuality,
    minAccuracy: stage.minAccuracy,
    heatManagement: stage.stageIndex >= 1,
    heatDecayPerSec: stage.stageIndex === 2 ? 4.2 : stage.stageIndex === 1 ? 3.2 : 0,
    heatMissPenalty: 13,
    isLegendary: stage.stageIndex === 2,
    rewardTitle: stage.stageIndex === 2 ? 'Realm Grand Master' : undefined,
  };
}
