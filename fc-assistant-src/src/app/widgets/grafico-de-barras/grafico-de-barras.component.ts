import { Component, OnInit, ElementRef, Input, OnChanges, SimpleChanges, Output, EventEmitter, NgZone } from '@angular/core';
import * as d3 from 'd3';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-grafico-de-barras',
  templateUrl: './grafico-de-barras.component.html',
  styleUrls: ['./grafico-de-barras.component.css'],
  imports: [CommonModule],
})
export class GraficoDeBarrasComponent implements OnInit, OnChanges {
  @Input() data: { categoria: string; valor: number; }[] = [
    { categoria: 'A', valor: 30 },
    { categoria: 'B', valor: 80 },
    { categoria: 'C', valor: 45 },
    { categoria: 'D', valor: 60 },
    { categoria: 'E', valor: 20 },
    { categoria: 'F', valor: 90 },
    { categoria: 'G', valor: 55 }
  ];

  @Output() dataChange = new EventEmitter<{ categoria: string; valor: number }[]>();

  private svg: any;
  private margin = { top: 20, right: 30, bottom: 40, left: 40 };
  private width = 600 - this.margin.left - this.margin.right;
  private height = 400 - this.margin.top - this.margin.bottom;
  private eje_x: any;
  private eje_y: any;

  constructor(private elementRef: ElementRef, private ngZone: NgZone) {}

  ngOnInit(): void {
    this.createSvg();
    this.drawBars(this.data);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] && !changes['data'].firstChange) {
      this.updateBars(this.data);
    }
  }

  private createSvg(): void {
    this.svg = d3.select(this.elementRef.nativeElement)
      .select('.bar-chart')
      .append('svg')
      .attr('width', this.width + this.margin.left + this.margin.right)
      .attr('height', this.height + this.margin.top + this.margin.bottom)
      .append('g')
      .attr('transform', `translate(${this.margin.left},${this.margin.top})`);
  }

  private drawBars(data: any[]): void {
    const x = d3.scaleBand()
      .domain(data.map(d => d.categoria))
      .range([0, this.width])
      .padding(0.1);

    const y = d3.scaleLinear()
      .domain([100, 0])
      .nice()
      .range([0, this.height]);

    // Dibujar el eje X con las etiquetas de las categorías
    this.svg.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${this.height})`)
      .call(d3.axisBottom(x))
      .selectAll("text")
      .style("text-anchor", "middle")
      .style("font-size", "12px");

    // Dibujar el eje Y
    this.svg.append('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(y));

    // Dibujar las barras
    const bars = this.svg.selectAll('.bar')
      .data(data)
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', (d: any) => x(d.categoria)! )
      .attr('y', (d: any) => y(d.valor)! )
      .attr('width', x.bandwidth())
      .attr('height', (d: any) => this.height - y(d.valor))
      .attr('fill', '#A54FAB')
      .call(d3.drag()
        .on('start', (event: any, d: any) => this.dragStart(event, d))
        .on('drag', (event: any, d: any) => this.dragging(event, d))
        .on('end', (event: any, d: any) => this.dragEnd(event, d))
      );
  }

  private dragStart(event: any, d: any): void {
    console.log('Drag start', d);
  }

  private dragging(event: any, d: any): void {
    const y = d3.scaleLinear()
      .domain([100, 0])
      .nice()
      .range([0, this.height]);

    const newY = event.y;
    const newValor = y.invert(newY);
    d.valor = Math.max(0, Math.min(100, newValor)); // Limitar el valor entre 0 y 100

    this.updateBars(this.data); // Actualiza las barras en pantalla mientras arrastras
     this.dataChange.emit(this.data); // Emite los cambios al componente padre cuando se suelta
  }

  private dragEnd(event: any, d: any): void {
    console.log('Drag end', d);
    this.dataChange.emit(this.data); // Emite los cambios al componente padre cuando se suelta
  }

  private updateBars(data: any[]): void {
    const x = d3.scaleBand()
      .domain(data.map(d => d.categoria))
      .range([0, this.width])
      .padding(0.1);

    const y = d3.scaleLinear()
      .domain([100, 0])
      .nice()
      .range([0, this.height]);

    // Actualizar el eje X con las nuevas etiquetas de las categorías
    this.svg.select('.x-axis')
      .attr('transform', `translate(0,${this.height})`)
      .call(d3.axisBottom(x))
      .selectAll("text")
      .style("text-anchor", "middle")
      .style("font-size", "12px");

    // Actualizar el eje Y
    this.svg.select('.y-axis')
      .call(d3.axisLeft(y));

    // Actualizar las barras
    const bars = this.svg.selectAll('.bar')
      .data(data);

    // Eliminar barras que ya no tienen datos
    bars.exit().remove();

    // Actualizar barras existentes
    bars.attr('x', (d: any) => x(d.categoria)! )
      .attr('y', (d: any) => y(d.valor)! )
      .attr('width', x.bandwidth())
      .attr('height', (d: any) => this.height - y(d.valor));

    // Agregar nuevas barras
    bars.enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', (d: any) => x(d.categoria)! )
      .attr('y', (d: any) => y(d.valor)! )
      .attr('width', x.bandwidth())
      .attr('height', (d: any) => this.height - y(d.valor))
      .attr('fill', '#A54FAB')
      .call(d3.drag()
        .on('start', (event: any, d: any) => this.dragStart(event, d))
        .on('drag', (event: any, d: any) => this.dragging(event, d))
        .on('end', (event: any, d: any) => this.dragEnd(event, d))
      );
  }
}
