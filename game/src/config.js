// Emberfall Isle: shared tuning for the world, the day cycle and crafting.
export const VIEW = { width: 960, height: 640 };
export const TILE = 32;
export const WORLD = { cols: 52, rows: 34 };
export const DAY_LENGTH = 150; // seconds for one full day and night
export const START_TIME = 0.30; // 0 = midnight, 0.30 = mid-morning

export const ITEMS = {
  wood: { label: 'Wood', color: '#b07a45' },
  stone: { label: 'Stone', color: '#9aa3ad' },
  berry: { label: 'Berries', color: '#d95f8e' },
  fiber: { label: 'Fiber', color: '#7fae5a' },
  meat: { label: 'Meat', color: '#c65b4e' },
};

export const RECIPES = [
  { id: 'campfire', key: '1', name: 'Campfire', cost: { wood: 3, stone: 2 }, hint: 'Warmth, healing, wolf-light' },
  { id: 'shelter', key: '2', name: 'Shelter wall', cost: { wood: 4, fiber: 1 }, hint: 'Blocks wolves and wind' },
  { id: 'spear', key: '3', name: 'Spear', cost: { wood: 2, stone: 1, fiber: 1 }, hint: 'Hits harder, reaches farther' },
  { id: 'meal', key: '4', name: 'Trail meal', cost: { berry: 2, meat: 1 }, hint: 'Cooked: restores hunger' },
];

export const PALETTE = {
  grassA: '#79a85b', grassB: '#6f9c52', grassC: '#87b568',
  sand: '#d9c48f', water: '#4f8fa8', deepWater: '#3b7390',
  trunk: '#6d4a2f', leaf: '#3f7d3a', leafDark: '#2f612c', pine: '#2e5d46',
  rock: '#8d97a1', rockDark: '#6e7883', berry: '#c94f7c', flower: '#e8d06a',
  skin: '#e8b48c', coat: '#b8543f', scarf: '#e0a83c', pants: '#4a5a6a',
  wolf: '#5a5f6e', wolfDark: '#3c404c', fire: '#f2a03d', ember: '#e05b2a',
  woodWall: '#8a5f3a', woodDark: '#6b4626',
};
