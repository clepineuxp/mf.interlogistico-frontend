import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ButtonComponent } from '../src/app/shared/components/button/button.component';
import { LabelComponent } from '../src/app/shared/components/label/label.component';
import { TableComponent } from '../src/app/shared/components/table/table.component';

@Component({
  imports: [ButtonComponent, LabelComponent],
  template:
    '<label appLabel for="name">Nombre</label><input id="name" /><button appButton>Guardar</button>',
})
class SharedControlsHost {}

describe('Shared controls', (): void => {
  it('projects text and preserves native accessibility semantics', async (): Promise<void> => {
    const fixture: ComponentFixture<SharedControlsHost> =
      TestBed.createComponent(SharedControlsHost);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('label')?.htmlFor).toBe('name');
    expect(element.querySelector('label')?.textContent).toBe('Nombre');
    expect(element.querySelector('button')?.type).toBe('button');
    expect(element.querySelector('button')?.disabled).toBe(false);
    expect(element.querySelector('button')?.textContent).toBe('Guardar');
  });

  it('renders an empty table and then data with configured columns', async (): Promise<void> => {
    const fixture: ComponentFixture<TableComponent> = TestBed.createComponent(TableComponent);
    fixture.componentRef.setInput('caption', 'Ventas');
    fixture.componentRef.setInput('columns', [{ key: 'guide', label: 'Guía' }]);
    fixture.componentRef.setInput('rows', []);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('caption')?.textContent?.trim()).toBe('Ventas');
    expect(element.querySelector('tbody')?.textContent).toContain('Sin registros disponibles.');
    expect(element.querySelector('td')?.colSpan).toBe(1);
    fixture.componentRef.setInput('emptyText', 'No hay ventas.');
    await fixture.whenStable();
    expect(element.querySelector('tbody')?.textContent).toContain('No hay ventas.');
    fixture.componentRef.setInput('rows', [{ guide: 1000001 }]);
    await fixture.whenStable();
    expect(element.querySelector('th')?.textContent?.trim()).toBe('Guía');
    expect(element.querySelector('tbody')?.textContent).toContain('1000001');
    expect(element.querySelector('tbody')?.textContent).not.toContain('No hay ventas.');
  });
});
