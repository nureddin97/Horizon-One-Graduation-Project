import { Injectable } from '@angular/core';

export type CsvValue = string | number | boolean | Date | null | undefined;

export interface CsvColumn<T> {
  label: string;
  value: (row: T) => CsvValue;
}

export interface CsvSection {
  title?: string;
  headers: string[];
  rows: CsvValue[][];
}

@Injectable({
  providedIn: 'root',
})
export class ExportService {
  buildSection<T>(title: string | undefined, rows: T[], columns: CsvColumn<T>[]): CsvSection {
    return {
      title,
      headers: columns.map((column) => column.label),
      rows: rows.map((row) => columns.map((column) => column.value(row))),
    };
  }

  exportRows<T>(
    filename: string,
    rows: T[],
    columns: CsvColumn<T>[],
    title?: string,
  ): boolean {
    if (rows.length === 0 || columns.length === 0) {
      return false;
    }

    return this.exportSections(filename, [this.buildSection(title, rows, columns)]);
  }

  exportSections(filename: string, sections: CsvSection[]): boolean {
    const exportableSections = sections.filter(
      (section) => section.headers.length > 0 && section.rows.length > 0,
    );

    if (exportableSections.length === 0) {
      return false;
    }

    const lines: string[] = [];

    exportableSections.forEach((section, index) => {
      if (index > 0) {
        lines.push('', '');
      }

      if (section.title?.trim()) {
        lines.push(this.escapeCell(section.title));
      }

      lines.push(section.headers.map((header) => this.escapeCell(header)).join(','));

      for (const row of section.rows) {
        lines.push(row.map((value) => this.escapeCell(value)).join(','));
      }
    });

    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });

    const exportUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = exportUrl;
    anchor.download = this.sanitizeFilename(filename);
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(exportUrl);

    return true;
  }

  private escapeCell(value: CsvValue): string {
    if (value == null) {
      return '';
    }

    const normalizedValue =
      value instanceof Date
        ? value.toISOString()
        : typeof value === 'boolean'
          ? value
            ? 'Yes'
            : 'No'
          : String(value);

    const singleLineValue = normalizedValue.replace(/\r?\n|\r/g, ' ').trim();
    const escapedValue = singleLineValue.replace(/"/g, '""');

    return /[",]/.test(singleLineValue) ? `"${escapedValue}"` : escapedValue;
  }

  private sanitizeFilename(filename: string): string {
    const sanitizedFilename = filename
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    return sanitizedFilename.endsWith('.csv') ? sanitizedFilename : `${sanitizedFilename}.csv`;
  }
}
