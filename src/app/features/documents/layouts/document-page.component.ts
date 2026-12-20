import { Component, Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Data, ParamMap, Router } from '@angular/router';
import { combineLatest, map } from 'rxjs';
import { MainLayoutComponent } from '../../../shared/layouts/main-layout.component';
import { DocumentKind, parseGuideNumber } from '../domain/shipment-documents';
import { ShipmentCompletionComponent } from './shipment-completion.component';

interface DocumentRequest {
  readonly guideNumber: number | null;
  readonly kind: DocumentKind;
}

@Component({
  selector: 'app-document-page',
  imports: [MainLayoutComponent, ShipmentCompletionComponent],
  template: `<app-main-layout [printable]="true">
    <app-shipment-completion
      [guideNumber]="request().guideNumber"
      [initialStep]="request().kind"
      (newShipment)="startNewShipment()"
    />
  </app-main-layout>`,
})
export class DocumentPageComponent {
  private readonly route: ActivatedRoute = inject(ActivatedRoute);
  private readonly router: Router = inject(Router);
  public readonly request: Signal<DocumentRequest> = toSignal(
    combineLatest({ parameters: this.route.paramMap, data: this.route.data }).pipe(
      map((state: { parameters: ParamMap; data: Data }): DocumentRequest => ({
        guideNumber: parseGuideNumber(state.parameters.get('guideNumber')),
        kind: state.data['documentKind'] === 'invoice' ? 'invoice' : 'waybill',
      })),
    ),
    { initialValue: { guideNumber: null, kind: 'waybill' } },
  );

  public startNewShipment(): void {
    void this.router.navigateByUrl('/envios/nuevo');
  }
}
