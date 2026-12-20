import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { PackageFormComponent } from '../src/app/shared/components/package-form/package-form.component';
import { PackageControls, createPackageForm } from '../src/app/shared/domain/package-form';
import { suggestPackageValues } from '../src/app/shared/domain/package-suggestions';
import {
  QuoteDraft,
  QuoteParametersResponse,
  mapQuoteParameters,
  sameQuoteParameters,
} from '../src/app/shared/domain/quotation';
import { parametersResponse, quoteParameters } from './fixtures/api.fixtures';

const emptyDraft: QuoteDraft = { weight: '', length: '', width: '', height: '', declaredValue: '' };
const dimensions: QuoteDraft = { ...emptyDraft, length: '0,4', width: '0.3', height: '0.2' };

describe('Volumetric input suggestions', (): void => {
  it('converts meters to kilograms and supports a different configured divisor', (): void => {
    expect(suggestPackageValues(dimensions, 6000)).toEqual({
      kind: 'weight',
      values: { weight: '4' },
    });
    expect(suggestPackageValues(dimensions, 5000)?.values.weight).toBe('4.8');
    expect(suggestPackageValues({ ...dimensions, height: '0.201' }, 6000)?.values.weight).toBe(
      '4.02',
    );
    expect(suggestPackageValues({ ...emptyDraft, weight: '4' }, 6000)?.values).toEqual({
      length: '0.288',
      width: '0.288',
      height: '0.288',
    });
    expect(suggestPackageValues({ ...emptyDraft, weight: '4,8' }, 5000)?.values.length).toBe(
      '0.288',
    );
  });

  it('keeps existing values, including invalid nonempty values and partial dimensions', (): void => {
    ['1', '0', ' ', 'invalid'].forEach((weight: string): void => {
      expect(suggestPackageValues({ ...dimensions, weight }, 6000)).toBeNull();
    });
    ['length', 'width', 'height'].forEach((field: string): void => {
      expect(suggestPackageValues({ ...emptyDraft, weight: '4', [field]: '0.2' }, 6000)).toBeNull();
    });
    expect(suggestPackageValues(emptyDraft, 6000)).toBeNull();
  });

  it.each([null, 0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'skips unusable factors: %s',
    (factor: number | null): void => {
      expect(suggestPackageValues(dimensions, factor)).toBeNull();
    },
  );

  it.each(['', '0', '-1', '0.1234', '1e3', 'Infinity', '1000001', 'abc'])(
    'skips invalid sources: %s',
    (value: string): void => {
      ['length', 'width', 'height'].forEach((field: string): void => {
        expect(suggestPackageValues({ ...dimensions, [field]: value }, 6000)).toBeNull();
      });
      expect(suggestPackageValues({ ...emptyDraft, weight: value }, 6000)).toBeNull();
    },
  );

  it('does not produce zero, overflowing or out of range suggestions', (): void => {
    expect(
      suggestPackageValues(
        { ...emptyDraft, length: '0.001', width: '0.001', height: '0.001' },
        6000,
      ),
    ).toBeNull();
    expect(
      suggestPackageValues(
        { ...emptyDraft, length: '1000000', width: '1000000', height: '1000000' },
        6000,
      ),
    ).toBeNull();
    expect(suggestPackageValues({ ...emptyDraft, weight: '1' }, 0.0000000001)).toBeNull();
    expect(suggestPackageValues({ ...emptyDraft, weight: '1000000' }, Number.MAX_VALUE)).toBeNull();
  });

  it('accepts old parameter responses without inventing a client factor and detects updates', (): void => {
    const { factorVolumetrico: factor, ...legacy }: QuoteParametersResponse = parametersResponse;
    expect(factor).toBe(6000);
    expect(mapQuoteParameters(legacy).volumetricFactor).toBeNull();
    expect(mapQuoteParameters(parametersResponse).volumetricFactor).toBe(6000);
    expect(
      sameQuoteParameters(quoteParameters, { ...quoteParameters, volumetricFactor: 5000 }),
    ).toBe(false);
  });
});

describe('Shared package form autocompletion', (): void => {
  let fixture: ComponentFixture<PackageFormComponent>;
  let form: FormGroup<PackageControls>;
  let element: HTMLElement;

  beforeEach(async (): Promise<void> => {
    form = createPackageForm();
    fixture = TestBed.createComponent(PackageFormComponent);
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('parameters', quoteParameters);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function blur(field: string): void {
    element.querySelector<HTMLInputElement>('#' + field)!.dispatchEvent(new Event('blur'));
  }

  it('waits for blur, fills equal sides and keeps the suggestion editable', async (): Promise<void> => {
    const weight: HTMLInputElement = element.querySelector<HTMLInputElement>('#weight')!;
    weight.value = '1';
    weight.dispatchEvent(new Event('input', { bubbles: true }));
    weight.value = '10';
    weight.dispatchEvent(new Event('input', { bubbles: true }));
    expect(form.controls.length.value).toBe('');
    blur('weight');
    await fixture.whenStable();
    expect(form.getRawValue()).toEqual({
      ...emptyDraft,
      weight: '10',
      length: '0.391',
      width: '0.391',
      height: '0.391',
    });
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Medidas aproximadas');
    form.controls.declaredValue.setValue('80000');
    expect(fixture.componentInstance.approximation()).not.toBeNull();
    form.controls.length.setValue('0.5');
    blur('length');
    await fixture.whenStable();
    expect(form.controls.length.value).toBe('0.5');
    expect(element.querySelector('[role="status"]')).toBeNull();
    form.reset();
    expect(fixture.componentInstance.approximation()).toBeNull();
  });

  it('fills only empty weight after three valid dimensions and clears the hint on reset', async (): Promise<void> => {
    form.setValue({ ...dimensions, height: '', declaredValue: '80000' });
    blur('width');
    expect(form.controls.weight.value).toBe('');
    form.controls.height.setValue('0.2');
    blur('height');
    await fixture.whenStable();
    expect(form.getRawValue()).toEqual({ ...dimensions, weight: '4', declaredValue: '80000' });
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Peso aproximado');
    form.controls.width.setValue('0.5');
    blur('width');
    expect(form.controls.weight.value).toBe('4');
    form.reset();
    await fixture.whenStable();
    expect(element.querySelector('[role="status"]')).toBeNull();
  });

  it('uses the latest factor and respects unavailable parameters and disabled controls', async (): Promise<void> => {
    form.setValue(dimensions);
    fixture.componentRef.setInput('parameters', null);
    await fixture.whenStable();
    blur('height');
    expect(form.controls.weight.value).toBe('');
    fixture.componentRef.setInput('parameters', { ...quoteParameters, volumetricFactor: 5000 });
    await fixture.whenStable();
    form.disable();
    blur('height');
    expect(form.controls.weight.value).toBe('');
    form.enable();
    form.controls.weight.disable();
    blur('height');
    expect(form.controls.weight.value).toBe('');
    form.controls.weight.enable();
    blur('height');
    expect(form.controls.weight.value).toBe('4.8');
    const replacement: FormGroup<PackageControls> = createPackageForm();
    fixture.componentRef.setInput('form', replacement);
    await fixture.whenStable();
    expect(fixture.componentInstance.approximation()).toBeNull();
  });
});
