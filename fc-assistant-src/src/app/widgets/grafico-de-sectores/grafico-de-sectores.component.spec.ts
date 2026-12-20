import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GraficoDeSectoresComponent } from './grafico-de-sectores.component';

describe('GraficoDeSectoresComponent', () => {
  let component: GraficoDeSectoresComponent;
  let fixture: ComponentFixture<GraficoDeSectoresComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GraficoDeSectoresComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GraficoDeSectoresComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
