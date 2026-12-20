import {
  Component,
  Input,
  ElementRef,
  NgZone,
  OnChanges,
  SimpleChanges,
  AfterViewInit,
} from '@angular/core';
import * as d3 from 'd3';
import { CommonModule } from '@angular/common';
import { traducciones } from '../../../common/constantes/creaccion_de_plantillas/atributos_por_posicion';

@Component({
  selector: 'app-grafico-spider',
  template: '',
  styleUrls: ['./grafico-spider.component.css'],
  standalone: true,
  imports: [CommonModule],
})
export class GraficoSpiderComponent implements AfterViewInit, OnChanges {
  @Input() titulo = "Atributos de jugadores"
  @Input() data: { categoria: string; valor: number }[] = [
    { categoria: "A", valor: 0.1 },
    { categoria: "B", valor: 0.3 },
    { categoria: "C", valor: 0.2 },
    { categoria: "D", valor: 0.4 },
  ]

  private svg: any
  private width = 0
  private height = 0
  private radius = 0
  private margin = { top: 0, right: 0, bottom: 0, left: 0 }
  private levels = 10

  // Paleta de colores exacta del sitio
  private colors = {
    background: "#151515", // Fondo principal del sitio
    panelBackground: "#1d1c1c", // Fondo de paneles
    widgetBackground: "#f4f4f4", // Fondo de widgets
    primary: "#31ec56", // Verde principal del sitio
    secondary: "#ee72f8", // Magenta/rosa del sitio
    danger: "#ef036c", // Color de peligro/reset
    textDark: "#151515", // Texto oscuro
    textLight: "#f4f4f4", // Texto claro
    neutral: "#6B7280", // Gris para elementos neutros
    neutralLight: "#E5E7EB", // Gris claro para líneas
  }

  constructor(
    private elementRef: ElementRef,
    private ngZone: NgZone,
  ) {}
get_traduccion(termino: string) {
    return traducciones[termino];
  }
  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initializeChart()
      this.createSvg()
      this.drawSpiderChart(this.data)

      const resizeObserver = new ResizeObserver(() => {
        this.initializeChart()
        this.updateSpiderChart(this.data)
      })
      resizeObserver.observe(this.elementRef.nativeElement)
    })
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["data"] && !changes["data"].firstChange) {
      this.initializeChart()
      this.updateSpiderChart(this.data)
    }
  }

  private initializeChart(): void {
    const container = this.elementRef.nativeElement
    this.width = container.clientWidth
    this.height = container.clientHeight
    this.radius = Math.min(this.width, this.height) / 2 - 80 // Más margen para los valores al lado
  }

  private createSvg(): void {
    d3.select(this.elementRef.nativeElement).select("svg").remove()

    this.svg = d3
      .select(this.elementRef.nativeElement)
      .append("svg")
      .attr("viewBox", `0 0 ${this.width} ${this.height}`)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .style("width", "100%")
      .style("height", "100%")
      .style("background-color", this.colors.widgetBackground)
      .append("g")
      .attr("transform", `translate(${this.width / 2}, ${this.height / 2})`)
  }

  private drawSpiderChart(data: any[]): void {
    const rScale = d3.scaleLinear().domain([0, 100]).range([0, this.radius])
    const angleSlice = (Math.PI * 2) / data.length

    // Círculos de niveles con los colores del sitio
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
    data.forEach((d, i) => {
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

    // Área de radar con gradiente usando colores del sitio
    const radarArea = d3
      .areaRadial()
      .angle((d: any, i: number) => angleSlice * i)
      .innerRadius(0)
      .outerRadius((d: any) => rScale(d.valor))
      .curve(d3.curveLinearClosed)

    // Definir gradiente con colores del sitio
    const defs = this.svg.append("defs")
    const gradient = defs
      .append("radialGradient")
      .attr("id", "radarGradientSitio")
      .attr("cx", "50%")
      .attr("cy", "50%")
      .attr("r", "50%")

    gradient.append("stop").attr("offset", "0%").attr("stop-color", this.colors.primary).attr("stop-opacity", 0.6)

    gradient.append("stop").attr("offset", "50%").attr("stop-color", this.colors.primary).attr("stop-opacity", 0.3)

    gradient.append("stop").attr("offset", "100%").attr("stop-color", this.colors.primary).attr("stop-opacity", 0.1)

    // Área de radar
    this.svg
      .append("path")
      .datum(data)
      .attr("class", "radar-area")
      .attr("d", radarArea)
      .attr("fill", "url(#radarGradientSitio)")

    // Línea de radar con el verde principal del sitio
    const radarLine = d3
      .lineRadial()
      .angle((d: any, i: number) => angleSlice * i)
      .radius((d: any) => rScale(d.valor))
      .curve(d3.curveLinearClosed)

    this.svg
      .append("path")
      .datum(data)
      .attr("class", "radar-line")
      .attr("d", radarLine)
      .attr("fill", "none")
      .attr("stroke", this.colors.primary)
      .attr("stroke-width", 3)
      .attr("stroke-linejoin", "round")

    // Puntos en los vértices con colores del sitio
    data.forEach((d, i) => {
      const x = rScale(d.valor) * Math.cos(angleSlice * i - Math.PI / 2)
      const y = rScale(d.valor) * Math.sin(angleSlice * i - Math.PI / 2)

      // Círculo exterior con el verde principal
      this.svg
        .append("circle")
        .attr("cx", x)
        .attr("cy", y)
        .attr("r", 6)
        .attr("fill", this.colors.primary)
        .attr("opacity", 0.8)

      // Círculo interior blanco
      this.svg
        .append("circle")
        .attr("cx", x)
        .attr("cy", y)
        .attr("r", 3)
        .attr("fill", this.colors.widgetBackground)
        .attr("stroke", this.colors.primary)
        .attr("stroke-width", 1)

      // Calcular posición del valor HACIA EL CENTRO del círculo
      const angle = angleSlice * i - Math.PI / 2

      // Vector desde el punto hacia el centro (dirección opuesta)
      const centerDirection = {
        x: -Math.cos(angle),
        y: -Math.sin(angle),
      }

      // Posicionar el valor a una distancia fija hacia el centro
      const offsetDistance = 25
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
        .attr("stroke", this.colors.primary)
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
        .style("font-family", "system-ui, -apple-system, sans-serif")
        .text(d.valor)
    })

    // Etiquetas de categorías posicionadas estratégicamente
    data.forEach((d, i) => {
      const angle = angleSlice * i - Math.PI / 2
      const x = this.radius * Math.cos(angle)
      const y = this.radius * Math.sin(angle)

      // Calcular posición extendida para evitar superposiciones
      const extendedX = x * 1.25
      const extendedY = y * 1.25

      // Ajustar anclaje del texto según la posición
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
        .style("font-size", "12px")
        .style("font-weight", "600")
        .style("fill", this.colors.textDark)
        .text(this.get_traduccion(d.categoria))
    })
  }

  private updateSpiderChart(data: any[]): void {
    d3.select(this.elementRef.nativeElement).select("svg").remove()
    this.createSvg()
    this.drawSpiderChart(data)
  }
}
