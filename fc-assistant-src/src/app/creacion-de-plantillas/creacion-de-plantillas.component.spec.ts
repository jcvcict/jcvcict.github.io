import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreacionDePlantillasComponent } from './creacion-de-plantillas.component';

describe('CreacionDePlantillasComponent', () => {
  let component: CreacionDePlantillasComponent;
  let fixture: ComponentFixture<CreacionDePlantillasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreacionDePlantillasComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreacionDePlantillasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
