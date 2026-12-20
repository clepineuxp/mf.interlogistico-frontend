import { installDialogTestSupport } from './helpers/dialog-test-support';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalComponent } from '../src/app/shared/components/modal/modal.component';

describe('Shared modal', (): void => {
  let restoreDialog: () => void;
  beforeAll((): void => {
    restoreDialog = installDialogTestSupport();
  });
  afterAll((): void => restoreDialog());
  afterEach((): void => {
    vi.restoreAllMocks();
  });

  it('uses a labelled native modal and dismisses by close, Escape and backdrop only', async (): Promise<void> => {
    const fixture: ComponentFixture<ModalComponent> = TestBed.createComponent(ModalComponent);
    fixture.componentRef.setInput('title', 'Documento del envío');
    const dismissed: () => void = vi.fn<() => void>();
    fixture.componentInstance.dismissed.subscribe(dismissed);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement as HTMLElement;
    const dialog: HTMLDialogElement = element.querySelector('dialog')!;
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe(element.querySelector('h2')!.id);
    element.querySelector('h2')!.click();
    expect(dismissed).not.toHaveBeenCalled();
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 100, 100));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 50, clientY: 50 }));
    expect(dismissed).not.toHaveBeenCalled();
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 0, clientY: 50 }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 150, clientY: 50 }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 50, clientY: 0 }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 50, clientY: 150 }));
    expect(dismissed).toHaveBeenCalledTimes(4);
    const cancel: Event = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    element.querySelector<HTMLButtonElement>('button')!.click();
    expect(dismissed).toHaveBeenCalledTimes(6);
    fixture.destroy();
    expect(dialog.open).toBe(false);
  });

  it('restores focus without scrolling when the modal is destroyed', async (): Promise<void> => {
    const trigger: HTMLButtonElement = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    const fixture: ComponentFixture<ModalComponent> = TestBed.createComponent(ModalComponent);
    fixture.componentRef.setInput('title', 'Vista previa');
    await fixture.whenStable();
    fixture.destroy();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it('can tear down after the trigger disappears or before the first paint', async (): Promise<void> => {
    const trigger: HTMLButtonElement = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    const fixture: ComponentFixture<ModalComponent> = TestBed.createComponent(ModalComponent);
    fixture.componentRef.setInput('title', 'Vista previa');
    await fixture.whenStable();
    trigger.remove();
    elementDialog(fixture).close();
    expect((): void => fixture.destroy()).not.toThrow();
    const pending: ComponentFixture<ModalComponent> = TestBed.createComponent(ModalComponent);
    pending.componentRef.setInput('title', 'Pendiente');
    expect((): void => pending.destroy()).not.toThrow();
  });

  function elementDialog(fixture: ComponentFixture<ModalComponent>): HTMLDialogElement {
    return (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
  }
});
