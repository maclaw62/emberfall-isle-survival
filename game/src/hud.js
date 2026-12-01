// DOM HUD: vitals, clock, inventory, crafting bar and messages.
import { ITEMS, RECIPES } from './config.js';
import { canCraft, clockLabel, isNight, objective } from './game.js';

export function buildHud(root, onCraft) {
  root.innerHTML = `
    <div class="panel vitals">
      <div class="bar"><span>Health</span><div class="track"><i id="health-fill"></i></div><b id="health-num"></b></div>
      <div class="bar"><span>Hunger</span><div class="track"><i id="hunger-fill"></i></div><b id="hunger-num"></b></div>
      <div class="bar"><span>Stamina</span><div class="track"><i id="stamina-fill"></i></div><b id="stamina-num"></b></div>
    </div>
    <div class="panel clock"><div id="clock"></div><div id="phase"></div></div>
    <div class="panel bag"><h2>Inventory</h2><div id="bag"></div><div id="gear"></div></div>
    <div class="panel objective"><div id="objective"></div><div id="message"></div></div>
    <div class="craftbar" id="craftbar"></div>`;
  const bar = root.querySelector('#craftbar');
  for (const recipe of RECIPES) {
    const button = document.createElement('button');
    button.className = 'craft'; button.dataset.id = recipe.id;
    button.innerHTML = `<b>${recipe.key} · ${recipe.name}</b><small>${recipe.hint}</small><em>${Object.entries(recipe.cost).map(([k, v]) => `${v} ${ITEMS[k].label}`).join(' + ')}</em>`;
    button.addEventListener('click', () => onCraft(recipe));
    bar.appendChild(button);
  }
  return {
    health: root.querySelector('#health-fill'), healthNum: root.querySelector('#health-num'),
    hunger: root.querySelector('#hunger-fill'), hungerNum: root.querySelector('#hunger-num'),
    stamina: root.querySelector('#stamina-fill'), staminaNum: root.querySelector('#stamina-num'),
    clock: root.querySelector('#clock'), phase: root.querySelector('#phase'),
    bag: root.querySelector('#bag'), gear: root.querySelector('#gear'),
    objective: root.querySelector('#objective'), message: root.querySelector('#message'),
    buttons: [...bar.children],
  };
}

export function updateHud(hud, game) {
  const p = game.player;
  hud.health.style.width = `${Math.max(0, p.health)}%`;
  hud.hunger.style.width = `${Math.max(0, p.hunger)}%`;
  hud.stamina.style.width = `${Math.max(0, p.stamina)}%`;
  hud.healthNum.textContent = Math.ceil(p.health);
  hud.hungerNum.textContent = Math.ceil(p.hunger);
  hud.staminaNum.textContent = Math.ceil(p.stamina);
  hud.clock.textContent = clockLabel(game);
  hud.phase.textContent = isNight(game) ? 'Night — wolves hunt' : game.time > 0.66 ? 'Dusk — build now' : 'Day — gather and build';
  hud.bag.innerHTML = Object.entries(ITEMS).map(([id, item]) =>
    `<div class="item"><i style="background:${item.color}"></i>${item.label}<b>${game.inventory[id]}</b></div>`).join('');
  hud.gear.textContent = `${game.hasSpear ? 'Spear equipped' : 'No spear yet'} · Wolves beaten ${game.kills} · Gathered ${game.gathered}`;
  hud.objective.textContent = objective(game);
  hud.message.textContent = game.message;
  hud.buttons.forEach((button, i) => button.classList.toggle('ready', canCraft(game, RECIPES[i])));
}
