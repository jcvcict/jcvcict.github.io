import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GraficoSpiderComponent } from './grafico-spider.component';

describe('GraficoSpiderComponent', () => {
  let component: GraficoSpiderComponent;
  let fixture: ComponentFixture<GraficoSpiderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GraficoSpiderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GraficoSpiderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
