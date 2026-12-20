import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { DocumentPrinter } from '../src/app/shared/services/document-printer.service';

describe('Shared document printer', (): void => {
  afterEach((): void => {
    vi.restoreAllMocks();
  });

  it('uses the native print dialog and tolerates a document without a browser window', (): void => {
    const print: ReturnType<typeof vi.spyOn> = vi
      .spyOn(window, 'print')
      .mockImplementation((): void => {});
    TestBed.inject(DocumentPrinter).print();
    expect(print).toHaveBeenCalledOnce();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: document.implementation.createHTMLDocument() }],
    });
    expect((): void => TestBed.inject(DocumentPrinter).print()).not.toThrow();
    expect(print).toHaveBeenCalledOnce();
  });
});
