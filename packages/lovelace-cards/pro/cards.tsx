import {RoomPageDialog,RoomPageView} from './room-page';
import './strategy';
import {usePredictedStates} from './optimistic';
import {useCardSettings} from './settings';
import {EntityCard, entityDomains, type EntityOptions} from './entity';
import roomStyles from './room.css?inline';
import {RoomCard} from './room';
import {validateActions} from './actions';
import {stubConfig} from './stub';
import {ActionPrompt} from '../../../src/pro/components/ActionPrompt';
import {useFirstMounted} from '../../../src/pro/hooks/useFirstMounted';
import {tileShape, WidgetTile} from './tile';
import {useBoxSize} from '../../../src/pro/widgets/shared/useBoxSize';
import {HostDarkMode} from '../../../src/pro/components/overview/HostDarkMode';
import {enableShadowDOM} from 'react-stately/private/flags/flags';
import React,{Suspense,lazy,useState,useMemo,useEffect,useId} from 'react';
import {claimHubHost,HubScope,takeHubHost,useHub} from '../../../src/pro/components/customize/hubStore';
import {createRoot,type Root} from 'react-dom/client';
import {UNSAFE_PortalProvider} from 'react-aria';
import {Runtime,openTab,type Hass} from './runtime';
import {setConnection} from './request';
import {forecastSubscriptionsFor} from '@/services/haWeatherForecast';
import {dashboardGraph,withHidden} from './graph';
import {createStateBatcher} from '@/store/autoLayout/stateBatcher';
import {resolveDesign, type WidgetDefinition} from '../../../src/pro/widgets/types';
import {widgetEditor,grid,SIZES,type Size} from '../widget-editor';
import styles from '../cards.css?inline';
import fontUrl from '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?inline';
import mapStyles from 'leaflet/dist/leaflet.css?inline';
import {presenceWidget} from '../../../src/pro/widgets/presence';
import {carWidget} from '../../../src/pro/widgets/car';
import {lightsWidget} from '../../../src/pro/widgets/lights';
import {switchesWidget} from '../../../src/pro/widgets/switches';
import {fansWidget} from '../../../src/pro/widgets/fans';
import {scenesWidget} from '../../../src/pro/widgets/scenes';
import {areasWidget} from '../../../src/pro/widgets/areas';
import {openingsWidget} from '../../../src/pro/widgets/openings';
import {weatherWidget} from '../../../src/pro/widgets/weather';
import {thermostatWidget} from '../../../src/pro/widgets/thermostat';
import {mediaWidget} from '../../../src/pro/widgets/media';
import {vacuumsWidget} from '../../../src/pro/widgets/vacuums';
import {camerasWidget} from '../../../src/pro/widgets/cameras';
import {alarmWidget} from '../../../src/pro/widgets/alarm';
import {locksWidget} from '../../../src/pro/widgets/locks';
import {motionWidget} from '../../../src/pro/widgets/motion';
import {safetyWidget} from '../../../src/pro/widgets/safety';
import {energyWidgets} from '../../../src/pro/widgets/energy/widgets';
import {sensorListWidget} from '../../../src/pro/widgets/sensorList';
import {controlListWidget} from '../../../src/pro/widgets/controlList';
import {CONTROL_DOMAINS} from '../../../src/pro/widgets/controlList/model';
import {calendarWidget} from '../../../src/pro/widgets/calendar';
import {todoWidget} from '../../../src/pro/widgets/todo';
import {attentionWidget} from '../../../src/pro/widgets/attention';


enableShadowDOM();
// Energy bodies load on first use: their charts would add about 20 KB gzipped to every dashboard.
const {energyNowWidget,energyTodayWidget,energyFlowWidget}=energyWidgets({
  now:lazy(()=>import('../../../src/pro/widgets/energy/EnergyNowCard')),
  today:lazy(()=>import('../../../src/pro/widgets/energy/EnergyTodayCard')),
  flow:lazy(()=>import('../../../src/pro/widgets/energy/EnergyFlowCard')),
});

const entries=[
  ['camera-entity','Camera Entity','camera',null],
  ['opening-entity','Opening Entity','binary_sensor',null],
  ['media-player-entity','Media Player Entity','media_player',null],
  ['vacuum-entity','Vacuum Entity','vacuum',null],
  ['climate-entity','Climate Entity','climate',null],
  ['cover-entity','Cover Entity','cover',null],
  ['reading-entity','Sensor Reading Entity','sensor',null],
  ['switch-entity','Switch Entity','switch',null],['scene-entity','Scene Entity','scene',null],
  ['light-entity','Light Entity','light',null],['fan-entity','Fan Entity','fan',null],
  ['people','People','person',presenceWidget],['car','Car','car',carWidget],['lighting','Lighting','light',lightsWidget],
  ['switches','Switches','switch',switchesWidget],['fans','Fans','fan',fansWidget],['scenes','Scenes','scene',scenesWidget],
  ['areas','Areas','area',areasWidget],['room','Room','area',areasWidget],['rooms-page','Rooms page','area',areasWidget],['room-page','Room page','area',areasWidget],['overview-page','Overview page','sensor',presenceWidget],['security-page','Security page','alarm_control_panel',alarmWidget],['media-page','Media page','media_player',mediaWidget],['vacuums-page','Vacuums page','vacuum',vacuumsWidget],['mobility-page','Mobility page','device_tracker',presenceWidget],['health-page','Health page','sensor',presenceWidget],['system-page','System page','sensor',presenceWidget],['network-page','Network page','sensor',presenceWidget],['openings','Doors & windows','binary_sensor',openingsWidget],
  ['weather','Weather','weather',weatherWidget],['thermostat','Thermostat','climate',thermostatWidget],
  ['media','Media','media_player',mediaWidget],['vacuums','Vacuums','vacuum',vacuumsWidget],['cameras','Cameras','camera',camerasWidget],
  ['alarm','Alarm','alarm_control_panel',alarmWidget],['locks','Locks','lock',locksWidget],
  ['motion','Motion','binary_sensor',motionWidget],['safety','Safety','binary_sensor',safetyWidget],
  ['energy-now','Energy now','energy',energyNowWidget],['energy-today','Energy today','energy',energyTodayWidget],['energy-flow','Energy flow','energy',energyFlowWidget],
  ['energy-page','Energy page','energy',energyNowWidget],
  ['sensors','Sensors','sensor',sensorListWidget],['controls','Controls','control',controlListWidget],
  ['calendar','Calendar','calendar',calendarWidget],['todo','To-do','todo',todoWidget],['attention','Attention','attention',attentionWidget],
] as const;
// Widget cards whose entities span several HA domains (the store keeps the pick under the card's own key).
const domainsOf=(domain:string):string[]=>domain==='control' ? [...CONTROL_DOMAINS] : domain==='person' ? ['person','device_tracker'] : [domain];
type Config=EntityOptions & {device?:string;grid_options?:{rows?:number|string;columns?:number|string};ha_theme?:boolean;room_navigation?:'dialog'|'subview';entity?:string;room_options?:Record<string, unknown>;area?:string;webrtc?:Record<string, Record<string, unknown>>;title?:string;size?:string;design?:string;entities?:string[];areas?:string[]};
const sizes={'1x1':'s','2x1':'w','1x2':'t','2x2':'l'} as const;
const presets = {s:'1x1',w:'2x1',t:'1x2',l:'2x2'} as const;
// Whole HAD pages for the strategy's panel views; `-page` cards hold one each.
const pages={overview:lazy(()=>import('../../../src/pro/pages/ProOverview')),rooms:lazy(()=>import('../../../src/pro/pages/ProRooms')),energy:lazy(()=>import('../../../src/pro/pages/ProEnergy')),security:lazy(()=>import('../../../src/pro/pages/ProSecurity')),media:lazy(()=>import('../../../src/pro/pages/ProMedia')),mobility:lazy(()=>import('../../../src/pro/pages/ProMobility')),health:lazy(()=>import('../../../src/pro/pages/ProHealth')),system:lazy(()=>import('../../../src/pro/pages/ProSystem')),network:lazy(()=>import('../../../src/pro/pages/ProNetwork')),vacuums:lazy(()=>import('../../../src/pro/pages/ProVacuums'))};
type Page='room'|keyof typeof pages;
// The Customize hub (docs/pro-ui/CUSTOMIZE.md) loads on first open; one card on the view draws it.
const CustomizeHub=lazy(()=>import('../../../src/pro/components/customize/CustomizeHub').then(m=>({default:m.CustomizeHub})));
function HubHost({id,page}:{id:string;page:string}){
  useEffect(()=>claimHubHost(id),[id]);
  const mine=useHub(s=>s.host===id);
  const open=useHub(s=>s.open);
  const [loaded,setLoaded]=useState(false);
  if(mine && open && !loaded)setLoaded(true);
  const accent=page==='room' ? 'rooms' : page;
  return mine && loaded ? <Suspense fallback={null}><CustomizeHub page={accent} pageLabel={page==='room' ? 'This room' : page[0].toUpperCase()+page.slice(1)}/></Suspense> : null;
}
const pageOf=(id:string)=>id.endsWith('-page') ? id.slice(0,-5) as Page : undefined;
// HAD's desktop pages are 6 columns of about 200 px (148 px rows). HA's panel is often wider, which spreads
// the same type over bigger cards; zoom the page so it keeps HAD's proportions. Capped so huge screens stay sane.
const HAD_PAGE_WIDTH=1260;
export const pageZoom=(width:number)=>Math.min(1.4,Math.max(1,width/HAD_PAGE_WIDTH));
function PageView({page}:{page:keyof typeof pages}){
  const Page=pages[page];
  const box=useBoxSize<HTMLDivElement>({width:0,height:0});
  const zoom=pageZoom(box.width);
  return <div ref={box.ref} className="min-h-0 overflow-y-auto p-3 sm:p-5"><div style={zoom>1 ? {zoom} : undefined}><Suspense fallback={null}><Page/></Suspense></div></div>;
}
const EnergyDataBridge=lazy(()=>import('../../../src/pro/widgets/energy/EnergyDataBridge').then(m=>({default:m.EnergyDataBridge})));
// One energy fetch for the whole dashboard: the first energy card on screen runs it, for all of them (they share energyStore).
// When that card goes, the next one takes over.
function EnergyData(){
  return useFirstMounted('energy-data') ? <Suspense fallback={null}><EnergyDataBridge/></Suspense> : null;
}
function Widget({room,page,widget,config,open,close,item,show}:{room:boolean;page?:Page;widget:WidgetDefinition<unknown>;config:Config;open:()=>void;close:()=>void;item?:string;show:boolean}){
  const model=widget.useModel();
  const Body=resolveDesign(widget,config.design)?.Body;
  const Sheet=widget.Sheet;
  const requestedSize = sizes[config.size as keyof typeof sizes];
  const widgetSize = requestedSize && widget.sizes.includes(requestedSize) ? requestedSize : widget.defaultSize;
  // HA's Layout tab can shrink a card to 3 columns × 1 row: measure the box, and below the widget's own sizes draw a tile.
  const rows = config.grid_options?.rows;
  const box = useBoxSize<HTMLDivElement>({width:999,height:typeof rows==='number' ? rows*64-8 : 999});
  const tile = !page && !room && tileShape(box.width,box.height);
  return <>{widget.id.startsWith('energy_') && !page && <EnergyData/>}{config.title && !tile && <strong className="shrink-0 truncate px-2">{config.title}</strong>}
    <div ref={box.ref} className="min-h-0 flex-1">{page==='room' ? <RoomPageView area={config.area!}/> : page ? <PageView page={page}/> : room ? <RoomCard options={config.room_options} area={config.area} size={config.size}/> : tile ? <WidgetTile widget={widget} model={model} width={box.width} height={box.height} onOpen={open}/> : Body && <Suspense fallback={null}><Body model={model} size={widgetSize} onOpenDetails={open}/></Suspense>}</div>
    {show && Sheet && <Suspense fallback={null}><Sheet model={model} key={item} itemId={item} onClose={close}/></Suspense>}</>;
}
function useForecast(hass:Hass,wanted:boolean,selection?:string[]){
  const [extra,setExtra]=useState<Record<string,Record<string,unknown>>>({});
  const ids=wanted?Object.keys(hass.states).filter(id=>id.startsWith('weather.') && (!selection?.length||selection.includes(id))):[];
  const key=JSON.stringify(ids.map(id=>[id,hass.states[id].attributes.supported_features]));
  useEffect(()=>{
    let active=true;const stops:(()=>void)[]=[];
    for(const id of ids)for(const {type,slot} of forecastSubscriptionsFor(hass.states[id].attributes.supported_features)){
      void hass.connection?.subscribeMessage<{forecast:unknown[]}>(event=>{
        if(active && Array.isArray(event?.forecast))setExtra(prev=>({...prev,[id]:{...prev[id],[slot==='daily'?'forecast':'hourly_forecast']:event.forecast}}));
      },{type:'weather/subscribe_forecast',entity_id:id,forecast_type:type}).then(stop=>active?stops.push(stop):stop()).catch(()=>{});
    }
    return ()=>{active=false;stops.forEach(stop=>stop());};
  },[hass.connection,key]);
  return extra;
}
function Host({room,page,widget,domain,hass,config,portal}:{room:boolean;page?:Page;widget:WidgetDefinition<unknown>|null;domain:string;hass:Hass;config:Config;portal:HTMLElement}){
  const [sheet,setSheet]=useState<{name?:string;id?:string;room?:boolean;back?:{id?:string}}|null>(null);
  const predictedStates = usePredictedStates(hass);
  const closeRoom = () => setSheet(sheet?.back ?? null);
  const [station,setStation]=useState<string|null>(null);
  const [prefs,updateConfig]=useCardSettings(hass);
  const [error,report]=useState('');
  // Page cards (Overview) hold a weather widget too, so they need the forecast as much as the Weather card does.
  const wantsForecast=domain==='weather' || !!page;
  const forecasts=useForecast(hass,wantsForecast,domain==='weather' ? config.entities : undefined);
  const store=useMemo(()=>{
    const graph=dashboardGraph({...hass,states:predictedStates,entities:withHidden(hass.entities,prefs.entities?.hiddenEntityIds)});
    const domainGroups={...graph.domainGroups};
    let resolvedAreas=graph.resolvedAreas;
    if(domain==='area' && config.areas?.length && !sheet?.room){
      resolvedAreas=resolvedAreas.filter(area=>config.areas!.includes(area.area_id));
    }
    if(domain!=='area' && config.entities?.length){
      domainGroups[domain]=config.entities.flatMap(id=>graph.resolvedEntities[id]?[graph.resolvedEntities[id]]:[]);
      if(domain==='person') domainGroups.device_tracker=[];
    }
    if(wantsForecast){
      domainGroups.weather=(domainGroups.weather ?? []).map(e=>forecasts[e.entity_id]
        ? {...e,attributes:{...e.attributes,...forecasts[e.entity_id]}} : e);
    }
    return {...graph,domainGroups,resolvedAreas,rawStates:predictedStates,rawEntityRegistry:graph.entityRegistry,rawDevices:graph.devices,connectionStatus:'connected' as const,isLoading:false,isLiveMode:true,serverUrl:location.origin,selectedWeatherEntityId:station,setSelectedWeatherEntityId:setStation};
  },[predictedStates,sheet?.room,hass.devices,hass.floors,hass.areas,hass.entities,prefs.entities?.hiddenEntityIds,config,station,forecasts,domain,wantsForecast]);
  const runtimeConfig = domain==='camera' && config.entities?.length ? {...prefs, preferences:{...prefs.preferences, selectedCameras:undefined}}
    : domain==='car' && config.device ? {...prefs, mobility:{...prefs.mobility, car:{...prefs.mobility?.car, deviceId:config.device}}} : prefs;
  const hubId=useId();
  const hubCard=!!page || !!(sheet?.room && sheet.id);
  const takeHub=hubCard ? ()=>takeHubHost(hubId) : undefined;
  return <Runtime.Provider value={{hass,store,cameraStreams:config.webrtc,config:runtimeConfig,report,sheet:page && sheet && !sheet.room ? sheet : undefined,closeSheet:()=>setSheet(null),open:(name,id)=>name==='room' && id && config.room_navigation==='subview' ? openTab('room-'+id) : setSheet(previous=>({name,id,room:name==='room',back:name==='room' ? (previous?.room ? previous.back : previous ?? undefined) : undefined})),updateConfig}}><HubScope.Provider value={hubCard ? hubId : null}><UNSAFE_PortalProvider getContainer={()=>portal}><div style={{display:'contents'}} onPointerDownCapture={takeHub} onKeyDownCapture={takeHub}>
    {widget ? <Widget room={room} page={page} widget={widget} config={config} open={()=>setSheet({})} close={()=>setSheet(null)} item={sheet?.id} show={!!sheet && !sheet.room && !page}/> : <EntityCard key={config.entity} confirm_action={config.confirm_action} display_role={config.display_role} tap_action={config.tap_action} hold_action={config.hold_action} double_tap_action={config.double_tap_action} domain={domain} entity={config.entity} title={config.title} size={config.size}/>}
    {sheet?.room && sheet.id && <RoomPageDialog area={sheet.id} onClose={closeRoom}/>}
    {hubCard && <HubHost id={hubId} page={sheet?.room ? 'room' : page!}/>}
    <ActionPrompt/>
    {error && <button role="alert" onClick={()=>report('')}>{error}</button>}
  </div></UNSAFE_PortalProvider></HubScope.Provider></Runtime.Provider>;
}
const font=new FontFace('Plus Jakarta Sans Variable','url('+fontUrl+')',{weight:'200 800'});
document.fonts.add(font);
void font.load().catch(()=>{});
// The Overview page nests its own .pro root; its page background would cover HA's, so cards stay transparent.
const sheet=new CSSStyleSheet();
sheet.replaceSync(styles.replaceAll(':root',':host')+'\n'+mapStyles+'\n'+roomStyles+'\n:host{display:block;height:100%;min-width:0}.ahc-mount{height:100%;min-height:0;background:transparent}.ahc-mount .pro{background:transparent}');
// @property only registers from document styles, not shadow roots; without it Tailwind's translate,
// shadow and ring utilities resolve to nothing inside the cards.
const properties=new CSSStyleSheet();
properties.replaceSync((styles.match(/@property\s[^{]+\{[^}]*\}/g) ?? []).join('\n'));
document.adoptedStyleSheets=[...document.adoptedStyleSheets,properties];
const picker=(window as Window & {customCards?:{type:string;name:string;description:string;preview:boolean}[]}).customCards??=[];
for(const [id,label,domain,definition] of entries){
  const type='at-home-'+id+'-card';
  const page=pageOf(id);
  const defaultSize:Size = id.startsWith('room') || !definition ? '1x1' : presets[definition.defaultSize];
  const allowedSizes = id==='room' ? undefined : page ? [] : definition?.sizes.map(size => presets[size]);
  if(customElements.get(type))continue;
  class ProCard extends HTMLElement{
    private root?:Root;
    private readonly mount=document.createElement('div');
    private readonly layer=document.createElement('div');
    private readonly portal=document.createElement('div');
    private config?:Config;
    private api?:Hass;
    // HA hands every card a new hass on every state change in the house: render at most every 250 ms (first one at once), like HAD's store.
    private readonly hassUpdates=createStateBatcher<Hass>(()=>this.render(),250);
    constructor(){super();const shadow=this.attachShadow({mode:'open'});shadow.adoptedStyleSheets=[sheet];shadow.append(this.mount);
      const overlays=this.layer.attachShadow({mode:'open'});overlays.adoptedStyleSheets=[sheet];overlays.append(this.portal);
      this.layer.style.cssText='position:fixed;inset:0;height:0;z-index:10000;pointer-events:none';
      this.portal.style.pointerEvents='auto';
      // A drawer lives outside the dashboard grid. Forward Lit context requests from
      // native HA players to the card, where the dashboard's providers can answer.
      this.layer.addEventListener('context-request',event=>{
        const request=event as Event & {context:unknown;callback:unknown;subscribe?:boolean};
        event.stopPropagation();
        const forwarded=Object.assign(new Event('context-request',{bubbles:true,composed:true}),{
          context:request.context,callback:request.callback,subscribe:request.subscribe,contextTarget:event.composedPath()[0],
        });
        this.dispatchEvent(forwarded);
      });
    }
    // The sizes this card can take, for the At Home dashboard editor's Card sizes.
    static sizes=allowedSizes ?? SIZES;
    // What HA's card picker starts with: a real entity or room, so the preview isn't empty.
    static getStubConfig(hass:Hass){return stubConfig(hass,id,!definition ? entityDomains(domain) : []);}
    static getConfigElement(){return widgetEditor(label,!definition ? entityDomains(domain) : domainsOf(domain),id,[...definition?.designs??[]],defaultSize,allowedSizes);}
    getGridOptions(){if(page)return {columns:'full' as const};return grid(this.config?.size ?? defaultSize);}
    getCardSize(){if(this.config?.size==='2x0.5')return 2;return (this.config?.size ?? defaultSize).endsWith('2')?7:3;}
    setConfig(config:Config){
      if(id==='room-page' && typeof config.area!=='string')throw Error('Select a room');
      if(config.room_navigation!=null && !['dialog','subview'].includes(config.room_navigation))throw Error('room_navigation must be dialog or subview');
      if (!definition && config.entity != null && (typeof config.entity !== 'string' || !entityDomains(domain).includes(config.entity.split('.')[0]))) throw Error('Select a '+domain+' entity');
      if(config.title != null && typeof config.title!=='string')throw Error('Title must be text');
      if(config.device != null && typeof config.device!=='string')throw Error('device must be a device id');
      if(!definition)validateActions(config);
      if(config.ha_theme != null && typeof config.ha_theme!=='boolean')throw Error('ha_theme must be true or false');
      for(const field of ['entities','areas'] as const){
        if(config[field]!=null && (!Array.isArray(config[field])||config[field].some(id=>typeof id!=='string')))throw Error('Invalid '+field);
      }
      if(config.entities?.some(id=>!domainsOf(domain).includes(id.split('.')[0])))throw Error('Choose entities supported by this widget');
      if(config.size && !((id==='room' || !definition) && config.size==='2x0.5') && !Object.hasOwn(sizes,config.size))throw Error('Unknown tile size');
      const legacyTallCamera = id==='cameras' && config.size==='1x2';
      this.config=legacyTallCamera ? {...config,size:defaultSize} : config;
      this.render();
    }
    set hass(value:Hass){this.api=value;setConnection(value);this.hassUpdates.push('hass',value);}
    connectedCallback(){this.root=createRoot(this.mount);document.body.append(this.layer);this.render();}
    disconnectedCallback(){this.hassUpdates.clear();this.root?.unmount();this.root=undefined;this.layer.remove();}
    private render(){if(!this.api||!this.config||!this.root)return;
      const dark=this.api.themes?.darkMode??matchMedia('(prefers-color-scheme: dark)').matches;
      this.mount.className=(dark?'dark ':'')+'pro ahc-mount flex flex-col';
      this.portal.className=(dark?'dark ':'')+'pro';
      this.mount.dataset.page=id.startsWith('room') || !definition ? 'rooms' : page ?? 'overview';
      this.portal.dataset.page=id.startsWith('room') || !definition ? 'rooms' : page ?? 'overview';
      this.mount.dataset.theme=this.portal.dataset.theme=dark?'dark':'light';
      this.mount.toggleAttribute('data-ha-theme',!!this.config.ha_theme);this.portal.toggleAttribute('data-ha-theme',!!this.config.ha_theme);
      this.root.render(<HostDarkMode.Provider value={dark}><Host room={id==='room'} page={page} widget={definition as WidgetDefinition<unknown>} domain={domain} hass={this.api} config={this.config} portal={this.portal}/></HostDarkMode.Provider>);
    }
  }
  customElements.define(type,ProCard);
  if(!picker.some(c=>c.type===type))picker.push({type,name:'At Home '+label,description:!definition?'Control one '+domain+' using its HAD entity tile':id==='room'?'A single HAD room tile with readings and quick actions':id==='room-page'?'A whole HAD room page, for a room subview':page?'The whole HAD '+label.toLowerCase()+', for a panel view':definition.designs?.[0].description??label,preview:true});
}
