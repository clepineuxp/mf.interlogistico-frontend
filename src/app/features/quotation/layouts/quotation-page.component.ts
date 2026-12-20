import {
  Component,
  DestroyRef,
  Signal,
  WritableSignal,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Subject, finalize, map, takeUntil } from 'rxjs';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { MainLayoutComponent } from '../../../shared/layouts/main-layout.component';
import { httpErrorMessage } from '../../../shared/http/http-error-message';
import {
  QuoteParametersMonitor,
  QuoteParametersRefresh,
} from '../../../shared/services/quote-parameters-monitor.service';
import {
  QuoteDraft,
  QuoteInput,
  QuoteParameters,
  QuoteResult,
  calculateEstimate,
  packageVolume,
  parseQuoteDraft,
  sameQuoteParameters,
} from '../domain/quotation';
import { QuotationService } from '../services/quotation.service';

import { PackageControls, createPackageForm } from '../../../shared/domain/package-form';
import { PackageFormComponent } from '../../../shared/components/package-form/package-form.component';
import { QuoteSummaryComponent } from '../../../shared/components/quote-summary/quote-summary.component';

@Component({
  selector: 'app-quotation-page',
  imports: [
    MainLayoutComponent,
    ButtonComponent,
    PackageFormComponent,
    QuoteSummaryComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './quotation-page.component.html',
  styleUrl: './quotation-page.component.scss',
})
export class QuotationPageComponent {
  private readonly service: QuotationService = inject(QuotationService);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private readonly monitor: QuoteParametersMonitor = inject(QuoteParametersMonitor);
  private readonly cancelRefresh: Subject<void> = new Subject<void>();
  public readonly parameters: WritableSignal<QuoteParameters | null> =
    signal<QuoteParameters | null>(null);
  public readonly loading: WritableSignal<boolean> = signal(false);
  public readonly pending: WritableSignal<boolean> = signal(false);
  public readonly parametersError: WritableSignal<string | null> = signal<string | null>(null);
  public readonly requestError: WritableSignal<string | null> = signal<string | null>(null);
  public readonly confirmed: WritableSignal<QuoteResult | null> = signal<QuoteResult | null>(null);
  public readonly form: FormGroup<PackageControls> = createPackageForm();
  public readonly draft: Signal<QuoteDraft> = toSignal(
    this.form.valueChanges.pipe(map((): QuoteDraft => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );
  public readonly input: Signal<QuoteInput> = computed((): QuoteInput =>
    parseQuoteDraft(this.draft()),
  );
  public readonly volume: Signal<number | null> = computed((): number | null => {
    const input: QuoteInput = this.input();
    return input.length > 0 && input.width > 0 && input.height > 0 ? packageVolume(input) : null;
  });
  public readonly restriction: Signal<string | null> = computed((): string | null => {
    const parameters: QuoteParameters | null = this.parameters();
    if (parameters === null) {
      return null;
    }
    const volume: number | null = this.volume();
    if (volume !== null && volume > parameters.maximumVolume) {
      return `El volumen supera el máximo permitido de ${parameters.maximumVolume} m³.`;
    }
    if (this.input().declaredValue > parameters.maximumDeclaredValue) {
      return 'El valor declarado supera el máximo permitido. Revisa el límite indicado en el formulario.';
    }
    return null;
  });
  public readonly estimate: Signal<QuoteResult | null> = computed((): QuoteResult | null => {
    this.draft();
    const parameters: QuoteParameters | null = this.parameters();
    return parameters !== null &&
      this.parametersError() === null &&
      this.form.valid &&
      this.restriction() === null
      ? calculateEstimate(this.input(), parameters)
      : null;
  });
  public readonly result: Signal<QuoteResult | null> = computed(
    (): QuoteResult | null => this.confirmed() ?? this.estimate(),
  );

  public constructor() {
    effect((): void => {
      this.draft();
      this.confirmed.set(null);
      this.requestError.set(null);
    });
    this.loadParameters();
    this.monitor
      .watch(
        (): boolean => this.parameters() !== null && !this.loading() && !this.pending(),
        this.cancelRefresh,
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((refresh: QuoteParametersRefresh): void => {
        if (refresh.parameters === null) {
          this.parametersError.set(
            httpErrorMessage(
              refresh.error,
              'No fue posible actualizar las tarifas. Intenta nuevamente.',
            ),
          );
          this.confirmed.set(null);
          return;
        }
        this.acceptParameters(refresh.parameters);
        this.parametersError.set(null);
      });
  }

  public loadParameters(): void {
    if (this.loading()) {
      return;
    }
    this.cancelRefresh.next();
    this.loading.set(true);
    this.parametersError.set(null);
    this.service
      .getParameters()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize((): void => this.loading.set(false)),
      )
      .subscribe({
        next: (parameters: QuoteParameters): void => this.acceptParameters(parameters),
        error: (error: unknown): void =>
          this.parametersError.set(
            httpErrorMessage(error, 'No pudimos cargar las tarifas. Intenta nuevamente.'),
          ),
      });
  }

  public submit(): void {
    this.form.markAllAsTouched();
    if (
      this.form.invalid ||
      this.restriction() !== null ||
      this.parameters() === null ||
      this.parametersError() !== null ||
      this.loading() ||
      this.pending()
    ) {
      return;
    }
    this.pending.set(true);
    this.cancelRefresh.next();
    this.requestError.set(null);
    this.service
      .quote(this.input())
      .pipe(
        takeUntil(this.form.valueChanges),
        takeUntilDestroyed(this.destroyRef),
        finalize((): void => this.pending.set(false)),
      )
      .subscribe({
        next: (result: QuoteResult): void => this.confirmed.set(result),
        error: (error: unknown): void =>
          this.requestError.set(
            httpErrorMessage(error, 'No fue posible confirmar la cotización. Intenta nuevamente.'),
          ),
      });
  }

  private acceptParameters(parameters: QuoteParameters): void {
    if (!sameQuoteParameters(this.parameters(), parameters)) {
      this.parameters.set(parameters);
      this.confirmed.set(null);
    }
  }
}
