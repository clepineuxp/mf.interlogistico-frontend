import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  Signal,
  WritableSignal,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ShipmentCompletionComponent } from '../../documents/layouts/shipment-completion.component';
import { WorkflowStepsComponent } from '../../../shared/components/workflow-steps/workflow-steps.component';
import { WorkflowStep, shipmentWorkflowSteps } from '../../../shared/domain/shipment-workflow';
import { Subject, finalize, map } from 'rxjs';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { FormStepComponent } from '../../../shared/components/form-step/form-step.component';
import { PackageFormComponent } from '../../../shared/components/package-form/package-form.component';
import { QuoteSummaryComponent } from '../../../shared/components/quote-summary/quote-summary.component';
import { packageVolume, parseDecimal } from '../../../shared/domain/package';
import {
  QuoteInput,
  QuoteResult,
  calculateEstimate,
  sameQuoteParameters,
} from '../../../shared/domain/quotation';
import {
  QuoteParametersMonitor,
  QuoteParametersRefresh,
} from '../../../shared/services/quote-parameters-monitor.service';
import { httpErrorMessage } from '../../../shared/http/http-error-message';
import { MainLayoutComponent } from '../../../shared/layouts/main-layout.component';
import {
  City,
  PackageDraft,
  RegisteredShipment,
  ShipmentCatalog,
  ShipmentDraft,
} from '../domain/shipment';
import { ShipmentControls, createShipmentForm } from '../domain/shipment-form';
import { ShipmentService } from '../services/shipment.service';
import { ContactFormComponent } from './contact-form.component';

export type ShipmentSection = 'sender' | 'recipient' | 'package';

@Component({
  selector: 'app-shipment-page',
  imports: [
    ReactiveFormsModule,
    ShipmentCompletionComponent,
    WorkflowStepsComponent,
    MainLayoutComponent,
    ContactFormComponent,
    ButtonComponent,
    FormStepComponent,
    PackageFormComponent,
    QuoteSummaryComponent,
  ],
  templateUrl: './shipment-page.component.html',
  styleUrl: './shipment-page.component.scss',
})
export class ShipmentPageComponent {
  private readonly service: ShipmentService = inject(ShipmentService);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private readonly monitor: QuoteParametersMonitor = inject(QuoteParametersMonitor);
  private readonly cancelRefresh: Subject<void> = new Subject<void>();
  private readonly injector: Injector = inject(Injector);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef<HTMLElement>);
  public readonly registrationSteps: readonly WorkflowStep[] = shipmentWorkflowSteps(false);
  private readonly sections: readonly ShipmentSection[] = ['sender', 'recipient', 'package'];
  public readonly form: FormGroup<ShipmentControls> = createShipmentForm();
  public readonly draft: Signal<ShipmentDraft> = toSignal(
    this.form.valueChanges.pipe(map((): ShipmentDraft => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );
  public readonly catalog: WritableSignal<ShipmentCatalog | null> = signal<ShipmentCatalog | null>(
    null,
  );
  public readonly loading: WritableSignal<boolean> = signal(false);
  public readonly pending: WritableSignal<boolean> = signal(false);
  public readonly error: WritableSignal<string | null> = signal<string | null>(null);
  public readonly catalogError: WritableSignal<string | null> = signal<string | null>(null);
  public readonly incompleteMessage: WritableSignal<string | null> = signal<string | null>(null);
  public readonly attempted: WritableSignal<boolean> = signal(false);
  public readonly activeSection: WritableSignal<ShipmentSection | null> =
    signal<ShipmentSection | null>('sender');
  public readonly registered: WritableSignal<RegisteredShipment | null> =
    signal<RegisteredShipment | null>(null);
  private readonly registeredDraft: WritableSignal<ShipmentDraft | null> =
    signal<ShipmentDraft | null>(null);
  public readonly displayedQuote: Signal<QuoteResult | null> = computed(
    (): QuoteResult | null => this.registered()?.quote ?? this.estimate(),
  );
  public readonly packageInput: Signal<QuoteInput> = computed((): QuoteInput => {
    const draft: PackageDraft = this.draft().package;
    return {
      weight: parseDecimal(draft.weight),
      length: parseDecimal(draft.length),
      width: parseDecimal(draft.width),
      height: parseDecimal(draft.height),
      declaredValue: parseDecimal(draft.declaredValue),
    };
  });
  public readonly volume: Signal<number | null> = computed((): number | null => {
    const input: QuoteInput = this.packageInput();
    return [input.length, input.width, input.height].every(
      (value: number): boolean => Number.isFinite(value) && value > 0,
    )
      ? packageVolume(input)
      : null;
  });
  public readonly estimate: Signal<QuoteResult | null> = computed((): QuoteResult | null => {
    const catalog: ShipmentCatalog | null = this.catalog();
    this.draft();
    return catalog !== null && this.catalogError() === null && this.form.controls.package.valid
      ? calculateEstimate(this.packageInput(), catalog.parameters)
      : null;
  });
  public readonly restriction: Signal<string | null> = computed((): string | null => {
    const catalog: ShipmentCatalog | null = this.catalog();
    if (catalog === null) {
      return null;
    }
    if ((this.volume() ?? 0) > catalog.parameters.maximumVolume) {
      return 'El volumen supera el máximo permitido.';
    }
    if (this.packageInput().declaredValue > catalog.parameters.maximumDeclaredValue) {
      return 'El valor declarado supera el máximo permitido.';
    }
    return [this.draft().sender.cityCode, this.draft().recipient.cityCode].some(
      (code: string): boolean =>
        code !== '' && !catalog.cities.some((city: City): boolean => city.code === code),
    )
      ? 'Selecciona ciudades del catálogo de origen y destino.'
      : null;
  });

  public constructor() {
    effect((): void => {
      this.draft();
      this.error.set(null);
      this.incompleteMessage.set(null);
    });
    this.loadCatalog();
    this.monitor
      .watch(
        (): boolean =>
          this.catalog() !== null &&
          !this.loading() &&
          !this.pending() &&
          this.registered() === null,
        this.cancelRefresh,
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((refresh: QuoteParametersRefresh): void => {
        if (refresh.parameters === null) {
          this.catalogError.set(
            httpErrorMessage(
              refresh.error,
              'No fue posible actualizar las tarifas. Intenta nuevamente.',
            ),
          );
          return;
        }
        const catalog: ShipmentCatalog = this.catalog()!;
        if (!sameQuoteParameters(catalog.parameters, refresh.parameters)) {
          this.catalog.set({ ...catalog, parameters: refresh.parameters });
        }
        this.catalogError.set(null);
      });
  }

  public isComplete(section: ShipmentSection): boolean {
    this.draft();
    if (this.registered() !== null) {
      return true;
    }
    if (section === 'package') {
      return this.estimate() !== null;
    }
    const catalog: ShipmentCatalog | null = this.catalog();
    const code: string = this.form.controls[section].controls.cityCode.value;
    return (
      this.form.controls[section].valid &&
      catalog !== null &&
      catalog.cities.some((city: City): boolean => city.code === code)
    );
  }

  public sectionSummary(section: ShipmentSection): string {
    if (section === 'package') {
      const quote: QuoteResult | null = this.displayedQuote();
      return quote === null
        ? ''
        : quote.volume +
            ' m³ · ' +
            new Intl.NumberFormat('es-CO', {
              style: 'currency',
              currency: 'COP',
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(quote.total);
    }
    const contact: ShipmentDraft['sender'] = (this.registeredDraft() ?? this.draft())[section];
    const city: City | undefined = this.catalog()?.cities.find(
      (item: City): boolean => item.code === contact.cityCode,
    );
    return (
      contact.firstName + ' ' + contact.lastName + (city === undefined ? '' : ' · ' + city.name)
    );
  }

  public toggle(section: ShipmentSection): void {
    if (this.pending() || this.registered() !== null) {
      return;
    }
    this.reveal(this.activeSection() === section ? null : section);
  }

  public advance(section: ShipmentSection): void {
    if (this.pending() || this.registered() !== null) {
      return;
    }
    this.form.controls[section].markAllAsTouched();
    if (!this.isComplete(section)) {
      this.attempted.set(true);
      this.reveal(section);
      return;
    }
    this.reveal(section === 'sender' ? 'recipient' : section === 'recipient' ? 'package' : null);
  }

  public contactReady(section: 'sender' | 'recipient'): void {
    if (
      !this.pending() &&
      this.registered() === null &&
      this.activeSection() === section &&
      this.isComplete(section)
    ) {
      this.advance(section);
    }
  }

  public loadCatalog(): void {
    if (this.loading()) {
      return;
    }
    this.cancelRefresh.next();
    this.loading.set(true);
    this.catalogError.set(null);
    this.service
      .getCatalog()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize((): void => this.loading.set(false)),
      )
      .subscribe({
        next: (catalog: ShipmentCatalog): void => this.catalog.set(catalog),
        error: (error: unknown): void =>
          this.catalogError.set(
            httpErrorMessage(
              error,
              'No fue posible cargar las ciudades y los límites. Intenta nuevamente.',
            ),
          ),
      });
  }

  public submit(): void {
    if (this.loading() || this.pending() || this.registered() !== null) {
      return;
    }
    this.attempted.set(true);
    this.form.markAllAsTouched();
    const incomplete: ShipmentSection | undefined = this.sections.find(
      (section: ShipmentSection): boolean => !this.isComplete(section),
    );
    if (incomplete !== undefined) {
      const labels: Readonly<Record<ShipmentSection, string>> = {
        sender: 'remitente',
        recipient: 'destinatario',
        package: 'paquete',
      };
      this.incompleteMessage.set(
        'Completa la sección de ' + labels[incomplete] + ' antes de registrar el envío.',
      );
      this.reveal(incomplete);
      return;
    }
    this.error.set(null);
    this.pending.set(true);
    this.cancelRefresh.next();
    this.incompleteMessage.set(null);
    const submitted: ShipmentDraft = this.form.getRawValue();
    this.service
      .register(submitted)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize((): void => this.pending.set(false)),
      )
      .subscribe({
        next: (registered: RegisteredShipment): void => {
          this.registeredDraft.set(submitted);
          this.registered.set(registered);
          this.form.disable({ emitEvent: false });
          this.reveal(null);
        },
        error: (error: unknown): void =>
          this.error.set(
            httpErrorMessage(error, 'No fue posible registrar el envío. Intenta nuevamente.'),
          ),
      });
  }

  public reset(): void {
    if (this.pending()) {
      return;
    }
    this.registered.set(null);
    this.registeredDraft.set(null);
    this.form.enable({ emitEvent: false });
    this.form.reset();
    this.error.set(null);
    this.incompleteMessage.set(null);
    this.attempted.set(false);
    this.reveal('sender');
  }

  private reveal(section: ShipmentSection | null): void {
    this.activeSection.set(section);
    afterNextRender(
      (): void => {
        if (this.activeSection() !== section) {
          return;
        }
        const body: HTMLElement | null = this.element.nativeElement.querySelector(
          section === null
            ? this.registered() === null
              ? '.register-submit'
              : '.confirmation'
            : '#' + section + '-body',
        );
        body?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
        const control: HTMLElement | null | undefined =
          section === null
            ? body
            : body?.querySelector<HTMLElement>(
                '[aria-invalid="true"], input.ng-invalid, select.ng-invalid, app-searchable-select.ng-invalid input',
              );
        const target: HTMLElement | null | undefined =
          control ?? body?.querySelector<HTMLElement>('input, select');
        target?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
