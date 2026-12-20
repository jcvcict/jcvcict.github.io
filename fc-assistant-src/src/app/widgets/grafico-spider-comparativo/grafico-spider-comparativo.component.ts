import {
  Component, Input, ElementRef, ViewChild, OnChanges, SimpleChanges, AfterViewInit
} from '@angular/core';
import { traducciones } from '../../../common/constantes/creaccion_de_plantillas/atributos_por_posicion';
import { CommonModule } from '@angular/common';
import * as d3 from 'd3';

interface AtributoJugador {
  categoria: string;
  valor: number;
}

@Component({
  selector: 'app-grafico-spider-comparativo',
  templateUrl: './grafico-spider-comparativo.component.html',
  styleUrls: ['./grafico-spider-comparativo.component.css'],
  standalone: true,
  imports: [CommonModule]
})
export class GraficoSpiderComparativoComponent implements AfterViewInit, OnChanges {
  @Input() titulo = "Comparación de jugadores"
  @Input() dataJugador1: AtributoJugador[] = []
  @Input() dataJugador2: AtributoJugador[] = []
  @Input() nombreJugador1 = "Jugador 1"
  @Input() nombreJugador2 = "Jugador 2"
  @Input() colorJugador1 = "#31ec56"
  @Input() colorJugador2 = "#ee72f8"

  @ViewChild("chartContainer") chartContainer!: ElementRef

  private svg: any
  private width = 0
  private height = 0
  private radius = 0
  private levels = 10

  // Paleta de colores exacta del sitio
  private colors = {
    background: "#151515",
    panelBackground: "#1d1c1c",
    widgetBackground: "#f4f4f4",
    primary: "#31ec56",
    secondary: "#ee72f8",
    danger: "#ef036c",
    textDark: "#151515",
    textLight: "#f4f4f4",
    neutral: "#6B7280",
    neutralLight: "#E5E7EB",
  }

  get_traduccion(termino: string) {
    return traducciones[termino];
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initializeChart()
      this.createSvg()
      this.drawSpiderChart()

      const resizeObserver = new ResizeObserver(() => {
        this.initializeChart()
        this.updateSpiderChart()
      })
      resizeObserver.observe(this.chartContainer.nativeElement)
    })
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["dataJugador1"] || changes["dataJugador2"]) {
      for(let i = 0; i<this.dataJugador1.length;i++){
        console.log(this.dataJugador1[i].valor)  
        console.log(this.dataJugador2[i].valor)
      }
      
      if (this.svg) {
        this.initializeChart()
        this.updateSpiderChart()
      }
    }
  }

  private initializeChart(): void {
    const container = this.chartContainer.nativeElement
    this.width = container.clientWidth
    this.height = container.clientHeight
    this.radius = Math.min(this.width, this.height) / 2 - 80
  }

  private createSvg(): void {
    d3.select(this.chartContainer.nativeElement).select("svg").remove()

    this.svg = d3
      .select(this.chartContainer.nativeElement)
      .append("svg")
      .attr("viewBox", `0 0 ${this.width} ${this.height}`)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .style("width", "100%")
      .style("height", "100%")
      .style("background-color", this.colors.background)
      .append("g")
      .attr("transform", `translate(${this.width / 2}, ${this.height / 2})`)
  }

  private drawSpiderChart(): void {
    if (!this.dataJugador1?.length || !this.dataJugador2?.length) {
      return
    }

    // Obtener todas las categorías únicas
    const categorias = this.dataJugador1.map((d) => d.categoria)
    const angleSlice = (Math.PI * 2) / categorias.length

    // Ordenar datos por categoría para consistencia
    const ordenarDatos = (data: AtributoJugador[]): AtributoJugador[] =>
      categorias.map((cat) => data.find((d) => d.categoria === cat) || { categoria: cat, valor: 0 })

    const datos1 = ordenarDatos(this.dataJugador1)
    const datos2 = ordenarDatos(this.dataJugador2)

    // Escala para los valores
    const allData = [...datos1, ...datos2]
    const maxValue = d3.max(allData.map((d) => d.valor)) || 100
    const rScale = d3.scaleLinear().domain([0, maxValue]).range([0, this.radius])

    // Círculos de niveles
    for (let level = 0; level < this.levels; level++) {
      const levelFactor = this.radius * ((level + 1) / this.levels)

      this.svg
        .append("circle")
        .attr("cx", 0)
        .attr("cy", 0)
        .attr("r", levelFactor)
        .attr("fill", "none")
        .attr("stroke", level === this.levels - 1 ? this.colors.neutral : this.colors.neutralLight)
        .attr("stroke-width", level === this.levels - 1 ? 1.5 : 0.8)
        .attr("stroke-dasharray", level % 2 === 0 ? "none" : "2,2")
        .attr("opacity", 0.7)
    }

    // Ejes radiales
    categorias.forEach((cat, i) => {
      const x = this.radius * Math.cos(angleSlice * i - Math.PI / 2)
      const y = this.radius * Math.sin(angleSlice * i - Math.PI / 2)

      this.svg
        .append("line")
        .attr("x1", 0)
        .attr("y1", 0)
        .attr("x2", x)
        .attr("y2", y)
        .attr("stroke", this.colors.neutral)
        .attr("stroke-width", 1)
        .attr("opacity", 0.6)
    })

    // Función para dibujar jugador
    const dibujarJugador = (datos: AtributoJugador[], color: string, isJugador1: boolean) => {
      // Área de radar con gradiente
      const radarArea = d3
        .areaRadial()
        .angle((d: any, i: number) => angleSlice * i)
        .innerRadius(0)
        .outerRadius((d: any) => rScale(d.valor))
        .curve(d3.curveLinearClosed)

      // Definir gradiente único para cada jugador
      const defs = this.svg.select("defs").empty() ? this.svg.append("defs") : this.svg.select("defs")
      const gradientId = `radarGradient${isJugador1 ? "1" : "2"}`

      const gradient = defs
        .append("radialGradient")
        .attr("id", gradientId)
        .attr("cx", "50%")
        .attr("cy", "50%")
        .attr("r", "50%")

      gradient.append("stop").attr("offset", "0%").attr("stop-color", color).attr("stop-opacity", 0.4)
      gradient.append("stop").attr("offset", "50%").attr("stop-color", color).attr("stop-opacity", 0.2)
      gradient.append("stop").attr("offset", "100%").attr("stop-color", color).attr("stop-opacity", 0.1)

      // Área de radar
      this.svg
        .append("path")
        .datum(datos)
        .attr("class", `radar-area-${isJugador1 ? "1" : "2"}`)
        .attr("d", radarArea)
        .attr("fill", `url(#${gradientId})`)

      // Línea de radar
      const radarLine = d3
        .lineRadial()
        .angle((d: any, i: number) => angleSlice * i)
        .radius((d: any) => rScale(d.valor))
        .curve(d3.curveLinearClosed)

      this.svg
        .append("path")
        .datum(datos)
        .attr("class", `radar-line-${isJugador1 ? "1" : "2"}`)
        .attr("d", radarLine)
        .attr("fill", "none")
        .attr("stroke", color)
        .attr("stroke-width", 3)
        .attr("stroke-linejoin", "round")

      // Puntos y valores
      datos.forEach((d, i) => {
        const x = rScale(d.valor) * Math.cos(angleSlice * i - Math.PI / 2)
        const y = rScale(d.valor) * Math.sin(angleSlice * i - Math.PI / 2)

        // Círculo exterior
        this.svg.append("circle").attr("cx", x).attr("cy", y).attr("r", 6).attr("fill", color).attr("opacity", 0.8)

        // Círculo interior
        this.svg
          .append("circle")
          .attr("cx", x)
          .attr("cy", y)
          .attr("r", 3)
          .attr("fill", this.colors.widgetBackground)
          .attr("stroke", color)
          .attr("stroke-width", 1)

        // Calcular posición del valor hacia el centro
        const angle = angleSlice * i - Math.PI / 2
        const centerDirection = {
          x: -Math.cos(angle),
          y: -Math.sin(angle),
        }

        // Offset diferente para cada jugador para evitar superposición
        const offsetDistance = isJugador1 ? 25 : 35
        const valueX = x + centerDirection.x * offsetDistance
        const valueY = y + centerDirection.y * offsetDistance

        // Fondo para el valor
        this.svg
          .append("rect")
          .attr("x", valueX - 12)
          .attr("y", valueY - 8)
          .attr("width", 24)
          .attr("height", 14)
          .attr("fill", this.colors.panelBackground)
          .attr("stroke", color)
          .attr("stroke-width", 1)
          .attr("rx", 3)
          .attr("opacity", 0.9)

        this.svg
          .append("text")
          .attr("x", valueX)
          .attr("y", valueY)
          .style("text-anchor", "middle")
          .style("dominant-baseline", "middle")
          .style("font-size", "10px")
          .style("font-weight", "600")
          .style("fill", this.colors.textLight)
          .text(d.valor)
      })
    }

    // Dibujar ambos jugadores
    dibujarJugador(datos1, this.colorJugador1, true)
    dibujarJugador(datos2, this.colorJugador2, false)

    // Etiquetas de categorías
    categorias.forEach((cat, i) => {
      const angle = angleSlice * i - Math.PI / 2
      const x = this.radius * Math.cos(angle)
      const y = this.radius * Math.sin(angle)

      const extendedX = x * 1.25
      const extendedY = y * 1.25

      let textAnchor = "middle"
      if (extendedX > 10) textAnchor = "start"
      if (extendedX < -10) textAnchor = "end"

      this.svg
        .append("text")
        .attr("x", extendedX)
        .attr("y", extendedY)
        .attr("class", "axis-label")
        .style("text-anchor", textAnchor)
        .style("dominant-baseline", "middle")
        .style("font-size", "20px")
        .style("font-weight", "600")
        .style("fill", this.colors.textLight)
        .text((this.get_traduccion(cat) || cat).toUpperCase())
    })

   
  }

  private updateSpiderChart(): void {
    d3.select(this.chartContainer.nativeElement).select("svg").remove()
    this.createSvg()
    this.drawSpiderChart()
  }
}
