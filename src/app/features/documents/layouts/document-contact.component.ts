import { Component, InputSignal, input } from '@angular/core';
import { DocumentContact, contactFullName } from '../domain/shipment-documents';

@Component({
  selector: 'app-document-contact',
  template: `
    <section>
      <h2>{{ heading() }}</h2>
      <p class="contact-name">{{ fullName() }}</p>
      <dl>
        <div>
          <dt>Documento</dt>
          <dd>{{ contact().documentType }} {{ contact().documentNumber }}</dd>
        </div>
        <div>
          <dt>Ciudad</dt>
          <dd>{{ contact().city }} · {{ contact().department }}</dd>
        </div>
        <div>
          <dt>Dirección</dt>
          <dd>{{ contact().address }}</dd>
        </div>
        <div>
          <dt>Teléfono</dt>
          <dd>{{ contact().phone }}</dd>
        </div>
      </dl>
    </section>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    h2 {
      margin-bottom: 0.75rem;
    }
    .contact-name {
      font-weight: 600;
      margin-bottom: 0.75rem;
    }
    dl {
      margin: 0;
    }
    dl div {
      margin-bottom: 0.5rem;
    }
    dt {
      color: var(--color-text-muted);
      font-size: 0.75rem;
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
  `,
})
export class DocumentContactComponent {
  public readonly contact: InputSignal<DocumentContact> = input.required<DocumentContact>();
  public readonly heading: InputSignal<string> = input.required<string>();

  public fullName(): string {
    return contactFullName(this.contact());
  }
}
