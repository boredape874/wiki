import { world, system } from '@minecraft/server';

const PARAMS = ['per', 'amp', 'pit', 'rol', 'off', 'hop'];

function setIfChanged(entity, key, value) {
  if (entity.getProperty(key) !== value) entity.setProperty(key, value);
}

function kartOf(rider) {
  const vehicle = rider.getComponent('minecraft:riding')?.entityRidingOn;
  return vehicle?.isValid && vehicle.matches({ families: ['rlk_kart'] }) ? vehicle : undefined;
}

function syncRider(rider) {
  const kart = kartOf(rider);
  setIfChanged(rider, 'rlk:on', !!kart);
  if (!kart) return;
  for (const p of PARAMS) setIfChanged(rider, `rlk:${p}`, kart.getProperty(`rlk:${p}`));
  const seat = kart.getComponent('minecraft:rideable')?.getSeats()[0]?.position;
  if (!seat) return;
  setIfChanged(rider, 'rlk:sx', seat.x);
  setIfChanged(rider, 'rlk:sy', seat.y);
  setIfChanged(rider, 'rlk:sz', seat.z);
}

system.runInterval(() => {
  for (const player of world.getPlayers()) syncRider(player);
}, 1);

world.afterEvents.entitySpawn.subscribe(({ entity }) => {
  if (entity.isValid && entity.matches({ families: ['rlk_kart'] })) entity.setProperty('rlk:off', Math.random());
});

function hop(kart) {
  const next = (kart.getProperty('rlk:hop') + 1) % 1000;
  kart.setProperty('rlk:hop', next);
  for (const rider of kart.getComponent('minecraft:rideable')?.getRiders() ?? []) {
    if (rider.typeId === 'minecraft:player') rider.setProperty('rlk:hop', next);
  }
}

system.afterEvents.scriptEventReceive.subscribe(({ id }) => {
  if (id !== 'rlk:hop') return;
  for (const kart of world.getDimension('overworld').getEntities({ families: ['rlk_kart'] })) hop(kart);
});
