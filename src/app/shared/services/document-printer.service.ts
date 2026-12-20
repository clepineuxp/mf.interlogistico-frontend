import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class DocumentPrinter {
  private readonly document: Document = inject(DOCUMENT);

  public print(): void {
    this.document.defaultView?.print();
  }
}
