import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModalSeleccionJugadoresComponent } from './modal-seleccion-jugadores.component';

describe('ModalSeleccionJugadoresComponent', () => {
  let component: ModalSeleccionJugadoresComponent;
  let fixture: ComponentFixture<ModalSeleccionJugadoresComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalSeleccionJugadoresComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ModalSeleccionJugadoresComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
