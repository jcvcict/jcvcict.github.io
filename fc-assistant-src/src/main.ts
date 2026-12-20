import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { CreacionDePlantillasComponent } from './app/creacion-de-plantillas/creacion-de-plantillas.component';
import { JugadoresService } from './app/services/jugadores.service';

@Component({
  selector:'fc-root',
  imports:[CreacionDePlantillasComponent],
  template:`
    <header class="portfolio-bar">
      <a href="../../../">← Portfolio</a><strong>FC Assistant</strong>
      <label>Importar datos locales <input type="file" multiple accept=".json" (change)="importData($event)"></label>
      <label>Fotos locales <input type="file" multiple webkitdirectory (change)="importPhotos($event)"></label>
      <span role="status">{{status}}</span>
    </header>
    <app-creacion-de-plantillas />`
})
class Root {
  status='Muestra histórica de FC · datos locales en el navegador';
  constructor(private data:JugadoresService){}
  async importData(event:Event){
    const files=Array.from((event.target as HTMLInputElement).files||[]);
    try {const count=await this.data.importFiles(files);this.status=count+' cartas cargadas. Restablece la plantilla para aplicar los datos.';}
    catch(e){this.status='No se pudieron leer los archivos: '+String(e);}
  }
  importPhotos(event:Event){this.data.importPhotos(Array.from((event.target as HTMLInputElement).files||[]));this.status='Fotos locales cargadas.';}
}
fetch(new URL('players.json',document.baseURI)).then(r=>r.json()).then(players=>{
  (window as any).__fcPlayers=players;
  return bootstrapApplication(Root,{providers:[provideAnimations()]});
}).catch(console.error);
