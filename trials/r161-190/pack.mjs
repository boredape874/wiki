import {assets,highRange,png} from './art.mjs';
import {grade} from './matrix.mjs';

function hud(rp,pack){
  const visible=expr=>[{binding_name:'#hud_title_text_string'},
    {binding_type:'view',source_property_name:'('+expr+')',target_property_name:'#visible'}];
  const match="(('%.3s' * #hud_title_text_string) = 'VV:')";
  const insert=(array_name,value)=>({modifications:[{array_name,operation:'insert_back',value}]});
  rp('ui/_ui_defs.json',{ui_defs:['ui/vv.json']});
  rp('ui/hud_screen.json',{namespace:'hud',hud_title_text:insert('bindings',visible('not '+match)),
    root_panel:insert('controls',[{'lab@vv.host':{}}])});
  const corner={anchor_from:'top_left',anchor_to:'top_left'};
  const img=(name,y)=>({type:'image',texture:'textures/vv/'+name,size:[128,80],...corner,offset:[4,y]});
  rp('ui/vv.json',{namespace:'vv',host:{type:'panel',size:['100%','100%'],layer:20,bindings:visible(match),controls:[
    {veil:{type:'image',texture:'textures/vv/blue',size:['100%','100%'],bindings:visible("#hud_title_text_string = 'VV:189B'")}},
    {chart:img('chart',18)},
    {sample:{...img('source',100),bindings:visible("(#hud_title_text_string = 'VV:181B') or (#hud_title_text_string = 'VV:184C')")}},
    {profile:{type:'label',...corner,offset:[4,4],text:pack}},
    {trial:{type:'label',...corner,offset:[70,4],text:'#text',bindings:[{binding_name:'#hud_title_text_string',binding_name_override:'#text'}]}}
  ]}});
  rp('textures/vv/blue.png',png(4,4,()=>[0,80,255,80]));
  rp('textures/vv/source.png',png(256,160,(x,y)=>[x,y,128]));
}

function entity(bp,rp,name,texture,w,h,width,height){
  const identifier='vv:'+name,geo='geometry.vv.'+name;
  bp('entities/'+name+'.json',{format_version:'1.21.90','minecraft:entity':{
    description:{identifier,is_spawnable:false,is_summonable:true,is_experimental:false},
    components:{'minecraft:physics':{has_gravity:false,has_collision:false},
      'minecraft:collision_box':{width:.01,height:.01},'minecraft:pushable':{is_pushable:false,is_pushable_by_piston:false},
      'minecraft:timer':{time:130,looping:false,time_down_event:{event:'vv:expire',target:'self'}}},
    component_groups:{'vv:gone':{'minecraft:instant_despawn':{}}},
    events:{'vv:expire':{add:{component_groups:['vv:gone']}}}
  }});
  rp('entity/'+name+'.entity.json',{format_version:'1.10.0','minecraft:client_entity':{description:{
    identifier,materials:{default:width===8?'entity_alphablend':'entity_alphatest'},
    textures:{default:'textures/vv/'+texture},geometry:{default:geo},render_controllers:['controller.render.default']
  }}});
  rp('models/entity/'+name+'.geo.json',{format_version:'1.12.0','minecraft:geometry':[{
    description:{identifier:geo,texture_width:w,texture_height:h,visible_bounds_width:width+2,visible_bounds_height:height+2,visible_bounds_offset:[0,0,0]},
    bones:[{name:'board',pivot:[0,0,0],cubes:[{origin:[-width*8,-height*8,0],size:[width*16,height*16,.1],
      uv:{north:{uv:[0,0],uv_size:[w,h]},south:{uv:[0,0],uv_size:[w,h]}}}]}]
  }]});
}
export function content(bp,rp,pack){
  hud(rp,pack);
  assets(rp);
  entity(bp,rp,'chart','chart',256,160,6.4,4);
  entity(bp,rp,'target','chart',256,160,2.4,1.5);
  entity(bp,rp,'stripe','stripe',16,16,.6,3);
  entity(bp,rp,'lamp','lamp',32,32,4,4);
  if(pack==='hdr'){highRange(rp);entity(bp,rp,'high','high',32,32,4,4)}
  for(const key of ['glass','double','quad','flat','slope','smooth','rough','grain','cells']){
    const w=key==='grain'?128:key==='cells'?256:16;
    entity(bp,rp,key,key,w,key==='cells'?128:w,8,5);
  }
  bp('items/launcher.json',{format_version:'1.21.90','minecraft:item':{
    description:{identifier:'vv:launcher',menu_category:{category:'items'}},
    components:{'minecraft:icon':'vv_lab','minecraft:display_name':{value:'VV Lab '+pack},'minecraft:max_stack_size':1}
  }});
  rp('textures/item_texture.json',{resource_pack_name:'vv_lab',texture_name:'atlas.items',texture_data:{vv_lab:{textures:'textures/vv/stripe'}}});
  rp('fogs/short.json',{format_version:'1.16.100','minecraft:fog_settings':{description:{identifier:'vv:short'},
    distance:{air:{fog_start:4,fog_end:18,fog_color:'#AAAAAA',render_distance_type:'fixed'}}}});
  const id='minecraft:default_color_grading';
  rp('color_grading/color_grading.json',grade(id,pack));
  if(pack==='border')rp('color_grading/desert.json',grade('vv:gray','gray'));
  for(const biome of ['plains','desert'])rp('biomes/'+biome+'.client_biome.json',{format_version:'1.21.130',
    'minecraft:client_biome':{description:{identifier:'minecraft:'+biome},components:{
      'minecraft:color_grading_identifier':{color_grading_identifier:pack==='border'&&biome==='desert'?'vv:gray':id}
    }}});
}
