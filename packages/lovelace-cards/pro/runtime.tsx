import { applyPrediction, pendingRollback } from './optimistic';
import { withLockCode } from '../../../src/pro/lib/actionGuard';
import { createContext, useCallback, useContext } from 'react';
import { DEFAULT_USER_CONFIG, type UserDashboardConfig } from '@/types/userConfig';
import { isSurveillanceCamera } from '@/lib/entityClassifiers';
import type { resolveHAGraph } from '@/services/graphResolution';
import type { HAArea, HADevice, HAEntityRegistryEntry, HAFloor, HAState, ResolvedEntity } from '@/types';

export interface Hass {
  config?: {unit_system?: {temperature?:string}};
  user?: {id:string};
  states: Record<string,HAState>;
  areas?: Record<string,HAArea>;
  floors?: Record<string,HAFloor>;
  devices?: Record<string,HADevice>;
  entities?: Record<string,HAEntityRegistryEntry & { hidden?: boolean }>;
  themes?: {darkMode?:boolean};
  callWS<T>(message: Record<string,unknown>):Promise<T>;
  fetchWithAuth?(path:string, init?:RequestInit):Promise<Response>;
  connection?: {subscribeMessage<T>(callback:(data:T)=>void,message:Record<string,unknown>):Promise<()=>void>};
  callService(domain:string,service:string,data:Record<string,unknown>,target?:Record<string,unknown>):Promise<unknown>;
}
type ModelStore = ReturnType<typeof resolveHAGraph> & {
  states:Hass['states']; areas:HAArea[]; floors:HAFloor[]; devices:HADevice[]; entityRegistry:HAEntityRegistryEntry[];
  rawStates:Hass['states']; rawEntityRegistry:HAEntityRegistryEntry[]; rawDevices:HADevice[]; connectionStatus:'connected'; isLoading:boolean; isLiveMode:boolean;
  serverUrl:string; selectedWeatherEntityId:string|null; setSelectedWeatherEntityId:(id:string)=>void;
};
export const Runtime = createContext<{
  cameraStreams?:Record<string, Record<string, unknown>>; hass:Hass; store:ModelStore; open:(sheet:string,id?:string)=>void;
  config:UserDashboardConfig; updateConfig:(patch:Partial<UserDashboardConfig>|((prev:UserDashboardConfig)=>Partial<UserDashboardConfig>))=>void;
  report:(message:string)=>void;
  /** On a page card: the sheet a widget asked for, which the page's own sheet host shows. */
  sheet?:{name?:string;id?:string}; closeSheet?:()=>void;
} | null>(null);
export function useRuntime() {
  const value=useContext(Runtime);
  if (!value) throw Error('Missing AHC widget context');
  return value;
}
// getState() is for code outside render (async energy loads); every card sees the same HA states, so the last one rendered is current.
let latest:ModelStore|undefined;
export function useAutoLayoutStore<T>(select:(state:ModelStore)=>T) {latest=useRuntime().store;return select(latest);}
useAutoLayoutStore.getState=()=>{if(!latest)throw Error('No AHC card has rendered yet');return latest;};
const ignore = () => {};
// Photos go to HA's image_upload (part of default_config), so they load on every device and stay out of user data.
export async function uploadPhoto(hass: Hass, fileOrDataUrl: File | string) {
  const file = typeof fileOrDataUrl === 'string' ? await (await fetch(fileOrDataUrl)).blob() : fileOrDataUrl;
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 5_000_000) throw Error('Unsupported photo');
  if (!hass.fetchWithAuth) throw Error('Photo upload needs Home Assistant');
  const body = new FormData();
  body.append('file', file, file instanceof File ? file.name : 'photo');
  const response = await hass.fetchWithAuth('/api/image/upload', {method:'POST', body});
  if (!response.ok) throw Error('Home Assistant refused the photo ('+response.status+')');
  const {id} = await response.json() as {id?: string};
  if (!id) throw Error('Home Assistant returned no image id');
  // 512 is the size HA's own area and person pictures use.
  return '/api/image/serve/'+encodeURIComponent(id)+'/512x512';
}
export function useUserConfig() {
  const runtime = useRuntime();
  return {...runtime, setDragActive:ignore, flushPendingSave:async()=>{}, uploadVehicleAsset:(file: File | string) => uploadPhoto(runtime.hass, file), currentUser:runtime.hass.user};
}
export function useLayoutScope() {
  const {config,updateConfig}=useRuntime();
  const saveScopedPrefs = useCallback(async (patch:Record<string, unknown>) => {
    updateConfig({preferences:patch});
  }, [updateConfig]);
  return {
    effectivePrefs:config.preferences ?? {},
    effectiveFavorites:config.rooms?.favoriteAreas ?? [],
    scope:{activeTarget:'shared',canEditShared:true,userId:null,shareEnabled:false,isAdmin:false},
    saveScopedPrefs, setAdminTarget:ignore, toggleShareEnabled:ignore, forkToPersonal:ignore, revertToShared:ignore,
  };
}
export function useOpenSheet() {return useRuntime().open;}
export function useSheetParam() {
  const {sheet,closeSheet,open}=useRuntime();
  return {sheet:sheet?.name ?? null,itemId:sheet?.id ?? null,close:closeSheet ?? ignore,open};
}
export function useServiceCall() {
  const {hass,report}=useRuntime();
  return {
    call:async(domain:string,service:string,data:Record<string,unknown>,entityId:string|string[])=>{
      const rollback = pendingRollback(hass, entityId);
      const guarded = await withLockCode(domain,service,data ?? {},[entityId].flat(),(id:string)=>hass.states[id]);
      if (!guarded) { rollback(); return; }
      try { await hass.callService(domain,service,guarded,{entity_id:entityId}); }
      catch { rollback(); report('Home Assistant could not complete '+domain+'.'+service); }
    },
    setOptimistic:(id:string,state:string|null,attributes?:Record<string, unknown>)=>applyPrediction(hass,id,state,attributes),
  };
}
export function useHaPicture(raw?:string|null) { return raw || ''; }
export function useHAImage(raw?:string|null) { return {imageUrl:raw || ''}; }
export function getConfiguredRtspCameras(_:unknown,cameras:ResolvedEntity[]) {return cameras.filter(c=>!c.hidden && !c.disabled_by && isSurveillanceCamera(c));}
export function getSelectableCameras(_:unknown,cameras:ResolvedEntity[]) {return cameras.filter(c=>!c.hidden && !c.disabled_by);}
export { DEFAULT_USER_CONFIG };

// shortcut: outside hooks (the Overview's pinned rooms) a room opens as the At Home dashboard's room subview; a dashboard without them shows HA's "unknown view".
export function openArea(id:string) { openTab('room-'+id); }
export function useOpenArea() { const {open}=useRuntime(); return (id:string)=>open('room',id); }

/** A view of the current dashboard, the way HA's own navigate() does it: push the path and tell the frontend router. */
// Set once this dashboard has navigated itself, so a room's "All rooms" can go back instead of leaving HA.
export let navigatedInDashboard = false;
export function openTab(view:string){
  navigatedInDashboard = true;
  history.pushState(null,'','/'+location.pathname.split('/')[1]+'/'+view);
  window.dispatchEvent(new CustomEvent('location-changed',{detail:{replace:false}}));
}
// HA signs entity pictures (media_player_proxy?token=…), so the URL loads as it is.
export async function loadHAImageBlob(raw?:string|null) { return resolveHAImageUrl(raw); }
export function getHAHttpBaseUrl() { return location.origin; }
export function resolveHAImageUrl(raw?:string|null, serverUrl?:string|null) {
  if (!raw) return '';
  try { return new URL(raw, serverUrl || location.origin).href; } catch { return ''; }
}
