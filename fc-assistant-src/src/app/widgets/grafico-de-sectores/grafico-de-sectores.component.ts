import { Component, OnInit, ElementRef, Input, OnChanges, SimpleChanges, Output, EventEmitter, NgZone, AfterViewInit, OnDestroy } from '@angular/core';
import * as d3 from 'd3';
import { CommonModule } from '@angular/common';
import { traducciones } from '../../../common/constantes/creaccion_de_plantillas/atributos_por_posicion';
@Component({
  selector: 'app-grafico-de-sectores',
  templateUrl: './grafico-de-sectores.component.html',
  styleUrls: ['./grafico-de-sectores.component.css'],
  imports: [CommonModule],
  standalone: true
})
export class GraficoDeSectoresComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() data: { categoria: string; tipo: string; valor: number; tipo_nominal: string }[] = [
    { categoria: 'A', tipo: "a", valor: 0.1, tipo_nominal: "Elige" },
    { categoria: 'B', tipo: "a", valor: 0.3, tipo_nominal: "Elige" },
    { categoria: 'C', tipo: "a", valor: 0.2, tipo_nominal: "Elige" },
    { categoria: 'D', tipo: "a", valor: 0.4, tipo_nominal: "Elige" }
  ];

  @Output() dataChange = new EventEmitter<{ categoria: string; tipo: string, valor: number, tipo_nominal: string,tipo_criterio:string }[]>();

  private svg: any;
  private margin = { top: 0, right: 0, bottom: 0, left: 0 };
  private width = 600;
  private height = 600;
  private radius = Math.min(this.width, this.height) / 2;
  private resizeObserver: ResizeObserver | null = null;
  private animationFrameId: number | null = null;
  private colorScale = d3.scaleOrdinal(d3.schemeCategory10);

  constructor(private elementRef: ElementRef, private ngZone: NgZone) {}

  ngOnDestroy(): void {
    // Limpieza para evitar memory leaks
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.svg = null;
  }

  public resetChart(): void {
    this.ngZone.runOutsideAngular(() => {
      this.cleanUpChart();
      this.initializeChart();
      this.createSvg();
      this.drawPieChart(this.data);
    });
  }

 get_traduccion(termino: string) {
    return traducciones[termino];
  }


  private cleanUpChart(): void {
    d3.select(this.elementRef.nativeElement).select('.pie-chart').selectAll('*').remove();
  }

  private initializeChart(): void {
    const container = this.elementRef.nativeElement.querySelector('.pie-chart');
    if (!container) return;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    
    if (containerWidth > 0 && containerHeight > 0) {
      this.width = containerWidth - this.margin.left - this.margin.right;
      this.height = containerHeight - this.margin.top - this.margin.bottom;
      this.radius = Math.min(this.width, this.height) / 2;
    }
  }

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.initializeChart();
      this.createSvg();
      this.drawPieChart(this.data);
  
      // Comprobamos si estamos en el navegador antes de usar ResizeObserver
      if (typeof window !== 'undefined' && typeof ResizeObserver !== 'undefined') {
        const container = this.elementRef.nativeElement.querySelector('.pie-chart');
        if (container) {
          this.resizeObserver = new ResizeObserver(() => {
            if (this.animationFrameId) {
              cancelAnimationFrame(this.animationFrameId);
            }
            this.animationFrameId = requestAnimationFrame(() => {
              this.initializeChart();
              this.updatePieChart(this.data);
            });
          });
          this.resizeObserver.observe(container);
        }
      }
    });
  }
  ngOnChanges(changes: SimpleChanges): void {
    console.log("Cambios: ", changes)
    if (changes['data'] && !changes['data'].firstChange) {
      this.ngZone.runOutsideAngular(() => {
        if (this.animationFrameId) {
          cancelAnimationFrame(this.animationFrameId);
        }
        this.animationFrameId = requestAnimationFrame(() => {
          this.updatePieChart(this.data);
        });
      });
    }
  }

  private createSvg(): void {
    this.cleanUpChart();
    
    this.svg = d3.select(this.elementRef.nativeElement)
      .select('.pie-chart')
      .append('svg')
      .attr('width', this.width + this.margin.left + this.margin.right)
      .attr('height', this.height + this.margin.top + this.margin.bottom)
      .append('g')
      .attr('transform', `translate(${this.width / 2},${this.height / 2})`);
  }

  private drawPieChart(data: any[]): void {
    if (!data || data.length === 0) return;

    const pie = d3.pie()
      .value((d: any) => d.valor)
      .sort(null);

    const arc = d3.arc()
      .outerRadius(this.radius - 10)
      .innerRadius(0);

    // Dibujar los sectores (arcs)
    const arcs = this.svg.selectAll('.arc')
      .data(pie(data))
      .enter()
      .append('g')
      .attr('class', 'arc');

    // Añadir path (sector)
    arcs.append('path')
      .attr('d', arc)
      .attr('fill', (d: any) => this.colorScale(this.get_traduccion(d.data.categoria).toUpperCase()))
      .attr('opacity', 1);

    // Añadir texto
    arcs.append('text')
      .attr('transform', (d: any) => `translate(${arc.centroid(d)})`)
      .attr('dy', '0.35em')
      .attr('text-anchor', 'middle')
      .text((d: any) => {return (d.data.tipo_nominal !== "" ? d.data.tipo_nominal : this.get_traduccion(d.data.categoria)).toUpperCase() + (d.data.tipo_criterio === "beneficio" ? "":" (-)")})
      .attr('opacity', 1);
  }

  private updatePieChart(data: any[]): void {
  if (!this.svg || !data || data.length === 0) return;

  const pie = d3.pie()
    .value((d: any) => d.valor)
    .sort(null);

  const arc = d3.arc()
    .outerRadius(this.radius - 10)
    .innerRadius(0);

  const pieData = pie(data);

  // Data join
  const arcs = this.svg.selectAll('.arc')
    .data(pieData, (d: any) => this.get_traduccion(d.data.categoria).toUpperCase()); // usa key para mejor emparejamiento

  // EXIT
  arcs.exit().remove();

  // UPDATE
  arcs.select('path')
    .attr('d', arc)
    .attr('fill', (d: any) => this.colorScale(d.data.categoria));

  arcs.select('text')
    .attr('transform', (d: any) => `translate(${arc.centroid(d)})`)
    .text((d: any) => {
      return (d.data.tipo_nominal !== "" ? d.data.tipo_nominal : this.get_traduccion(d.data.categoria).toUpperCase()) +
             (d.data.tipo_criterio === "beneficio" ? "" : " (-)");
    });

  // ENTER
  const arcsEnter = arcs.enter()
    .append('g')
    .attr('class', 'arc');

  arcsEnter.append('path')
    .attr('d', arc)
    .attr('fill', (d: any) => this.colorScale(d.data.categoria));

  arcsEnter.append('text')
    .attr('transform', (d: any) => `translate(${arc.centroid(d)})`)
    .attr('dy', '0.35em')
    .attr('text-anchor', 'middle')
    .text((d: any) => {
      return (d.data.tipo_nominal !== "" ? d.data.tipo_nominal : this.get_traduccion(d.data.categoria).toUpperCase()) +
             (d.data.tipo_criterio === "beneficio" ? "" : " (-)");
    });
}
  
  
}