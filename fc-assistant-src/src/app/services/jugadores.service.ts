import { Injectable } from '@angular/core';
import { BehaviorSubject, of } from 'rxjs';
import { Jugadores } from '../../common/classes/jugadores';
import { Requisito } from '../../common/classes/requisitos';
import { rank, buildTeam } from './local-solver';
import badgeIndex from './badge-index.json';

@Injectable({providedIn:'root'})
export class JugadoresService {
  private players:any[]=(window as any).__fcPlayers||[];
  private photos=new Map<string,string>();
  private form=new BehaviorSubject('Sin formación seleccionada');
  private team=new BehaviorSubject('Sin jugadores seleccionados');
  private compare=new BehaviorSubject('Sin comparación');
  informacionFormacion$=this.form.asObservable();
  informacionJugadores$=this.team.asObservable();
  comparacionJugadores$=this.compare.asObservable();
  set informacionFormacion(v:string){this.form.next(v)} get informacionFormacion(){return this.form.value}
  set informacionJugadores(v:string){this.team.next(v)} get informacionJugadores(){return this.team.value}
  set comparacionJugadores(v:string){this.compare.next(v)} get comparacionJugadores(){return this.compare.value}
  foto(id:string){return this.photos.get(id)||new URL('cards/'+encodeURIComponent(id)+'.png',document.baseURI).href}
  badge(category:string,name:string){
    const list=(badgeIndex as Record<string,string[]>)[category];
    return list?.includes(name)?new URL(category+'/'+encodeURIComponent(name)+'.png',document.baseURI).href:
      new URL('unknown-badge.svg',document.baseURI).href;
  }
  obtener(page:number,limit:number,search='',filters:any={}){
    const text=search.toLowerCase();
    const rows=this.players.filter(p=>(!text||p.name.toLowerCase().includes(text))&&
      (!filters?.positions?.length||filters.positions.some((pos:string)=>p.positions?.includes(pos))));
    return of(rows.slice((page-1)*limit,page*limit));
  }
  obtener_por_id_jugador(id:string){return of(this.players.find(p=>p._id===id)||null)}
  obtener_ultimos_precios(id:string,n:number){const p=this.players.find(p=>p._id===id);return of((p?.prices||[p?.price||0]).slice(0,n).map((value:number)=>({value})))}
  obtener_jugadores_para_una_posicion(pos:string,priorities:any[],requirements:Requisito[],excluded:string[],budget:string){
    return of(rank(this.players,pos,priorities,requirements,excluded,Number(budget)).slice(0,16).map(p=>p._id));
  }
  crear_plantilla(positions:string[],occupied:string[],priorities:any[][],ignore:number[],requirements:Requisito[][],budget:number){
    return of(buildTeam(this.players,positions,occupied,priorities,ignore,requirements,budget));
  }
  async importFiles(files:File[]){
    const arrays=await Promise.all(files.map(async f=>JSON.parse(await f.text())));
    const cards=arrays.find(a=>Array.isArray(a)&&a.some(p=>p?.name&&p?.positions));
    if(!cards)throw Error('Selecciona el JSON de jugadores de FC Assistant');
    const sales=arrays.find(a=>Array.isArray(a)&&a.some(p=>p?.metadata?.player_id))||[];
    const prices=new Map<string,any[]>();
    for(const s of sales){const id=s?.metadata?.player_id;if(!id)continue;
      if(!prices.has(id))prices.set(id,[]);prices.get(id)!.push(s);}
    this.players=cards.filter((p:any)=>p?._id&&Array.isArray(p.positions)).map((p:any)=>{
      const history=(prices.get(p._id)||[]).sort((a,b)=>String(b.timestamp?.$date||b.timestamp).localeCompare(String(a.timestamp?.$date||a.timestamp))).map(s=>Number(s.value)).filter(v=>v>0);
      return {...p,rols:p.rols||[],'play-styles':p['play-styles']||[],prices:history,price:history[0]||p.price||0};
    });
    return this.players.length;
  }
  importPhotos(files:File[]){for(const f of files){if(f.name.endsWith('.png'))this.photos.set(f.name.slice(0,-4),URL.createObjectURL(f));}}
}
