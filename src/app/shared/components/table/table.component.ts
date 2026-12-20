import { NgTemplateOutlet } from '@angular/common';
import { Component, InputSignal, TemplateRef, input } from '@angular/core';

export interface TableColumn {
  readonly key: string;
  readonly label: string;
}

export interface TableRow {
  readonly [key: string]: string | number | boolean;
}

export interface TableCellContext {
  readonly $implicit: TableRow;
  readonly column: TableColumn;
}

@Component({
  selector: 'app-table',
  imports: [NgTemplateOutlet],
  template: `
    <div class="ui-table-wrapper">
      <table class="ui-table">
        <caption>
          {{
            caption()
          }}
        </caption>
        <thead>
          <tr>
            @for (column of columns(); track column.key) {
              <th scope="col">{{ column.label }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track $index) {
            <tr>
              @for (column of columns(); track column.key) {
                <td>
                  @if (cellTemplates()[column.key]; as template) {
                    <ng-container
                      [ngTemplateOutlet]="template"
                      [ngTemplateOutletContext]="{ $implicit: row, column }"
                    />
                  } @else {
                    {{ row[column.key] }}
                  }
                </td>
              }
            </tr>
          } @empty {
            <tr>
              <td [attr.colspan]="columns().length">{{ emptyText() }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TableComponent {
  public readonly cellTemplates: InputSignal<
    Readonly<Partial<Record<string, TemplateRef<TableCellContext>>>>
  > = input<Readonly<Partial<Record<string, TemplateRef<TableCellContext>>>>>({});
  public readonly caption: InputSignal<string> = input.required<string>();
  public readonly columns: InputSignal<readonly TableColumn[]> =
    input.required<readonly TableColumn[]>();
  public readonly rows: InputSignal<readonly TableRow[]> = input.required<readonly TableRow[]>();
  public readonly emptyText: InputSignal<string> = input('Sin registros disponibles.');
}
