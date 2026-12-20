import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { JugadoresService } from '../../services/jugadores.service';
import { Jugadores } from '../../../common/classes/jugadores';
import { calcularMediana } from '../../../common/utils/math';
import { Filtros } from '../../../common/classes/filtros';
import { CommonModule } from '@angular/common';
import { arbol_de_requisitos, atributos_por_posicion_separados_en_categorias, Requisito } from '../../../common/constantes/creaccion_de_plantillas/atributos_por_posicion';
import { traducciones, obtener_opciones_requisito_cte } from '../../../common/constantes/creaccion_de_plantillas/atributos_por_posicion';
import { GraficoDeBarrasComponent } from "../../widgets/grafico-de-barras/grafico-de-barras.component";
import { GraficoDeSectoresComponent } from "../../widgets/grafico-de-sectores/grafico-de-sectores.component";
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { Requisito as Requisito_Data, Datos_requisito_numeral } from '../../../common/classes/requisitos';
import { NgxSliderModule } from '@angular-slider/ngx-slider';
import { concatMap, forkJoin,filter, from, map, Observable, switchMap, toArray } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';
import { L } from '@angular/cdk/keycodes';
import { GraficoSpiderComparativoComponent } from '../../widgets/grafico-spider-comparativo/grafico-spider-comparativo.component';
import { AppVariables } from '../../../../app-ctes';

@Component({
  selector: 'app-modal-seleccion-jugadores',
  templateUrl: './modal-seleccion-jugadores.component.html',
  styleUrls: ['./modal-seleccion-jugadores.component.css'],
  providers: [],
  imports: [CommonModule, NgSelectModule, NgxSliderModule, GraficoDeSectoresComponent, GraficoSpiderComparativoComponent],
  animations: [
    trigger('fade', [
      transition(':enter', [
        style({ opacity: 0.001 }),
        animate('500ms ease-in', style({ opacity: 1 }))
      ])
    ])
  ]
})
export class ModalSeleccionJugadoresComponent implements OnInit, OnChanges {
  @Input() posicion_que_consultamos: string = '';
  @Input() content: string = '';
  @Output() closeModal = new EventEmitter<{ categoria: string, tipos: string, valor: number, tipo_nominal: string, tipo_criterio: string }[]>();
  @Input() jugador_en_posicion: Jugadores | undefined = new Jugadores();
  @Output() jugador_en_posicionChange = new EventEmitter<Jugadores>();
  @Input() requisitos: Requisito_Data[] = [];
  storage_server:string = AppVariables.STORAGE_SERVER_URL;
  foto(id:string){return this.jugadores_service.foto(id);}
  jugadores_almacenados: Jugadores[] = [];
  pagina_actual = 1;
  numero_de_jugadores_a_solicitar = 16;
  @Input() nombre_jugador_buscado = '';
  @Input() filtros_activos: Filtros = {};
  @Input() precio_maximo_jugador: number = 0.0;
  @Input() resto_de_jugadores: Jugadores[] = [];
  posicion_jugador_seleccionado = -1;
  @ViewChild(GraficoDeSectoresComponent) graficoDeSectores!: GraficoDeSectoresComponent;
  tiempo_peticion_interfaz_cambio_de_jugador: number = 0.0;
  id_raton_sobre_jugador: number = -1;

  options_slider: any = {
    floor: 0,
    ceil: 100,
    step: 1,
    showTicks: false,
    showTicksValues: false
  };

  cambiartipo_criterio(index: number, event: any) {
    if (!this.prioridades[index].hasOwnProperty("tipo_criterio")) {
      this.prioridades[index].tipo_criterio = "coste";
    }
    this.prioridades[index].tipo_criterio = event.target.checked ? "beneficio" : "coste";
    console.log(`Prioridad ${this.prioridades[index].categoria} cambiada a: ${this.prioridades[index].tipo_criterio}`);
    this.onPrioridadesChange(this.prioridades);

  }

  seleccionar_prioridad(categoria: string, tipo = "Nominal") {
    this.prioridades.push({
      categoria: categoria,
      tipo: tipo,
      valor: 50,
      tipo_nominal: "",
      tipo_criterio: "beneficio"
    });
    this.onPrioridadesChange(this.prioridades);
  }

  OpenModal() {
    this.prioridades = [...this.prioridades];
    this.requisitos = [...this.requisitos];
    this.prioridades_normalizadas = [...this.prioridades_normalizadas];
    this.resto_de_jugadores = [...this.resto_de_jugadores];
  }

  apartado_seleccionado: string = "Jugadores";
  categoria_seleccionada: number = -1;
  subcategoria_seleccionada: number = -1;

  @Input() prioridades: { categoria: string, tipo: string, valor: number, tipo_nominal: string, tipo_criterio: string }[] = [];
  @Output() prioridadesChange = new EventEmitter<{ categoria: string, tipo: string, valor: number, tipo_nominal: string, tipo_criterio: string }[]>();
  @Output() requisitosChange = new EventEmitter<Requisito_Data[]>();
  prioridades_normalizadas: { categoria: string, tipo: string, valor: number, tipo_nominal: string, tipo_criterio: string }[] = [];
  ultimo_tipo_requisito_seleccionado: any = "";
  texto_comparativo: string = "Texto Comparativo";
  array_indices: string[] = [];

  constructor(private readonly jugadores_service: JugadoresService) { }

  ngOnInit() {
    this.obtener_jugadores();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['jugador_en_posicion']) {
      this.jugador_en_posicion = changes['jugador_en_posicion'].currentValue;
    }
    if (changes['precio_maximo_jugador']) {
      this.precio_maximo_jugador = changes['precio_maximo_jugador'].currentValue;
    }
    if (changes['resto_de_jugadores']) {
      this.resto_de_jugadores = [...changes['resto_de_jugadores'].currentValue];
    }
    if (changes['prioridades'] && changes['prioridades'].currentValue) {
      this.prioridades = [...changes['prioridades'].currentValue];
      const maxValor = Math.max(...this.prioridades.map(p => p.valor));
      this.prioridades_normalizadas = this.prioridades.map(p => ({
        categoria: p.categoria,
        valor: maxValor > 0 ? p.valor / maxValor : 0,
        tipo: p.tipo,
        tipo_nominal: p.tipo_nominal,
        tipo_criterio: p.tipo_criterio,

      }));
      this.prioridades_normalizadas = [...this.prioridades_normalizadas];
    }

    if (changes['requisitos'] && changes['requisitos'].currentValue) {
      this.requisitos = [...this.requisitos];
    }
  }

  cambiar_apartado(nuevo_apartado: string) {
    this.requisitos = [...this.requisitos];
    this.apartado_seleccionado = nuevo_apartado;
    this.categoria_seleccionada = -1;
    this.subcategoria_seleccionada = -1;
    if (nuevo_apartado == "Jugadores") this.obtener_jugadores();
  }

  close() {
    this.prioridadesChange.emit(this.prioridades);
    this.requisitosChange.emit(this.requisitos);
    this.closeModal.emit();
  }

    obtener_jugadores_2(event: Event) {
    const valor = (event.target as HTMLInputElement).value;
    console.log(valor);
    this.obtener_jugadores(valor)
  }

  obtener_jugadores(nombre:string = "") {
  this.onPrioridadesChange(this.prioridades);

  if ((this.prioridades.length == 0 && this.requisitos.length == 0) || nombre != "") {
    
    this.jugadores_service
      .obtener(
        this.pagina_actual,
        this.numero_de_jugadores_a_solicitar,
        nombre,
        this.filtros_activos
      )
      .pipe(
        switchMap((data: any[]) => {
          const jugadores = data.map((jugador: any) =>
            Jugadores.fromPlainObject(jugador)
          );

          // Guardamos en local (por si es necesario antes de completar los precios)
          this.jugadores_almacenados = jugadores;

          const precios$ = jugadores.map((jugador) =>
            this.jugadores_service
              .obtener_ultimos_precios(jugador._id, 1)
              .pipe(
                map((data: any[]) => {
                  const valores = data.map((item) => item.value);
                  const mediana = calcularMediana(valores);
                  if (mediana) {
                    jugador.price = mediana;
                  }
                  return jugador;
                })
              )
          );

          return forkJoin(precios$);
        })
      )
      .subscribe((jugadoresConPrecios) => {
        this.jugadores_almacenados = jugadoresConPrecios;
      });

  } else {
    this.jugadores_almacenados = [];

    this.jugadores_service.obtener_jugadores_para_una_posicion(
  this.posicion_que_consultamos,
  this.prioridades_normalizadas,
  this.requisitos,
  this.resto_de_jugadores
    .filter(x =>
      x != null && x['_id'] &&
      ((this.jugador_en_posicion != null && this.jugador_en_posicion._id != x._id) ||
        (this.jugador_en_posicion == null))
    ).map(x => x._id),
  this.precio_maximo_jugador.toString()
).pipe(
  concatMap((ids: string[]) => from(ids.filter(id => id !== ""))),
  concatMap((id_jugador: string) =>
    this.jugadores_service.obtener_por_id_jugador(id_jugador).pipe(
      filter(jugador => jugador != null), // 🔑 FILTRO para evitar nulls
      switchMap((jugador: any) =>
        this.jugadores_service.obtener_ultimos_precios(jugador._id, 10).pipe(
          map((data: any[]) => {
            const valores = data.map((item) => item.value);
            const mediana = calcularMediana(valores);
            if (mediana) {
              jugador.price = mediana;
            }
            return Jugadores.fromPlainObject(jugador);
          })
        )
      )
    )
  ),
  toArray()
).subscribe((jugadoresConPrecios) => {
  this.jugadores_almacenados = jugadoresConPrecios;
});
  }
}

  obtener_categorias_de_atributos_principales() {
    const normales = atributos_por_posicion_separados_en_categorias[this.posicion_que_consultamos];
    if (normales && typeof normales === 'object') {
      return Object.keys(normales);
    }
    return [];
  }

  obtener_atributos_por_categoria(categoria: string) {
    const normales = atributos_por_posicion_separados_en_categorias[this.posicion_que_consultamos];
    if (normales && typeof normales === 'object') {
      const atributos = normales[categoria];
      if (Array.isArray(atributos)) {
        return atributos;
      }
      else if (atributos && typeof atributos === 'object') {
        return Object.keys(atributos);
      }
    }
    return [];
  }

  obtener_restricciones(): Array<{ nombre: string; tipo: Requisito | "Diccionario" | "Nominal" | "Numero" | string; add: boolean }> {
    const arbol = arbol_de_requisitos(this.posicion_que_consultamos);
    if (!arbol) {
      return [];
    }
    if (typeof arbol === 'string') {
      return [{ nombre: arbol, tipo: this.ultimo_tipo_requisito_seleccionado || "Diccionario", add: true }];
    }
    if (Array.isArray(arbol)) {
      return arbol.map(item => (typeof item === "string" ? { nombre: item, tipo: "Nominal" } : item));
    }
    return Object.keys(arbol).map(nombre => ({
      nombre,
      tipo: arbol[nombre]?.type || this.ultimo_tipo_requisito_seleccionado || "Diccionario",
      add: Boolean(arbol[nombre]?.add) || false,
    }));
  }

  obtener_subrestricciones(categoria: string): Array<{ nombre: string; tipo: string, add: boolean }> {
    const arbol = arbol_de_requisitos(this.posicion_que_consultamos);
    if (!arbol?.[categoria]) {
      return [];
    }
    const posicion = arbol[categoria];
    if (typeof posicion === 'string') {
      return [{ nombre: posicion, tipo: this.ultimo_tipo_requisito_seleccionado, add: true }];
    }
    if (Array.isArray(posicion?.value)) {
      return posicion.value.map(item => ({ nombre: item, tipo: this.ultimo_tipo_requisito_seleccionado, add: true }));
    }
    if (posicion?.add === true) return [];
    if (posicion?.value) {
      return Object.keys(posicion.value).map(nombre => ({
        nombre,
        tipo: this.ultimo_tipo_requisito_seleccionado || "Diccionario",
        add: true,
      }));
    }
    return Object.keys(posicion).map(nombre => ({
      nombre,
      tipo: posicion[nombre]?.type || this.ultimo_tipo_requisito_seleccionado || "Diccionario",
      add: posicion[nombre]['add']
    }));
  }

  aniadir_requisito(nombre: string, tipo: string) {
    if (tipo === "Nominal" || tipo === "Numero") {
      let data_requisito = new Requisito_Data(nombre, tipo);
      this.requisitos.push(data_requisito);
    }
  }

  eliminar_requisito(pos: number) {
    this.requisitos = this.requisitos.filter((_, index) => index !== pos);
  }

  eliminar_prioridad(pos: number) {
    this.prioridades = this.prioridades.filter((_, index) => index !== pos);
    this.onPrioridadesChange(this.prioridades);
  }

  obtener_subsubrestricciones(categoria1: string, categoria2: string): Array<{ nombre: string; tipo: string, add: boolean }> {
    const arbol = arbol_de_requisitos(this.posicion_que_consultamos);
    const posicion = arbol?.[categoria1]?.value?.[categoria2] || arbol?.[categoria1]?.[categoria2];
    if (!posicion) {
      return [];
    }
    if (typeof posicion === 'string') {
      return [{ nombre: posicion, tipo: this.ultimo_tipo_requisito_seleccionado, add: true }];
    }
    if (Array.isArray(posicion)) {
      return posicion.map(item => ({
        nombre: item,
        tipo: this.ultimo_tipo_requisito_seleccionado, add: true
      }));
    }
    if (posicion?.add === true) return [];
    if (posicion?.value) {
      return Object.keys(posicion.value).map(nombre => ({
        nombre,
        tipo: this.ultimo_tipo_requisito_seleccionado || "Diccionario", add: true,
      }));
    }
    return Object.keys(posicion).map(nombre => ({
      nombre,
      tipo: posicion[nombre]?.type || this.ultimo_tipo_requisito_seleccionado || "Diccionario",
      add: posicion[nombre]?.add,
    }));
  }

  obtener_sub_atributos_por_categoria(categoria: string, subcategoria: string) {
    const normales = atributos_por_posicion_separados_en_categorias[this.posicion_que_consultamos];
    if (normales && typeof normales === 'object') {
      const categoriaData = normales[categoria];
      if (Array.isArray(categoriaData)) {
        return [];
      } else if (categoriaData && typeof categoriaData === 'object') {
        const subatributos = categoriaData[subcategoria];
        if (Array.isArray(subatributos)) {
          return subatributos;
        } else if (subatributos && typeof subatributos === 'object') {
          return Object.keys(subatributos).map((key: string) => key);
        }
      }
    }
    return [];
  }

  obtener_elementos_de_sub_atributos_por_categoria(categoria: string, subcategoria: string) {
    const normales = atributos_por_posicion_separados_en_categorias[this.posicion_que_consultamos];
    if (normales && typeof normales === 'object') {
      const categoriaData = normales[categoria];
      if (Array.isArray(categoriaData)) {
        return [];
      } else if (categoriaData && typeof categoriaData === 'object') {
        const subatributos = categoriaData[subcategoria];
        if (Array.isArray(subatributos)) {
          return subatributos;
        } else if (subatributos && typeof subatributos === 'object') {
          return Object.keys(subatributos).map((key: string) => key);
        }
      }
    }
    return [];
  }

  seleccionar_categoria(pos: number) {
    this.subcategoria_seleccionada = -1;
    this.categoria_seleccionada = this.categoria_seleccionada === pos ? -1 : pos;
    this.ultimo_tipo_requisito_seleccionado = this.obtener_restricciones()[pos].tipo;
  }

  seleccionar_subcategoria(pos: number) {
    this.subcategoria_seleccionada = this.subcategoria_seleccionada === pos ? -1 : pos;
  }

  get_traduccion(termino: string) {
    return traducciones[termino];
  }

  random(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  onPrioridadesChange(nuevasPrioridades: { categoria: string, tipo: string, valor: number, tipo_nominal: string, tipo_criterio: string }[]) {
    this.prioridades = this.prioridades.filter(prioridad => prioridad.valor > 0);
    this.prioridades = [...this.prioridades];

    this.prioridades_normalizadas = [];
    let suma = 0.0;
    nuevasPrioridades.forEach(x => suma += x.valor);

    this.prioridades_normalizadas = nuevasPrioridades.map(p => ({
      categoria: p.categoria,
      valor: suma > 0 ? p.valor / suma : 0,
      tipo: p.tipo,
      tipo_nominal: p.tipo_nominal,
      tipo_criterio: p.tipo_criterio
    }));
    this.prioridades_normalizadas = [...this.prioridades_normalizadas];
    this.prioridadesChange.emit(this.prioridades);
  }

  emitir() {
    this.prioridadesChange.emit(this.prioridades);
  }

  obtener_opciones_requisito(clave: string) {
    if (obtener_opciones_requisito_cte[clave])
      return obtener_opciones_requisito_cte[clave];
    return [];
  }

  selecciona_opcion_nominal(opcion_seleccionada: string, posicion: number) {
    this.requisitos[posicion].datos = opcion_seleccionada;
  }

  selecciona_opcion_nominal_prioridades(opcion_seleccionada: string, posicion: number) {
    let existe = this.prioridades.some(prioridad => {
      return (prioridad.tipo === "Nominal" && prioridad.tipo_nominal === opcion_seleccionada);
    });
    if (!existe) {
      this.prioridades[posicion].tipo_nominal = opcion_seleccionada;
      this.onPrioridadesChange(this.prioridades);
    }
  }

  selecciona_opcion_numerica(operador: string, posicion: number) {
    const inputElement = document.getElementById('input-numerico-' + posicion) as HTMLInputElement;
    this.requisitos[posicion].datos = new Datos_requisito_numeral();
    if (operador === "mayor" || operador === "menor" || operador === "igual")
      this.requisitos[posicion].datos.operador_comparacion = operador;
    this.requisitos[posicion].datos.valor = Number(inputElement.value);
  }

  onInputChange(event: any, pos: number) {
    if (this.requisitos[pos].datos instanceof Datos_requisito_numeral) {
      this.requisitos[pos].datos.valor = Number(event.target.value);
    }
  }

  obtener_valor_preseleccionado(pos: number) {
    if (!this.requisitos[pos].datos) return "Elige";
    if (this.requisitos[pos].datos instanceof Datos_requisito_numeral) {
      return this.requisitos[pos].datos.operador_comparacion;
    } else {
      if (this.requisitos[pos].datos == "") {
        return "Elige";
      }
      return this.requisitos[pos].datos;
    }
  }

  obtener_valor_preseleccionado_prioridad(pos: number) {
    if (!this.prioridades[pos].categoria) return "Elige";
    return this.prioridades[pos].tipo_nominal;
  }

  onSliderChange(value: number, pos: number) {
    this.prioridades[pos].valor = value;
    this.onPrioridadesChange(this.prioridades);
  }

  seleccionar_jugador(pos: number) {
    if (this.posicion_jugador_seleccionado != pos) {
      this.posicion_jugador_seleccionado = pos;
    } else {
      this.posicion_jugador_seleccionado = -1;
    }
  }

  escoger_jugador(pos: number) {
    if (this.jugador_en_posicion && this.jugador_en_posicion['_id'] && this.jugador_en_posicion['_id'] == this.jugadores_almacenados[pos]['_id']) {
      this.jugador_en_posicion = undefined;
    } else {
      this.jugador_en_posicion = this.jugadores_almacenados[pos];
      this.posicion_jugador_seleccionado = -1;
    }
    this.jugador_en_posicionChange.emit(this.jugador_en_posicion);
  }

  ocultarImagenJugador() {
    this.id_raton_sobre_jugador = -1;
    // speechSynthesis.cancel();
  }

  tiempo_minimo: number = 500;

  verImagenJugador(pos: number) {
    this.id_raton_sobre_jugador = pos;

    this.comparativa_entre_jugadores();
    
    // speechSynthesis.cancel();
    // this.comparativa_entre_jugadores().then(respuesta => {
    //   speechSynthesis.cancel();
    //   this.texto_comparativo = respuesta;
    //   if (this.id_raton_sobre_jugador != -1)
    //     this.reproducirAudio(this.texto_comparativo);
    // }).catch(error => {
    //   console.error("Error en la comparación de jugadores:", error);
    //   this.texto_comparativo = "Error al obtener la comparación.";
    // });
  }

  eliminarThinkTags(texto: string): string {
    return texto.includes("<think>") ? texto.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() : texto;
  }

  comparativa_entre_jugadores() {
    if (!this.jugador_en_posicion || !this.jugadores_almacenados || this.id_raton_sobre_jugador == null) {

    } else {

      let texto = `¿Qué jugador es mejor ${this.jugador_en_posicion.name} o ${this.jugadores_almacenados[this.id_raton_sobre_jugador].name} para la posición de ${this.posicion_que_consultamos}?**  
`;

      texto += this.prioridades_normalizadas.map(prioridad =>
        `- ${prioridad.categoria}: ${(prioridad.valor * 100)}% de importancia.`
      ).join("\n") + `

**Candidato 1: ${this.jugador_en_posicion.name}**  
`;

      texto += this.prioridades_normalizadas.map(prioridad =>
        `- ${prioridad.categoria}: ${Jugadores.buscarAtributo(this.jugador_en_posicion, prioridad.categoria)}`
      ).join("\n") + `

**Candidato 2: ${this.jugadores_almacenados[this.id_raton_sobre_jugador].name}**  
`;

      const jugadorComparado = this.jugadores_almacenados[this.id_raton_sobre_jugador];

      texto += this.prioridades_normalizadas.map(prioridad =>
        `- ${prioridad.categoria}: ${Jugadores.buscarAtributo(jugadorComparado, prioridad.categoria)}`
      ).join("\n") 
      this.jugadores_service.comparacionJugadores = "";
      console.log("comparativa de jugadores")
      this.jugadores_service.comparacionJugadores = texto;
    }
  }

  reproducirAudio(texto: string) {
    const utterance = new SpeechSynthesisUtterance(texto);
    utterance.lang = 'es-ES';
    speechSynthesis.speak(utterance);
    utterance.onend = () => {
      console.log("La reproducción de audio ha terminado.");
    };
    utterance.onerror = (event) => {
      console.error("Hubo un error al intentar reproducir el audio:", event);
    };
  }

  obtener_atributos_spider() {
    let categorias_retornar: any = atributos_por_posicion_separados_en_categorias[this.posicion_que_consultamos]["normales"];

    for (let profundidad = 0; profundidad < this.array_indices.length; profundidad++) {
      const indice = this.array_indices[profundidad];
      if (categorias_retornar && typeof categorias_retornar === 'object' && indice in categorias_retornar) {
        categorias_retornar = categorias_retornar[indice];
      } else {
        throw new Error(`Índice no válido: ${indice}`);
      }
    }

    if (categorias_retornar && typeof categorias_retornar === 'object' && !Array.isArray(categorias_retornar)) {
      return Object.keys(categorias_retornar);
    } else {
      return categorias_retornar;
    }
  }

  obtener_atributos_que_se_estan_comparando(){
    console.log(this.prioridades)
    let atributos = this.prioridades.map(x => x.categoria)
    if (atributos.length == 0) return this.obtener_atributos_spider()
    else return atributos 
  
  }

  aniade_profundidad_a_los_atributos_spider(elemento: string) {
    this.array_indices.push(elemento);
  }

  elimina_profundidad_a_los_atributos_spider() {
    this.array_indices.pop();
  }

  get_vector_jugador(jugador: Jugadores, nombres_atributos: string[]) {
    let vector_final: { categoria: string; valor: number }[] = [];
    console.log("Jugador: ", jugador)
    console.log("Prioridades: ", this.prioridades)
    let i=0;
    let valor = 0;
    nombres_atributos.forEach((nombre) => {
      valor = 0;
      if(this.prioridades[i].tipo === "Nominal"){
        
        if(jugador?.[nombre] === this.prioridades[i].tipo_nominal)
          valor = 100;
        else valor = 0;
        nombre = this.prioridades[i].tipo_nominal
      }else if (this.prioridades[i].tipo === "Rol"){
        jugador.rols.forEach((rol) => {
          if(rol.name == nombre){
            if(rol.behaviour === "++") valor = 100;
            else valor = 50;
          }
        })
      }else{
        valor = jugador.attributes?.[nombre] ?? 0;
        if(valor == 0) jugador?.[nombre] ?? 0;
      }
      
      vector_final.push({ categoria: nombre, valor: (valor) });
      i++;
    });
    console.log("Vector final: ", vector_final)
    return vector_final;
  }

  cambiarTipoCriterio(pos: number, event: Event): void {

    this.prioridades[pos].tipo_criterio = this.prioridades[pos].tipo_criterio === 'coste' ? 'beneficio' : 'coste';
    this.prioridades = [...this.prioridades];
    this.onPrioridadesChange(this.prioridades);
    console.log("Cambio tipo criterio")
  }
}