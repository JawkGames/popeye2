/**
 * Data-driven Hazard & Interactive Obstacle Definitions.
 * Every hazard includes explicit telegraph/warning timing so players can react fairly!
 */
export const HAZARDS = {
  fishing_net: {
    id: 'fishing_net',
    frame: 'fishing_net',
    width: 192,
    height: 96,
    crouchPassable: true,
    solidOverhead: true,
  },
  crumbling_bridge: {
    id: 'crumbling_bridge',
    frame: 'rotten_plank',
    width: 128,
    height: 28,
    shakeDuration: 1.0,    // Shakes 1s before snapping!
    respawnDelay: 4.5,
  },
  crane_platform: {
    id: 'crane_platform',
    frame: 'crane_platform',
    width: 144,
    height: 30,
    defaultRangeX: 280,
    defaultSpeed: 130,
  },
  elevator: {
    id: 'elevator',
    frame: 'crane_platform',
    width: 144,
    height: 30,
    defaultRangeY: 260,
    defaultSpeed: 125,
  },
  conveyor: {
    id: 'conveyor',
    frames: ['t_conveyor_0', 't_conveyor_1', 't_conveyor_2'],
    defaultSpeed: 190,
  },
  factory_press: {
    id: 'factory_press',
    frame: 'factory_press',
    width: 100,
    height: 120,
    period: 3.0,
    telegraphDuration: 0.65, // Rattles visibly before slamming down!
    slamDuration: 0.30,
    holdDuration: 0.55,
  },
  flame_pipe: {
    id: 'flame_pipe',
    frame: 'flame_pipe',
    jetFrame: 'flame_jet',
    period: 3.4,
    telegraphDuration: 0.75, // Emits warning sparks before flame erupts!
    activeDuration: 1.15,
  },
  falling_anvil: {
    id: 'falling_anvil',
    frame: 'anvil',
    shadowFrame: 'shadow_warn',
    triggerDistX: 290,
    telegraphDuration: 0.85, // Ground shadow grows before dropping!
    fallSpeed: 760,
    respawnDelay: 4.2,
  },
  falling_weight: {
    id: 'falling_weight',
    frame: 'weight',
    shadowFrame: 'shadow_warn',
    triggerDistX: 310,
    telegraphDuration: 0.80,
    fallSpeed: 820,
    respawnDelay: 4.0,
  },
  swing_load: {
    id: 'swing_load',
    frame: 'swing_load',
    width: 124,
    height: 62,
    defaultLength: 210,
    defaultAmplitude: 0.85,
    defaultSpeed: 1.75,
  },
  spring: {
    id: 'spring',
    frameIdle: 'spring_idle',
    frameBoing: 'spring_boing',
    width: 68,
    height: 46,
    launchVy: -1240,
  },
  cracked_wall: {
    id: 'cracked_wall',
    frame: 'cracked_wall',
    width: 64,
    height: 128,
    minMuscleStage: 3,
    hp: 2,
  },
  heavy_crate: {
    id: 'heavy_crate',
    frame: 'crate',
    width: 80,
    height: 80,
    minMuscleStage: 2,
    hp: 2,
  },
  lit_bomb: {
    id: 'lit_bomb',
    frames: ['bomb_0', 'bomb_1', 'bomb_2'],
    fuseDuration: 9.0,
    blastRadius: 185,
    defuseScore: 400,
  },
  water_zone: {
    id: 'water_zone',
    frames: ['t_water_0', 't_water_1'],
    instantRespawn: true,
  },
};
