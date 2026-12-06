/**
 * Popeye 2 — Central Data-Driven Configuration
 * All physics, speeds, damages, scores, muscle-arm values, difficulties, AdMob IDs, and version live here.
 */
export const CONFIG = {
  surum: '1.0.0',

  // Base design viewport (16:9 safe core; ultrawide extends parallax/world seamlessly with zero black bars)
  baseWidth: 1920,
  baseHeight: 1080,
  tileSize: 64,

  // Popeye physical tuning (height ~ 1/5 of 1080px = 216px visual, ~168px standing hitbox, half height crouched!)
  player: {
    visualScale: 1.15,
    bodyWidth: 66,
    standHeight: 164,
    crouchHeight: 82,
    gravity: 2150,
    walkSpeed: 340,
    runSpeed: 490,
    superRunSpeed: 610,
    crouchWalkSpeed: 195,
    accel: 2400,
    drag: 2200,
    // Jump peak ~ 2.5 tiles (~172px): v^2 / (2*g) => sqrt(2 * 2150 * 176) ~= 870
    jumpVelocity: -875,
    jumpCutMultiplier: 0.48,
    springVelocity: -1240,
    coyoteTime: 0.10,        // seconds
    jumpBufferTime: 0.10,    // seconds
    climbSpeed: 280,
    ropeSwingSpeed: 2.8,
    ropeSwingMaxAngle: 0.72, // radians
    ropeJumpBoostX: 520,
    ropeJumpBoostY: -760,
    invulnDuration: 2.0,     // 2s blinking invulnerability after getting up
    knockdownDuration: 0.65,
    punchComboWindow: 0.42,
    punchDuration: 0.28,
    punchCooldown: 0.12,
    punchReach: 94,
    maxLives: 3,
    carrySpeedFactor: 0.84,
  },

  // Muscle Arm Gauge (KAS KOLU — 6 stages: 0 = scrawny .. 5 = super massive!)
  muscle: {
    maxStage: 5,
    startStage: 1,
    minDecayStage: 0,
    maxValue: 100,
    startValue: 26,
    spinachCanGain: 45,
    cauldronGain: 100,
    superModeDuration: 10.0,  // 10s SUPER mode from Spinach Cauldron or max burst
    passiveDrainPerSec: 1.65,
    hurtDropValue: 26,
    stageThresholds: [0, 18, 36, 56, 76, 94],
    stageDamage: [1, 1, 2, 2, 3, 5],
    stageKnockback: [220, 290, 380, 480, 620, 920],
    breakWallMinStage: 3,     // Required muscle stage to smash cracked walls / heavy crates
  },

  // Scoring & Star thresholds
  scores: {
    goon: 200,
    worldEnemy: 150,
    bossHit: 100,
    bossDefeat: 2000,
    spinach: 250,
    cauldron: 500,
    hamburger: 150,
    wimpyFed: 500,
    sweepeaRescue: 800,
    jeepBonus: 1000,
    bombDefuse: 400,
    secretStar: 750,
    key: 300,
    chest: 600,
    timeBonusPerSec: 15,
    starThresholds: {
      twoStarScoreRatio: 0.55,
      threeStarRequiresNoDeathAndSecret: true,
    },
  },

  // Difficulty presets
  difficulties: {
    easy: {
      id: 'easy',
      enemyHpScale: 0.75,
      enemySpeedScale: 0.85,
      enemyDamage: 1,
      timeMultiplier: 1.35,
      muscleDrainScale: 0.65,
      scoreMultiplier: 0.85,
    },
    normal: {
      id: 'normal',
      enemyHpScale: 1.0,
      enemySpeedScale: 1.0,
      enemyDamage: 1,
      timeMultiplier: 1.0,
      muscleDrainScale: 1.0,
      scoreMultiplier: 1.0,
    },
    hard: {
      id: 'hard',
      enemyHpScale: 1.4,
      enemySpeedScale: 1.22,
      enemyDamage: 1,
      timeMultiplier: 0.82,
      muscleDrainScale: 1.35,
      scoreMultiplier: 1.35,
    },
  },

  // Camera follow (deadzone + look-ahead in facing direction)
  camera: {
    deadzoneWidth: 220,
    deadzoneHeight: 150,
    lookAheadX: 165,
    lookAheadLerp: 0.06,
    followLerpX: 0.12,
    followLerpY: 0.10,
    enemyWakeMarginX: 380,
    enemyWakeMarginY: 320,
  },

  // AdMob — SINGLE PLACE for all Ad IDs (currently Google Official Android TEST IDs!)
  // Replace with your live AdMob App & Unit IDs before Play Store release.
  admob: {
    enabled: true,
    testing: true,
    interstitialEveryNLevels: 2,
    ids: {
      androidAppId: 'ca-app-pub-3940256099942544~3347511713',
      bannerMenu: 'ca-app-pub-3940256099942544/6300978111',
      interstitialLevel: 'ca-app-pub-3940256099942544/1033173712',
      rewardedContinue: 'ca-app-pub-3940256099942544/5224354917',
    },
  },

  // Worlds metadata (4 worlds x 4 stages = 16 stages)
  worlds: [
    {
      id: 1,
      key: 'world1',
      surface: 'wood',
      bgm: 'bgm_world1',
      bgLayers: [
        { key: 'w1_sky', speed: 0.0 },
        { key: 'w1_far', speed: 0.12 },
        { key: 'w1_mid', speed: 0.28 },
        { key: 'w1_near', speed: 0.50 },
        { key: 'w1_sea', speed: 0.72 },
      ],
      tiles: { top: 't_w1_top', solid: 't_w1_solid', plat: 't_w1_plat' },
      accentColor: '#29b6f6',
    },
    {
      id: 2,
      key: 'world2',
      surface: 'dirt',
      bgm: 'bgm_world2',
      bgLayers: [
        { key: 'w2_sky', speed: 0.0 },
        { key: 'w2_far', speed: 0.12 },
        { key: 'w2_mid', speed: 0.30 },
        { key: 'w2_near', speed: 0.52 },
        { key: 'w2_mist', speed: 0.75 },
      ],
      tiles: { top: 't_w2_top', solid: 't_w2_solid', plat: 't_w2_plat' },
      accentColor: '#43a047',
    },
    {
      id: 3,
      key: 'world3',
      surface: 'metal',
      bgm: 'bgm_world3',
      bgLayers: [
        { key: 'w3_sky', speed: 0.0 },
        { key: 'w3_far', speed: 0.12 },
        { key: 'w3_mid', speed: 0.28 },
        { key: 'w3_near', speed: 0.48 },
        { key: 'w3_pipes', speed: 0.70 },
      ],
      tiles: { top: 't_w3_top', solid: 't_w3_solid', plat: 't_w3_plat' },
      accentColor: '#26a69a',
    },
    {
      id: 4,
      key: 'world4',
      surface: 'metal',
      bgm: 'bgm_world4',
      bgLayers: [
        { key: 'w4_sky', speed: 0.0 },
        { key: 'w4_far', speed: 0.10 },
        { key: 'w4_mid', speed: 0.26 },
        { key: 'w4_near', speed: 0.46 },
        { key: 'w4_cranes', speed: 0.68 },
      ],
      tiles: { top: 't_w4_top', solid: 't_w4_solid', plat: 't_w4_plat' },
      accentColor: '#ef6c00',
    },
  ],

  // Animation specifications with preserved per-frame durations (ms) & footstep sync frames
  animations: {
    popeye: [
      { key: 'popeye_idle', prefix: 'idle_', count: 4, durations: [180, 180, 180, 180], repeat: -1 },
      { key: 'popeye_walk', prefix: 'walk_', count: 6, durations: [100, 95, 100, 100, 95, 100], repeat: -1, stepFrames: [1, 4] },
      { key: 'popeye_run', prefix: 'run_', count: 6, durations: [72, 68, 72, 72, 68, 72], repeat: -1, stepFrames: [1, 4] },
      { key: 'popeye_jump_up', prefix: 'jump_up_', count: 3, durations: [70, 90, 140], repeat: 0 },
      { key: 'popeye_fall', prefix: 'fall_', count: 3, durations: [90, 90, 90], repeat: -1 },
      { key: 'popeye_land', prefix: 'land_', count: 3, durations: [55, 55, 65], repeat: 0 },
      { key: 'popeye_crouch', prefix: 'crouch_', count: 3, durations: [55, 55, 120], repeat: 0 },
      { key: 'popeye_crouch_walk', prefix: 'crouch_walk_', count: 4, durations: [110, 110, 110, 110], repeat: -1, stepFrames: [0, 2] },
      { key: 'popeye_climb_ladder', prefix: 'climb_ladder_', count: 4, durations: [110, 100, 110, 100], repeat: -1, climbFrames: [0, 2] },
      { key: 'popeye_climb_rope', prefix: 'climb_rope_', count: 4, durations: [110, 100, 110, 100], repeat: -1, climbFrames: [0, 2] },
      { key: 'popeye_rope_swing', prefix: 'rope_swing_', count: 4, durations: [140, 140, 140, 140], repeat: -1 },
      { key: 'popeye_punch', prefix: 'punch_', count: 6, durations: [55, 75, 65, 65, 95, 70], repeat: 0 },
      { key: 'popeye_crouch_punch', prefix: 'crouch_punch_', count: 4, durations: [55, 85, 70, 60], repeat: 0 },
      { key: 'popeye_air_kick', prefix: 'air_kick_', count: 4, durations: [60, 110, 110, 70], repeat: 0 },
      { key: 'popeye_hurt', prefix: 'hurt_', count: 3, durations: [80, 100, 90], repeat: 0 },
      { key: 'popeye_knockdown', prefix: 'knockdown_', count: 5, durations: [95, 140, 180, 130, 110], repeat: 0 },
      { key: 'popeye_eat_spinach', prefix: 'eat_spinach_', count: 6, durations: [100, 110, 110, 120, 140, 120], repeat: 0 },
      { key: 'popeye_super_run', prefix: 'super_run_', count: 6, durations: [58, 55, 58, 58, 55, 58], repeat: -1, stepFrames: [1, 4] },
      { key: 'popeye_carry_baby', prefix: 'carry_baby_', count: 4, durations: [115, 110, 115, 110], repeat: -1, stepFrames: [1, 3] },
      { key: 'popeye_defuse_bomb', prefix: 'defuse_bomb_', count: 4, durations: [80, 90, 90, 80], repeat: 0 },
      { key: 'popeye_victory', prefix: 'victory_', count: 4, durations: [140, 150, 150, 160], repeat: -1 },
      { key: 'popeye_death', prefix: 'death_', count: 5, durations: [110, 120, 140, 180, 260], repeat: 0 },
    ],
    bluto: [
      { key: 'bluto_idle', prefix: 'idle_', count: 4, durations: [180, 180, 180, 180], repeat: -1 },
      { key: 'bluto_walk', prefix: 'walk_', count: 4, durations: [130, 125, 130, 125], repeat: -1 },
      { key: 'bluto_club_swing', prefix: 'club_swing_', count: 4, durations: [140, 95, 110, 120], repeat: 0 },
      { key: 'bluto_charge', prefix: 'charge_', count: 4, durations: [80, 75, 80, 75], repeat: -1 },
      { key: 'bluto_throw', prefix: 'throw_', count: 4, durations: [130, 110, 95, 120], repeat: 0 },
      { key: 'bluto_hurt', prefix: 'hurt_', count: 3, durations: [85, 110, 90], repeat: 0 },
      { key: 'bluto_stunned', prefix: 'stunned_', count: 4, durations: [140, 140, 140, 140], repeat: -1 },
      { key: 'bluto_defeat', prefix: 'defeat_', count: 4, durations: [130, 150, 170, 260], repeat: 0 },
      { key: 'bluto_carry_olive', prefix: 'carry_olive_', count: 4, durations: [95, 90, 95, 90], repeat: -1 },
    ],
    npcs: [
      { key: 'olive_cage_wait', prefix: 'olive_cage_wait_', count: 4, durations: [220, 220, 220, 220], repeat: -1 },
      { key: 'olive_call_help', prefix: 'olive_call_help_', count: 4, durations: [140, 140, 140, 140], repeat: -1 },
      { key: 'olive_joy', prefix: 'olive_joy_', count: 4, durations: [130, 130, 130, 130], repeat: -1 },
      { key: 'wimpy_ask_burger', prefix: 'wimpy_ask_burger_', count: 4, durations: [200, 200, 200, 200], repeat: -1 },
      { key: 'wimpy_eat', prefix: 'wimpy_eat_', count: 4, durations: [140, 140, 140, 140], repeat: -1 },
      { key: 'wimpy_step_aside', prefix: 'wimpy_step_aside_', count: 4, durations: [140, 140, 140, 180], repeat: 0 },
      { key: 'sweepea_crawl', prefix: 'sweepea_crawl_', count: 4, durations: [150, 150, 150, 150], repeat: -1 },
      { key: 'sweepea_cry', prefix: 'sweepea_cry_', count: 4, durations: [150, 150, 150, 150], repeat: -1 },
      { key: 'sweepea_laugh', prefix: 'sweepea_laugh_', count: 4, durations: [140, 140, 140, 140], repeat: -1 },
      { key: 'jeep_appear', prefix: 'jeep_appear_', count: 4, durations: [100, 100, 100, 120], repeat: 0 },
      { key: 'jeep_jump', prefix: 'jeep_jump_', count: 4, durations: [120, 120, 120, 120], repeat: -1 },
      { key: 'jeep_vanish', prefix: 'jeep_vanish_', count: 4, durations: [100, 100, 100, 120], repeat: 0 },
    ],
    enemies: [
      { key: 'goon_walk', prefix: 'goon_walk_', count: 4, durations: [145, 140, 145, 140], repeat: -1 },
      { key: 'goon_punch', prefix: 'goon_punch_', count: 4, durations: [120, 95, 110, 110], repeat: 0 },
      { key: 'goon_hurt', prefix: 'goon_hurt_', count: 3, durations: [80, 100, 80], repeat: 0 },
      { key: 'goon_defeat', prefix: 'goon_defeat_', count: 4, durations: [110, 120, 140, 200], repeat: 0 },
      { key: 'seagull_walk', prefix: 'seagull_walk_', count: 4, durations: [110, 110, 110, 110], repeat: -1 },
      { key: 'seagull_attack', prefix: 'seagull_attack_', count: 4, durations: [85, 85, 85, 85], repeat: -1 },
      { key: 'seagull_defeat', prefix: 'seagull_defeat_', count: 3, durations: [110, 120, 160], repeat: 0 },
      { key: 'rat_walk', prefix: 'rat_walk_', count: 4, durations: [105, 105, 105, 105], repeat: -1 },
      { key: 'rat_attack', prefix: 'rat_attack_', count: 4, durations: [90, 90, 90, 90], repeat: 0 },
      { key: 'rat_defeat', prefix: 'rat_defeat_', count: 3, durations: [110, 120, 160], repeat: 0 },
      { key: 'monkey_walk', prefix: 'monkey_walk_', count: 4, durations: [140, 140, 140, 140], repeat: -1 },
      { key: 'monkey_attack', prefix: 'monkey_attack_', count: 4, durations: [140, 110, 110, 120], repeat: 0 },
      { key: 'monkey_defeat', prefix: 'monkey_defeat_', count: 3, durations: [110, 120, 160], repeat: 0 },
      { key: 'robot_walk', prefix: 'robot_walk_', count: 4, durations: [120, 120, 120, 120], repeat: -1 },
      { key: 'robot_attack', prefix: 'robot_attack_', count: 4, durations: [110, 90, 90, 110], repeat: 0 },
      { key: 'robot_defeat', prefix: 'robot_defeat_', count: 3, durations: [110, 120, 160], repeat: 0 },
      { key: 'worker_goon_walk', prefix: 'worker_goon_walk_', count: 4, durations: [140, 140, 140, 140], repeat: -1 },
      { key: 'worker_goon_attack', prefix: 'worker_goon_attack_', count: 4, durations: [125, 100, 100, 110], repeat: 0 },
      { key: 'worker_goon_defeat', prefix: 'worker_goon_defeat_', count: 3, durations: [110, 120, 160], repeat: 0 },
    ],
  },
};
