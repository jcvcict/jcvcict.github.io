import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EscaneoJugadores } from '../../common/classes/escaneo-jugadores';
import { Jugadores } from '../../common/classes/jugadores';
import { JugadoresService } from '../services/jugadores.service';
import { Filtros } from '../../common/classes/filtros';
import { forkJoin, Observable, of } from 'rxjs';
import { switchMap, map, mergeMap, catchError } from 'rxjs/operators';

import { calcularMediana } from '../../common/utils/math';
import { calcular_precio, calcular_quimica } from '../../common/utils/fc_25';
import { ModalSeleccionJugadoresComponent } from "./modal-seleccion-jugadores/modal-seleccion-jugadores.component";
import { ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { GraficoDeSectoresComponent } from "../widgets/grafico-de-sectores/grafico-de-sectores.component";
import { atributos_por_posicion_separados_en_categorias, traducciones, vectores_atributos_por_posicion } from '../../common/constantes/creaccion_de_plantillas/atributos_por_posicion';
import { normalizarVector } from '../../common/utils/math';
import { GraficoSpiderComponent } from "../widgets/grafico-spider/grafico-spider.component";
import { Requisito } from '../../common/classes/requisitos';
import { M } from '@angular/cdk/keycodes';
import { GraficoSpiderComparativoComponent } from '../widgets/grafico-spider-comparativo/grafico-spider-comparativo.component';
import { AppVariables } from '../../../app-ctes';


@Component({
  selector: 'app-creacion-de-plantillas',
  imports: [CommonModule, FormsModule, ModalSeleccionJugadoresComponent, GraficoDeSectoresComponent, GraficoSpiderComponent],
  templateUrl: './creacion-de-plantillas.component.html',
  styleUrl: './creacion-de-plantillas.component.css',
  providers: []
})
export class CreacionDePlantillasComponent implements AfterViewInit,OnInit {


  @ViewChild(ModalSeleccionJugadoresComponent) modal_componente!: ModalSeleccionJugadoresComponent;

  storage_server:string = AppVariables.STORAGE_SERVER_URL;
  foto(id:string){return this.jugadores_service.foto(id);}
  badge(category:string,name:string){return this.jugadores_service.badge(category,name);}
  jugadores_almacenados: Jugadores[] = [];
  jugadores_seleccionados: any = [];
  seleccion_jugadores: boolean[] = []
  jugadores: Jugadores[] = [];
  nombre_jugador_buscado: string = ""
  pagina_actual: number = 1
  numero_de_jugadores_a_solicitar = 11;
  posicion_de_jugador_seleccionada = -1;
  filtros_activos: Filtros = {}
  precio_maximo_plantilla: number = 1000000;
  vectores_de_prioridades: number[][] = [];
  esperando_a_equipo: boolean = false;
  precio_actual: number = 0.0;
  puntos_de_quimica_por_jugador = [];
  puntos_de_quimica_totales = 0;
  ver_ventana_modal: boolean = false;
  posicion_ventana_modal: number = -1;
  cargando_equipo: boolean = false;
  prioridades: { categoria: string, tipo: string, valor: number, tipo_nominal: string, tipo_criterio:string }[][] = [];
  ignorar_precio:number[] = []
  requisitos: Requisito[][] = [];

  informacionFormacion: string = '';
  informacionJugadores: string = '';

  // Control del Gráfico de Estadísticas Jugadores

  array_indices: string[] = [];
  atributos_en_grafico: { categoria: string, valor: number }[] = []


  // Control prioridades: 

  copiando_prioridades: number = -1;
  copiando_requisitos: number = -1;



  constructor(private jugadores_service: JugadoresService, private cdr: ChangeDetectorRef) {
    for (let x = 0; x < this.numero_de_jugadores_a_solicitar; x++) {
      this.jugadores_seleccionados.push(null);
      this.seleccion_jugadores.push(false);
      this.prioridades.push([]);
      this.requisitos.push([]);
      this.ignorar_precio.push(-1);
    }

    
  }
 

  ngAfterViewInit(): void {
    this.cdr.detectChanges();
    setTimeout(()=>this.solicitar_construir_equipo(),0);
  }


  openModal(pos: number) {
    this.jugadores = [...this.jugadores];
    
    console.log("OPEN MODAL JUGADORES: ", this.jugadores)
    console.log("JUGADOR: ", this.jugadores[pos-1])

    this.puntos_de_quimica_totales = calcular_quimica(this.jugadores_seleccionados);
    this.precio_actual = calcular_precio(this.jugadores_seleccionados,this.ignorar_precio);

    // if (this.jugadores_seleccionados[pos]) {
    //   this.jugadores_seleccionados[pos] = null;
    //   this.puntos_de_quimica_totales = calcular_quimica(this.jugadores_seleccionados);
    //   this.precio_actual = calcular_precio(this.jugadores_seleccionados);
    // }
    this.ver_ventana_modal = true;
    this.posicion_ventana_modal = pos;
    this.jugadores_seleccionados = [...this.jugadores_seleccionados]
    if (this.modal_componente)
      this.modal_componente.OpenModal();

    this.jugadores_service.informacionJugadores = this.jugadores_seleccionados.toString()

  }

  closeModal() {
    //console.log("prioridades CLOSE: ", prioridades);
    this.ver_ventana_modal = false;

  }

  ngOnInit(): void {
    this.obtener_jugadores();
   
      // Leer la información desde el servicio cuando se inicializa el componente
      this.informacionFormacion = this.jugadores_service.informacionFormacion;
      this.informacionJugadores = this.jugadores_service.informacionJugadores;
  
      // Suscribirse a los cambios en la formación y jugadores para actualizarlos en el componente
      this.jugadores_service.informacionFormacion$.subscribe(formacion => {
        this.informacionFormacion = formacion;
      });
  
      this.jugadores_service.informacionJugadores$.subscribe(jugadores => {
        this.informacionJugadores = jugadores;
      });

      this.jugadores_service.comparacionJugadores$.subscribe(comparacion_jugadores => {
      try {
        // Si es un objeto válido, esto no fallará
        const jsonObject = JSON.parse(comparacion_jugadores);
        console.log("Texto que le llega -> ", comparacion_jugadores)
        console.log("JSON válido ->", jsonObject);
        const claves = Object.keys(jsonObject);
        claves.sort((a,b) => (Number(a.split("-")[1]) - Number(b.split("-")[1])) )
        let asignados = []

        for(let i=0;i<this.formacion_vector_posiciones[this.opcion_seleccionada].length;i++)
          asignados.push(-1)

        console.log("Claves Ordenadas: ", claves)
        for(let i = 0; i < claves.length;i++){
          console.log("Posición: ",claves[i])
          let x = 0; 
          for(; x < this.formacion_vector_posiciones[this.opcion_seleccionada].length;x++){
            console.log("Vetana: ",this.formacion_vector_posiciones[this.opcion_seleccionada][x] )
          
          if(claves[i].includes(this.formacion_vector_posiciones[this.opcion_seleccionada][x]) && asignados[x] != 1){
            
            this.prioridades[x] = []
            const claves2 = Object.keys(jsonObject[claves[i]]["atributos-numericos"]).concat(Object.keys(jsonObject[claves[i]]["roles"]))
            console.log("Claves 2: ",claves2)
            for(let j=0;j<claves2.length;j++){
              if(this.get_traduccion(claves2[j])){
                if(jsonObject[claves[i]]["atributos-numericos"][claves2[j]])
                this.prioridades[x].push({'categoria': claves2[j],'valor':jsonObject[claves[i]]["atributos-numericos"][claves2[j]]["prioridad"],'tipo': "Numero",'tipo_criterio': jsonObject[claves[i]]["atributos-numericos"][claves2[j]]["tipo"]  , 'tipo_nominal':''})
                else if (jsonObject[claves[i]]["roles"][claves2[j]])
                  this.prioridades[x].push({'categoria': claves2[j],'valor':jsonObject[claves[i]]["roles"][claves2[j]]["prioridad"],'tipo': "Rol",'tipo_criterio': jsonObject[claves[i]]["roles"][claves2[j]]["tipo"]  , 'tipo_nominal':''})
                
                
            
              }
            }
            asignados[x] = 1;
            console.log("Asignado posición: ", x)
            break;


            
          }
        }
        }

        this.solicitar_construir_equipo()

      } catch (error) {
        console.error("No es un JSON válido:", error);
      }
    });

    
  }



  obtener_jugadores() {
    this.jugadores_service.obtener(this.pagina_actual, this.numero_de_jugadores_a_solicitar, this.nombre_jugador_buscado, this.filtros_activos as string).subscribe((data) => {
      //console.log(this.filtros_activos)
      this.jugadores_almacenados = data.map((jugador: any) => Jugadores.fromPlainObject(jugador));
      this.jugadores_almacenados.map((jugador,index) => {
        console.log("MAP: ", jugador, this.formacion_vector_posiciones[this.opcion_seleccionada][index])
        this.jugadores_service.obtener_ultimos_precios(jugador._id, 1).subscribe(

          (data) => {
            const valores = data.map((item: any) => item.value);
            const aux = calcularMediana(valores)
            if (aux) {
              jugador.price = aux;

            }
          }
        );
      });

      //console.log("Jugadores obtenidos: ", this.jugadores_almacenados)
    })
  }

  click_deseleccionar_posicion() {
    this.seleccion_jugadores[this.posicion_de_jugador_seleccionada] = false;
    this.posicion_de_jugador_seleccionada = -1;
    if (this.modal_componente)
      this.modal_componente.OpenModal();
  }

  deseleccionar_posicion(pos: number) {

    if (this.jugadores_seleccionados[pos]) {
      this.jugadores_seleccionados[pos] = null;
      this.posicion_de_jugador_seleccionada = -1;
      this.puntos_de_quimica_totales = calcular_quimica(this.jugadores_seleccionados);
      this.precio_actual = calcular_precio(this.jugadores_seleccionados,this.ignorar_precio);
    }
  }

  copiar_prioridades(pos: number) {
    this.copiando_requisitos = -1;
    this.copiando_prioridades = pos;
    this.posicion_de_jugador_seleccionada = -1;
  }
  copiar_requisitos(pos: number) {
    this.copiando_prioridades = -1;
    this.copiando_requisitos = pos;
    this.posicion_de_jugador_seleccionada = -1;
  }

  pegar_prioridades(pos: number) {
    if (this.copiando_prioridades != -1 && this.copiando_prioridades != 0) {
      this.prioridades[pos] = [...this.prioridades[this.copiando_prioridades]]
      this.copiando_prioridades = -1;
    }
  }
  pegar_requisitos(pos: number) {
    if (this.copiando_requisitos != -1 && this.copiando_requisitos != 0 ) {
      this.requisitos[pos] = [...this.requisitos[this.copiando_requisitos]]
      this.copiando_requisitos = -1;
    }
  }

  click_en_posicion(pos: number) {


    // if (this.jugadores_seleccionados[pos]) {
    //   this.jugadores_seleccionados[pos] = null;

    // }

    this.pegar_prioridades(pos);
    this.pegar_requisitos(pos);

    if (pos == this.posicion_de_jugador_seleccionada) {

      this.posicion_de_jugador_seleccionada = -1;
      this.seleccion_jugadores[pos] = false;
    } else {
      if (this.posicion_de_jugador_seleccionada != -1) {
        this.seleccion_jugadores[this.posicion_de_jugador_seleccionada] = false;
      }
      this.seleccion_jugadores[pos] = true;
      this.posicion_de_jugador_seleccionada = pos

    }
    //console.log("POSICION SELECCIONADA: ", this.posicion_de_jugador_seleccionada)
    //console.log("Opcion seleccionada: ", this.opcion_seleccionada)
    if (this.posicion_de_jugador_seleccionada != -1) {
      this.filtros_activos.positions = [this.formacion_vector_posiciones[this.opcion_seleccionada][this.posicion_de_jugador_seleccionada]]
      //console.log(this.filtros_activos)
      ///console.log(this.seleccion_jugadores)
      this.obtener_jugadores()
      this.recargar_informacion_grafico_spider();
    }
    this.puntos_de_quimica_totales = calcular_quimica(this.jugadores_seleccionados);
    this.jugadores_service.informacionJugadores = JSON.stringify(this.jugadores_seleccionados);
    this.precio_actual = calcular_precio(this.jugadores_seleccionados,this.ignorar_precio);
    if (this.modal_componente)
      this.modal_componente.OpenModal();
  }

  click_en_jugador(pos: number) {

    if (this.posicion_de_jugador_seleccionada != -1) {
      //console.log("Precio de ", pos, " -> ", this.jugadores_almacenados[pos].price);
      this.jugadores_seleccionados[this.posicion_de_jugador_seleccionada] = this.jugadores_almacenados[pos];
      this.seleccion_jugadores[this.posicion_de_jugador_seleccionada] = false;
      this.posicion_de_jugador_seleccionada = -1;

    }
    this.puntos_de_quimica_totales = calcular_quimica(this.jugadores_seleccionados);
    this.jugadores_service.informacionJugadores = JSON.stringify(this.jugadores_seleccionados);
    this.precio_actual = calcular_precio(this.jugadores_seleccionados,this.ignorar_precio);
    if (this.modal_componente)
      this.modal_componente.OpenModal();
  }


  tamanio_vectores_prioridades: Record<string, number> = {
    'ST': 42,
    'LM': 42,
    'GK': 13,
    'RW': 41,
    'LB': 42,
    'CM': 43,
    'RM': 42,
    'LW': 41,
    'CDM': 42,
    'CAM': 42,
    'CB': 41
  };

  formacion_activa: Record<string, boolean> = {
    '3-4-3': true,
    '3-5-2': false,
    '3-4-2-1': false,
    '4-4-2': false,
    '3-1-4-2': false,
    '4-5-1': false,
    '4-3-3': false,
    '4-4-1-1': false,
    '5-2-3': false,
    '5-3-2': false,
    '5-4-1': false,
    '4-3-1-2': false,
    '4-2-3-1': false,
  }

  formacion_vector_posiciones: Record<string, Array<string>> = {
    '3-4-3': ['GK', 'CB', 'CB', 'CB', 'LM', 'CM', 'CM', 'RM', 'LW', 'ST', 'RW'],
    '3-5-2': ['GK', 'CB', 'CB', 'CB', 'LM', 'CDM', 'CAM', 'CDM', 'RM', 'ST', 'ST'],
    '3-4-2-1': ['GK', 'CB', 'CB', 'CB', 'LM', 'CM', 'CM', 'RM', 'CAM', 'CAM', 'ST'],
    '3-1-4-2': ['GK', 'CB', 'CB', 'CB', 'LM', 'CM', 'CDM', 'CM', 'RM', 'ST', 'ST'],
    '4-4-2': ['GK', 'LB', 'CB', 'CB', 'RB', 'LM', 'CM', 'CM', 'RM', 'ST', 'ST'],
    '4-5-1': ['GK', 'LB', 'CB', 'CB', 'RB', 'LM', 'CAM', 'CM', 'CAM', 'RM', 'ST'],
    '4-3-3': ['GK', 'LB', 'CB', 'CB', 'RB', 'CM', 'CM', 'CM', 'LW', 'ST', 'RW'],
    '4-4-1-1': ['GK', 'LB', 'CB', 'CB', 'RB', 'LM', 'CM', 'CM', 'RM', 'CAM', 'ST'],
    '4-3-1-2': ['GK', 'LB', 'CB', 'CB', 'RB', 'CM', 'CM', 'CM', 'CAM', 'ST', 'ST'],
    '4-2-3-1': ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CAM', 'CDM', 'CAM', 'ST', 'CAM'],
    '5-2-3': ['GK', 'LB', 'CB', 'CB', 'CB', 'RB', 'CM', 'CM', 'LW', 'ST', 'RW'],
    '5-3-2': ['GK', 'LB', 'CB', 'CB', 'CB', 'RB', 'CM', 'CDM', 'CM', 'ST', 'ST'],
    '5-4-1': ['GK', 'LB', 'CB', 'CB', 'CB', 'RB', 'LM', 'CM', 'CM', 'RM', 'ST'],
  }



  solicitar_construir_equipo() {
  if (!this.esperando_a_equipo) {
    //console.log("Construye equipo");
    this.esperando_a_equipo = true;

    // Validaciones básicas para evitar errores
    if (!this.jugadores_seleccionados || !Array.isArray(this.jugadores_seleccionados)) {
      this.jugadores_seleccionados = [];
    }

    let posiciones_ocupadas: string[] = new Array(this.jugadores_seleccionados.length).fill('-1');
    this.vectores_de_prioridades = [];

    for (let i = 0; i < this.jugadores_seleccionados.length; i++) {
      if (this.jugadores_seleccionados[i] !== null && this.jugadores_seleccionados[i] !== undefined) {
        posiciones_ocupadas[i] = this.jugadores_seleccionados[i]._id || '-1';
      } else {
        const posicion = this.formacion_vector_posiciones?.[this.opcion_seleccionada]?.[i];

        if (posicion !== undefined && this.prioridades && this.prioridades[i]) {
          if (this.prioridades[i].length == 0) {
            const tamanioPrioridad = this.tamanio_vectores_prioridades?.[posicion];
            if (tamanioPrioridad && tamanioPrioridad > 0) {
              this.vectores_de_prioridades.push(Array(tamanioPrioridad).fill(1.0 / tamanioPrioridad));
            }
          } else {
            const tamanioPrioridad = this.tamanio_vectores_prioridades?.[posicion];
            if (tamanioPrioridad && tamanioPrioridad > 0) {
              this.vectores_de_prioridades.push(Array(tamanioPrioridad).fill(0));
              
              const vector_normalizado = normalizarVector(this.prioridades[i]);
              if (vector_normalizado && vectores_atributos_por_posicion && vectores_atributos_por_posicion[posicion]) {
                for (let e = 0; e < this.prioridades[i].length; e++) {
                  const categoria = this.prioridades[i][e]?.categoria;
                  if (categoria) {
                    const indiceCategoria = vectores_atributos_por_posicion[posicion].indexOf(categoria);
                    if (indiceCategoria !== -1 && vector_normalizado[e] && vector_normalizado[e].valor !== undefined) {
                      this.vectores_de_prioridades[this.vectores_de_prioridades.length - 1][indiceCategoria] = vector_normalizado[e].valor;
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    let prioridades_normalizadas:any[] = [];
    if (this.prioridades && Array.isArray(this.prioridades)) {
      prioridades_normalizadas = this.prioridades.map(v => normalizarVector(v));
    }

        this.jugadores_service.crear_plantilla(
      this.formacion_vector_posiciones?.[this.opcion_seleccionada] || [],
      posiciones_ocupadas,
      prioridades_normalizadas,
      this.ignorar_precio,
      this.requisitos || [],
      this.precio_maximo_plantilla || 0
    ).subscribe(
      (data) => {
        this.esperando_a_equipo = false;
        console.log(data);

        if (!data || !Array.isArray(data)) {
          console.error('Datos de plantilla inválidos');
          return;
        }

        // Asegurar que el array tenga el tamaño correcto
        if (this.jugadores_seleccionados.length !== data.length) {
          this.jugadores_seleccionados = new Array(data.length).fill(null);
        }

        let requests: Observable<{ index: number; price: number } & Jugadores>[] = data.map(
          (id_jugador: string, index: number) => {
            if (!id_jugador) {
              // Para posiciones sin jugador, crear un observable que devuelva null
              return new Observable(subscriber => {
                subscriber.next({ index, nombre: '', ...({} as Jugadores) });
                subscriber.complete();
              });
            }

            return this.jugadores_service.obtener_por_id_jugador(id_jugador).pipe(
              mergeMap((jugador) => {
                if (!jugador) {
                  return new Observable(subscriber => {
                    subscriber.next({ index, nombre: '', ...({} as Jugadores) });
                    subscriber.complete();
                  });
                }

                return this.jugadores_service.obtener_ultimos_precios(id_jugador, 1).pipe(
                  map((precios) => {
                    console.log(jugador);
                    // Asegurar que el precio sea siempre un número
                    let precioMediana = 0;
                    if (precios && Array.isArray(precios) && precios.length > 0) {
                      const valores = precios
                        .map((item: any) => item?.value)
                        .filter((value) => value !== null && value !== undefined && !isNaN(value));
                      
                      if (valores.length > 0) {
                        const mediana = calcularMediana(valores);
                        precioMediana = mediana !== null ? mediana : 0;
                      }
                    }
                    return { ...jugador, price: precioMediana, index };
                  })
                );
              })
            );
          }
        );

        forkJoin(requests).subscribe((resultados: ({ index: number; price: number } & Jugadores)[]) => {
          // Ordenar resultados por índice para mantener el orden
          resultados.sort((a, b) => a.index - b.index);
          
          // Actualizar jugadores manteniendo el orden correcto
          resultados.forEach(({ index, ...jugador }) => {
            if (index >= 0 && index < this.jugadores_seleccionados.length) {
              // Solo asignar si el jugador tiene datos válidos
              if (jugador._id && jugador._id !== '') {
                this.jugadores_seleccionados[index] = jugador;
              } else {
                console.log("UN JUGADOR NULLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL")
                this.jugadores_seleccionados[index] = null;
              }
            }
          });

          //console.log("Jugadores seleccionados: ", this.jugadores_seleccionados);

          // Actualizar propiedades calculadas de forma segura
          try {
            this.puntos_de_quimica_totales = calcular_quimica(this.jugadores_seleccionados);
            this.jugadores_service.informacionJugadores = JSON.stringify(this.jugadores_seleccionados);
            this.precio_actual = calcular_precio(this.jugadores_seleccionados, this.ignorar_precio);
          } catch (error) {
            console.warn('Error actualizando propiedades:', error);
            this.puntos_de_quimica_totales = 0;
            this.precio_actual = 0;
          }

          // Forzar detección de cambios
          this.jugadores_seleccionados = [...this.jugadores_seleccionados];
          
          // Forzar recarga de la vista para mostrar todas las imágenes
          setTimeout(() => {
            this.jugadores_seleccionados = [...this.jugadores_seleccionados];
          }, 100);
        });
      },
      (error) => {
        console.log(error);
        this.esperando_a_equipo = false;
      }
    );
  }
}

  obtener_formaciones_disponibles() {
    return Object.keys(this.formacion_activa);
  }

  opcion_seleccionada: string = "3-4-3";

  cambio_de_formacion(event: Event) {
    //console.log("Antes: ", this.opcion_seleccionada)
    const selectElement = event.target as HTMLSelectElement;
    this.formacion_activa[this.opcion_seleccionada] = false;
    this.formacion_activa[selectElement.value] = true;
    this.opcion_seleccionada = selectElement.value;
    //console.log(this.opcion_seleccionada)
    this.jugadores_seleccionados = []
    for (let x = 0; x < this.numero_de_jugadores_a_solicitar; x++) {
      this.jugadores_seleccionados.push(null);
      this.seleccion_jugadores.push(false);
    }
    if (this.posicion_de_jugador_seleccionada != -1)
      this.seleccion_jugadores[this.posicion_de_jugador_seleccionada] = false;
      this.posicion_de_jugador_seleccionada = -1;
      this.jugadores_service.informacionFormacion = "La formación que utilizo es la " + this.opcion_seleccionada + ". Se compone de las siguientes posiciones :" + this.formacion_vector_posiciones[this.opcion_seleccionada].toString();
      this.jugadores_service.informacionJugadores = "No tiene todavía ningún jugador."
  }

  cambio_en_buscador(event: Event) {

    const selectElement = event.target as HTMLSelectElement;

    this.nombre_jugador_buscado = selectElement.value;
    //console.log("vALOR: ", selectElement.value)
    this.obtener_jugadores()
  }

  cambio_en_precio_maximo(event: Event) {

    const selectElement = event.target as HTMLSelectElement;

    this.precio_maximo_plantilla = Number(selectElement.value);

  }

  onPrioridadesChange(prioridades: { categoria: string, tipo: string, valor: number, tipo_nominal: string, tipo_criterio:string}[]): void {
    //console.log("Posicion de ventana modal: ", this.posicion_ventana_modal)
    //console.log("Detecto cambios", prioridades);
    this.prioridades[this.posicion_ventana_modal] = [...prioridades];
    this.prioridades = [...this.prioridades]
    //console.log("Vector de prioridades global: ", this.prioridades)
  }

  onRequisitosChange(requisitos: Requisito[]): void {
    // console.log("Posicion de ventana modal: ", this.posicion_ventana_modal)
    // console.log("Detecto cambios", requisitos);
    this.requisitos[this.posicion_ventana_modal] = [...requisitos];
    this.requisitos = [...this.requisitos]
    // console.log("Requistos: ", this.requisitos)
  }

  obtener_atributos_spider(posicion: string) {
    let categorias_retornar: any = atributos_por_posicion_separados_en_categorias[posicion]["normales"];

    for (let profundidad = 0; profundidad < this.array_indices.length; profundidad++) {
      const indice = this.array_indices[profundidad];

      // Verificar que el índice exista en el objeto actual
      if (categorias_retornar && typeof categorias_retornar === 'object' && indice in categorias_retornar) {
        categorias_retornar = categorias_retornar[indice];
      } else {
        throw new Error(`Índice no válido: ${indice}`);
      }
    }

    // Si hemos llegado a un objeto, devolver sus claves; si es un array o string, devolver su contenido
    if (categorias_retornar && typeof categorias_retornar === 'object' && !Array.isArray(categorias_retornar)) {
      return Object.keys(categorias_retornar);
    } else {
      return categorias_retornar;
    }
  }

  aniade_profundidad_a_los_atributos_spider(elemento: string) {
    this.array_indices.push(elemento);
  }
  elimina_profundidad_a_los_atributos_spider() {
    this.array_indices.pop();
  }


  get_traduccion(elemento: string) {
    return traducciones[elemento];
  }

  get_vector_jugador(jugador: Jugadores, nombres_atributos: string[]) {
    let vector_final: { categoria: string; valor: number }[] = [];
    // console.log("Jugador: ", jugador);
    nombres_atributos.forEach((nombre) => {
      const valor = jugador.attributes?.[nombre] ?? 0; // Si no existe, se usa 0
      vector_final.push({ categoria: nombre, valor: (valor) });
    });

    // console.log("Vector Jugador: ", vector_final);

    return vector_final;
  }

  recargar_informacion_grafico_spider() {
    if (this.jugadores_seleccionados[this.posicion_de_jugador_seleccionada])
      this.atributos_en_grafico = this.get_vector_jugador(this.jugadores_seleccionados[this.posicion_de_jugador_seleccionada], this.obtener_atributos_spider(this.formacion_vector_posiciones[this.opcion_seleccionada][this.posicion_de_jugador_seleccionada]));
  }

  onJugadorPosicionChange() {
    console.log("El jugador se modifica")
    this.puntos_de_quimica_totales = calcular_quimica(this.jugadores_seleccionados);
    this.jugadores_service.informacionJugadores = JSON.stringify(this.jugadores_seleccionados);
    this.precio_actual = calcular_precio(this.jugadores_seleccionados,this.ignorar_precio);
    console.log("jugadores service -> ", this.jugadores_service.informacionJugadores)
  }

  obtenerSetDeElementosDiferentes(clave: string): Set<string> {
    // Crear un conjunto vacío
    let lista: Set<string> = new Set();

    // Recorrer la lista de jugadores y añadir el valor de la clave
    this.jugadores_seleccionados.forEach((jugador: any) => {
      if (jugador && jugador[clave])
        lista.add(jugador[clave]);
    });

    // Devolver el conjunto con elementos únicos
    return lista;
  }

  numero_jugadores_pais(n_pais: string) {
    let n_jugadores_pais = 0;

    this.jugadores_seleccionados.forEach((jugador: any) => {
      if (jugador) {
        if (String(jugador['card-type']).includes("Hero") || String(jugador['card-type']).includes("Heroes")) {
          n_jugadores_pais += 1;
        } else if (String(jugador['card-type']).includes("Icon") && String(jugador['nation']) === n_pais) {
          n_jugadores_pais += 2;
        } else if (String(jugador['nation']) === n_pais) {
          n_jugadores_pais += 1;
        }
      }
    });

    

    return n_jugadores_pais;
  }


  numero_jugadores_liga(n_liga: string) {
    let n_jugadores_pais = 0;

    this.jugadores_seleccionados.forEach((jugador: any) => {
      if (jugador) {
        if (String(jugador['card-type']).includes("Hero") || String(jugador['card-type']).includes("Heroes") && String(jugador['league']) === n_liga) {
          n_jugadores_pais += 2;
        } else if (String(jugador['card-type']).includes("Icon")) {
          n_jugadores_pais += 1;
        } else if (String(jugador['league']) === n_liga) {
          n_jugadores_pais += 1;
        }
      }
    });
    return n_jugadores_pais;
  }

  numero_jugadores_club(n_pais: string) {
    let n_jugadores_pais = 0;

    this.jugadores_seleccionados.forEach((jugador: any) => {
      if (jugador) {
        if (!(String(jugador['card-type']).includes("Hero") || String(jugador['card-type']).includes("Heroes") || String(jugador['card-type']).includes("Icon")) && String(jugador['club']) === n_pais) {
          n_jugadores_pais += 1;
        }
      }
    });
    return n_jugadores_pais;
  }

  eliminar_todos_los_jugadores(){
    let aux  = [];
    this.puntos_de_quimica_totales = 0;
    this.precio_actual = 0;
    for (let x = 0; x < this.numero_de_jugadores_a_solicitar; x++) {
      aux.push(null);
      this.seleccion_jugadores.push(false);
    } 
    this.jugadores_seleccionados = [...aux];
  }

  isMobileView = false
  mobileMenuOpen = false

 


 

  // Variables para detectar doble toque en móviles
  lastTap = 0
  touchTimeout: any = null
  touchPosition = -1
  touchDelay = 300 // milisegundos para considerar doble toque

  

  

  toggleMobileMenu() {
    this.mobileMenuOpen = !this.mobileMenuOpen
  }

  checkViewportSize() {
    this.isMobileView = window.innerWidth <= 768
  }

  toggleWidgetCollapse(event: Event) {
    const widget = (event.currentTarget as HTMLElement).closest(".widget")
    if (widget && this.isMobileView) {
      widget.classList.toggle("collapsed")
    }
  }

  // Método para manejar el inicio de un toque
  handleTouchStart(event: TouchEvent, position: number): void {
    // Prevenir comportamiento por defecto solo si es necesario
    // event.preventDefault();

    this.touchPosition = position
  }

  // Método para manejar el fin de un toque
  handleTouchEnd(event: TouchEvent, position: number): void {
    // Asegurarse de que es la misma posición que se tocó inicialmente
    if (position !== this.touchPosition) return

    const currentTime = new Date().getTime()
    const tapLength = currentTime - this.lastTap

    clearTimeout(this.touchTimeout)

    if (tapLength < this.touchDelay && tapLength > 0) {
      // Doble toque detectado
      this.openModal(position)
      event.preventDefault()
    } else {
      // Configurar un timeout para detectar un posible segundo toque
      this.touchTimeout = setTimeout(() => {
        // Código para un solo toque si es necesario
      }, this.touchDelay)
    }

    this.lastTap = currentTime
  }


  modificar_contemplar_ignorar_precio(pos:number){
    this.ignorar_precio[pos] = this.ignorar_precio[pos] == 1 ? -1:1;

  }
  


 

}
