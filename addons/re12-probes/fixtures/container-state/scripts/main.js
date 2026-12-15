import { BlockPermutation, EnchantmentTypes, ItemStack, system, world } from "@minecraft/server";

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
const inventory = holder => holder.getComponent("minecraft:inventory").container;
function describe(item) {
  if (!item) return null;
  return { id:item.typeId, amount:item.amount, damage:item.getComponent("minecraft:durability")?.damage,
    lore:item.getLore(), enchantments:item.getComponent("minecraft:enchantable")?.getEnchantments().map(e=>[e.type.id,e.level]) };
}
async function measure(name, run) {
  try { console.warn("RE12_STORAGE " + JSON.stringify({ name, result:await run() })); }
  catch (error) { console.warn("RE12_STORAGE " + JSON.stringify({name,error:String(error)})); }
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== "re12:storage" || e.sourceType !== "Server") return;
  const dim = world.getDimension("overworld");
  const cmd = command => dim.runCommand(command).successCount;
  if (!cmd("tickingarea add circle 12 200 12 2 re12_storage true")) return;
  try {
    await wait(40);
    const loc = (x,y=201) => ({x,y,z:12});
    async function place(stack,x,z) {
      const dispenser=dim.getBlock({x,y:200,z});
      const cell=dim.getBlock({x,y:201,z});
      const power=dim.getBlock({x:x+1,y:200,z});
      if (![dispenser,cell,power].every(b=>b.isAir)) throw Error("Expected empty placement cells");
      dispenser.setPermutation(BlockPermutation.resolve("minecraft:dispenser",{facing_direction:1}));
      inventory(dispenser).setItem(0,stack);
      await wait(3);
      power.setType("minecraft:redstone_block");
      await wait(12);
      return {block:cell.typeId,slot:cell.typeId.includes("shulker_box") ? describe(inventory(cell).getItem(0)) : null};
    }
    await measure("property_bytes", () => {
      const samples=[];
      for(const [label,value] of [["ascii_32767","a".repeat(32767)],["ascii_32768","a".repeat(32768)],["utf8_32767","가".repeat(10922)+"a"],["utf8_32768","가".repeat(10922)+"aa"]]) {
        world.setDynamicProperty("re12:bytes","control");
        let error=null;
        try {world.setDynamicProperty("re12:bytes",value);} catch(e) {error=e.name;}
        const stored=world.getDynamicProperty("re12:bytes");samples.push({label,error,exact:stored===value,keptControl:stored==="control"});
      }
      world.setDynamicProperty("re12:bytes",undefined);return samples;
    });
    for (const damage of [0,17]) {
      const x = damage === 0 ? 10 : 20;
      await measure("slot_" + damage, () => {
        const b = dim.getBlock(loc(x)); if (!b.isAir) throw Error("Expected air");
        b.setType("minecraft:barrel"); const c=inventory(b);
        const success=cmd("replaceitem block "+x+" 201 12 slot.container 0 minecraft:iron_pickaxe 1 "+damage);
        const copy=c.getItem(0); copy.setLore(["copy"]);
        const before=describe(c.getItem(0)); c.setItem(1,copy);
        return {success,before,destination:describe(c.getItem(1)),source:describe(c.getItem(0))};
      });
      let dropped;
      await measure("shulker_"+damage, async()=>{
        const sx=x+5,pos=loc(sx);const b=dim.getBlock(pos);if(!b.isAir)throw Error("Expected air");
        b.setType("minecraft:undyed_shulker_box");
        if(damage) inventory(b).setItem(0,new ItemStack("minecraft:stick",3));
        const find=()=>dim.getEntities({type:"minecraft:item",location:pos,maxDistance:3});
        const prior=find().length;
        const success=cmd("setblock "+sx+" 201 12 air destroy");await wait(2);
        const entities=find();
        if(entities.length !== 1) throw Error("Expected one drop");
        dropped=entities[0].getComponent("minecraft:item").itemStack;
        const placed=await place(dropped,sx,18);
        return {prior,success,placed,drops:entities.map(e=>{const stack=e.getComponent("minecraft:item").itemStack;return {id:stack.typeId,amount:stack.amount,components:stack.getComponents().map(c=>c.typeId)};})};
      });
      await measure("cart_" + damage, async () => {
        const cx=x+3, dx=cx+8;
        const ground=dim.getBlock(loc(cx,200)); if(!ground.isAir) throw Error("Expected empty floor");
        ground.setType("minecraft:stone");
        const cart=dim.spawnEntity("minecraft:chest_minecart",{x:cx+0.5,y:201,z:12.5});
        const tool=new ItemStack("minecraft:iron_pickaxe"); tool.getComponent("minecraft:durability").damage=damage;
        tool.setLore(["cart "+damage]);tool.getComponent("minecraft:enchantable").addEnchantment({type:EnchantmentTypes.get("unbreaking"),level:1});
        inventory(cart).setItem(0,tool); inventory(cart).setItem(1,dropped);
        const before=describe(inventory(cart).getItem(0));
        const saved=cmd("structure save re12:cart"+damage+" "+cx+" 200 12 "+cx+" 202 12 true disk false");
        const find=()=>dim.getEntities({type:"minecraft:chest_minecart",location:loc(dx),maxDistance:4});
        const prior=find().length;
        const loaded=cmd("structure load re12:cart"+damage+" "+dx+" 200 12");
        const carts=find();
        if(carts.length !== 1) throw Error("Expected one restored cart, found " + carts.length);
        const nested=await place(inventory(carts[0]).getItem(1),cx,16);
        return {nested,saved,loaded,prior,count:carts.length,before,restored:describe(inventory(carts[0]).getItem(0)),destinationFloor:dim.getBlock(loc(dx,200)).typeId};
      });

    }
  } finally { cmd("tickingarea remove re12_storage"); console.warn("RE12_STORAGE_DONE"); }
});
