import type {
  AchievementConfig,
  AchievementId,
  ActiveSessionConfig,
  BladeRank,
  SaveData,
} from './types';

export const ACHIEVEMENTS: AchievementConfig[] = [
  {
    id: 'first_blade',
    name: 'First Temper',
    tier: 'bronze',
    category: 'forging',
    icon: '⚒',
    description: 'Forge your first weapon from glowing ingot to finished edge without shattering.',
    requirementLabel: 'Forge 1 blade',
    rewardGold: 75,
  },
  {
    id: 'flawless_rank_s',
    name: 'Mirror-Edge Virtuoso',
    tier: 'gold',
    category: 'forging',
    icon: '★',
    description: 'Achieve an S-Rank masterwork with at least 92% accuracy and 88% blade quality.',
    requirementLabel: 'Forge any S-Rank blade',
    rewardGold: 150,
  },
  {
    id: 'perfect_streak_12',
    name: 'Rhythmic Cadence',
    tier: 'silver',
    category: 'timing',
    icon: '⚡',
    description: 'Strike 12 consecutive Perfect beats in a single forging symphony.',
    requirementLabel: '12x Perfect streak',
    rewardGold: 120,
  },
  {
    id: 'perfect_streak_25',
    name: 'Anvil Metronome',
    tier: 'legendary',
    category: 'timing',
    icon: '✦',
    description: 'Maintain unbroken rhythmic mastery with 25 consecutive Perfect hammer strikes.',
    requirementLabel: '25x Perfect streak',
    rewardGold: 260,
  },
  {
    id: 'tight_tempo_legend',
    name: 'Crucible Under Pressure',
    tier: 'legendary',
    category: 'timing',
    icon: '⚔',
    description: 'Craft a Legendary weapon under tight timing constraints (136+ BPM or ≤ 0.85× window) without shattering.',
    requirementLabel: 'Forge tight-timing Legendary',
    rewardGold: 250,
  },
  {
    id: 'flawless_legend',
    name: 'Mythic Perfection',
    tier: 'legendary',
    category: 'forging',
    icon: '♛',
    description: 'Forge a Legendary weapon to S-Rank perfection under strict forging standards.',
    requirementLabel: 'S-Rank Legendary blade',
    rewardGold: 300,
  },
  {
    id: 'master_contract_clear',
    name: 'Oath of the Guild',
    tier: 'gold',
    category: 'contracts',
    icon: '◈',
    description: 'Complete your first Master Smith Contract while managing blade heat and quality.',
    requirementLabel: 'Complete 1 Contract',
    rewardGold: 180,
  },
  {
    id: 'three_contracts',
    name: "Grand Patron's Choice",
    tier: 'legendary',
    category: 'contracts',
    icon: '❖',
    description: 'Fulfill three separate Master Smith Contracts for the realm’s highest patrons.',
    requirementLabel: 'Complete 3 Contracts',
    rewardGold: 320,
  },
  {
    id: 'rivalry_victor',
    name: 'Anvil Sovereign',
    tier: 'gold',
    category: 'contracts',
    icon: '⚑',
    description: 'Out-forge your challenger and claim victory in a timed Apprentice Rivalry Contest.',
    requirementLabel: 'Win 1 Rivalry Contest',
    rewardGold: 180,
  },
  {
    id: 'guild_upgrade_first',
    name: "Master's Tutelage",
    tier: 'bronze',
    category: 'guild',
    icon: '▲',
    description: 'Invest Forge Gold to unlock your first node in the Apprentice Guild Upgrade Tree.',
    requirementLabel: 'Unlock 1 Guild Upgrade',
    rewardGold: 80,
  },
  {
    id: 'legendary_workshop_perk',
    name: 'Sanctum Architect',
    tier: 'gold',
    category: 'guild',
    icon: '✧',
    description: 'Unlock a Legendary Workshop Perk in the Apprentice Guild Upgrade Tree.',
    requirementLabel: 'Unlock a Workshop Perk',
    rewardGold: 160,
  },
  {
    id: 'guild_grandmaster',
    name: 'Grandmaster of the Guild',
    tier: 'legendary',
    category: 'guild',
    icon: '✪',
    description: 'Unlock any Tier 3 Capstone mastery in the Apprentice Guild Upgrade Tree.',
    requirementLabel: 'Unlock any Tier 3 Upgrade',
    rewardGold: 280,
  },
  {
    id: 'rune_artisan',
    name: "Runesmith's Mark",
    tier: 'silver',
    category: 'forging',
    icon: 'ᛟ',
    description: 'Etch glowing runes onto a finished blade at the Rune Engraving Station.',
    requirementLabel: 'Engrave 1 blade',
    rewardGold: 100,
  },
];

export const VALID_ACHIEVEMENT_IDS = new Set<AchievementId>(ACHIEVEMENTS.map((a) => a.id));

export function getAchievementConfig(id: AchievementId): AchievementConfig | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

export function isTightTimingConstraint(bpm: number, windowScale?: number): boolean {
  return bpm >= 136 || (typeof windowScale === 'number' && windowScale <= 0.85);
}

export interface AchievementEvalContext {
  save: SaveData;
  session?: ActiveSessionConfig;
  rank?: BladeRank;
  accuracy?: number;
  shattered?: boolean;
  rivalryWon?: boolean;
  livePerfectStreak?: number;
  justEngraved?: boolean;
}

/**
 * Evaluates all achievements against the current SaveData and optional run context,
 * returning the list of newly satisfied AchievementConfig entries (not yet unlocked).
 */
export function evaluateNewAchievements(ctx: AchievementEvalContext): AchievementConfig[] {
  const { save } = ctx;
  const has = (id: AchievementId) => Boolean(save.unlockedAchievements[id]);
  const newlyUnlocked: AchievementConfig[] = [];

  const check = (id: AchievementId, condition: boolean) => {
    if (!condition || has(id)) return;
    const cfg = getAchievementConfig(id);
    if (cfg) newlyUnlocked.push(cfg);
  };

  const bestStreak = Math.max(save.trophyStats.bestPerfectStreak, ctx.livePerfectStreak ?? 0);
  const forgedRun = Boolean(ctx.session && ctx.shattered === false);
  const isLegRun = Boolean(forgedRun && ctx.session?.isLegendary);
  const isTightLeg = Boolean(
    isLegRun && ctx.session && isTightTimingConstraint(ctx.session.bpm, ctx.session.windowScale)
  );

  check('first_blade', save.trophyStats.totalBladesForged >= 1 || save.blades.length >= 1 || forgedRun);
  check(
    'flawless_rank_s',
    (forgedRun && ctx.rank === 'S') || save.blades.some((b) => b.rank === 'S')
  );
  check('perfect_streak_12', bestStreak >= 12);
  check('perfect_streak_25', bestStreak >= 25);
  check(
    'tight_tempo_legend',
    isTightLeg ||
      save.trophyStats.tightTimingLegendaries >= 1 ||
      save.blades.some(
        (b) => b.isLegendary && isTightTimingConstraint(b.bpm ?? 0, b.windowScale)
      )
  );
  check(
    'flawless_legend',
    (isLegRun && ctx.rank === 'S') || save.blades.some((b) => b.isLegendary && b.rank === 'S')
  );
  check('master_contract_clear', save.completedContracts.length >= 1);
  check('three_contracts', save.completedContracts.length >= 3);
  check('rivalry_victor', Boolean(ctx.rivalryWon) || save.completedRivalries.length >= 1);
  check('guild_upgrade_first', save.guildUpgrades.length >= 1);
  check(
    'legendary_workshop_perk',
    save.guildUpgrades.includes('ws_1') ||
      save.guildUpgrades.includes('ws_2') ||
      save.guildUpgrades.includes('ws_3')
  );
  check(
    'guild_grandmaster',
    save.guildUpgrades.includes('mc_3') ||
      save.guildUpgrades.includes('qu_3') ||
      save.guildUpgrades.includes('ws_3')
  );
  check(
    'rune_artisan',
    Boolean(ctx.justEngraved) ||
      save.blades.some((b) => Boolean(b.engraving && b.engraving.strokes.length > 0))
  );

  return newlyUnlocked;
}
