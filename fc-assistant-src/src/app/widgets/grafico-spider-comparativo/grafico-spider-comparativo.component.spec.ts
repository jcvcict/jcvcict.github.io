import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GraficoSpiderComparativoComponent } from './grafico-spider-comparativo.component';

describe('GraficoSpiderComparativoComponent', () => {
  let component: GraficoSpiderComparativoComponent;
  let fixture: ComponentFixture<GraficoSpiderComparativoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GraficoSpiderComparativoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GraficoSpiderComparativoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
