import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  InputSignal,
  OutputEmitterRef,
  Signal,
  afterNextRender,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-modal',
  imports: [ButtonComponent],
  template: `
    <dialog
      #dialog
      [attr.aria-labelledby]="headingId"
      aria-modal="true"
      (cancel)="cancel($event)"
      (click)="backdropClick($event)"
    >
      <header class="modal-heading">
        <h2 [id]="headingId">{{ title() }}</h2>
        <button
          appButton
          variant="secondary"
          aria-label="Cerrar vista previa"
          (click)="dismissed.emit()"
        >
          Cerrar ×
        </button>
      </header>
      <div class="modal-content"><ng-content /></div>
    </dialog>
  `,
  styleUrl: './modal.component.scss',
})
export class ModalComponent {
  private static sequence: number = 0;
  private readonly document: Document = inject(DOCUMENT);
  private readonly dialog: Signal<ElementRef<HTMLDialogElement> | undefined> =
    viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly previousFocus: Element | null = this.document.activeElement;
  public readonly headingId: string = 'modal-title-' + ++ModalComponent.sequence;
  public readonly title: InputSignal<string> = input.required<string>();
  public readonly dismissed: OutputEmitterRef<void> = output<void>();

  public constructor() {
    afterNextRender((): void => this.dialog()?.nativeElement.showModal());
    inject(DestroyRef).onDestroy((): void => {
      const dialog: HTMLDialogElement | undefined = this.dialog()?.nativeElement;
      if (dialog?.open) {
        dialog.close();
      }
      if (this.previousFocus instanceof HTMLElement && this.previousFocus.isConnected) {
        this.previousFocus.focus({ preventScroll: true });
      }
    });
  }

  public cancel(event: Event): void {
    event.preventDefault();
    this.dismissed.emit();
  }

  public backdropClick(event: MouseEvent): void {
    const dialog: HTMLDialogElement | undefined = this.dialog()?.nativeElement;
    if (dialog === undefined || event.target !== dialog) {
      return;
    }
    const bounds: DOMRect = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      this.dismissed.emit();
    }
  }
}
