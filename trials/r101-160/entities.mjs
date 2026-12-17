// A single geometry in block units of 16 pixels. The origin of each group
// is its centre, so the visible bounds cover all four members on either side.
export function entities(group,put){
  function create(name,count,interactions){
    const identifier='rt:'+name,geo='geometry.rt.'+name;
    const props={},components={
      'minecraft:physics':{has_gravity:false,has_collision:false},
      'minecraft:pushable':{is_pushable:false,is_pushable_by_piston:false},
      'minecraft:collision_box':{width:interactions?1:0.1,height:interactions?1.8:0.1},
      'minecraft:damage_sensor':{triggers:{cause:'all',deals_damage:'no'}},
      'minecraft:timer':{time:90,looping:false,time_down_event:{event:'rt:expire',target:'self'}}
    };
    const events={'rt:expire':{add:{component_groups:['rt:remove']}}};
    if(interactions){
      components['minecraft:interact']={interactions:interactions.map(letter=>{
        const event='rt:hit_'+letter;
        events[event]={queue_command:{command:'tag @s add rt_'+letter}};
        return {interact_text:'RT '+letter,on_interact:{event,target:'self'},use_item:false,swing:true};
      })};
    }
    const bones=[],parts=[];
    const bone=(key,origin,size,expr)=>{
      bones.push({name:key,pivot:[0,0,0],cubes:[{origin,size,uv:[0,0]}]});
      if(expr)parts.push({[key]:expr});
    };
    if(interactions)bone('target',[-7,0,-7],[14,26,14]);
    const property=(max,value)=>({type:'int',range:[0,max],default:value,client_sync:true});
    if(name==='packed')props['rt:mask']=property(15,15);
    if(name==='split')for(let i=0;i<4;i++)props['rt:f'+i]=property(1,1);
    for(let j=0;j<count;j++){
      const x=16*j-8*(count-1);
      if(name!=='ports')bone('core'+j,[x-8,5,-3],[16,6,6]);
      for(let i=0;i<4;i++){
        let show;
        if(name==='lod')show='q.distance_from_camera < 24.0';
        if(name==='packed')show="math.mod(math.floor(q.property('rt:mask') / "+(2**i)+".0), 2.0) > 0.0";
        if(name==='split')show="q.property('rt:f"+i+"') > 0.0";
        const d=[[-7,4,-4],[5,4,-4],[-4,4,-8],[-4,4,3]][i];
        bone('plate'+j+'_'+i,[d[0]+x,d[1],d[2]],i<2?[2,8,8]:[8,8,5],show);
      }
    }
    put('bp/entities/'+name+'.json',{format_version:'1.21.90','minecraft:entity':{
      description:{identifier,is_summonable:true,is_spawnable:false,...(Object.keys(props).length?{properties:props}:{})},
      component_groups:{'rt:remove':{'minecraft:instant_despawn':{}}},components,events}});
    put('rp/models/entity/'+name+'.geo.json',{format_version:'1.12.0','minecraft:geometry':[{
      description:{identifier:geo,texture_width:64,texture_height:64,visible_bounds_width:count+2,visible_bounds_height:4,visible_bounds_offset:[0,1,0]},bones}]});
    const controller='controller.render.rt_'+name;
    put('rp/render_controllers/'+name+'.json',{format_version:'1.10.0',render_controllers:{[controller]:{
      geometry:'Geometry.default',materials:[{'*':'Material.default'}],textures:['Texture.default'],...(parts.length?{part_visibility:parts}:{})}}});
    put('rp/entity/'+name+'.entity.json',{format_version:'1.10.0','minecraft:client_entity':{description:{
      identifier,materials:{default:'entity_alphatest'},textures:{default:'textures/rt/icon2'},geometry:{default:geo},render_controllers:[controller]}}});
  }
  if(group==='pad'){
    create('targeta',0,['A']);create('targetb',0,['A','B']);create('targetc',0,['B','A']);
  }else{
    for(const name of ['single','ports','lod','packed','split','quad'])create(name,name==='quad'?4:1);
    put('bp/blocks/core.json',{format_version:'1.21.90','minecraft:block':{
      description:{identifier:'rt:core'},components:{
        'minecraft:geometry':'geometry.rt.core',
        'minecraft:material_instances':{'*':{texture:'rt_core',render_method:'opaque'}},
        'minecraft:collision_box':false,'minecraft:selection_box':false}}});
    put('rp/models/blocks/core.geo.json',{format_version:'1.12.0','minecraft:geometry':[{
      description:{identifier:'geometry.rt.core',texture_width:64,texture_height:64},
      bones:[{name:'body',pivot:[0,0,0],cubes:[{origin:[-8,5,-3],size:[16,6,6],uv:[0,0]}]}]}]});
    put('rp/textures/terrain_texture.json',{resource_pack_name:'rt',texture_name:'atlas.terrain',texture_data:{rt_core:{textures:'textures/rt/icon2'}}});
  }
}
