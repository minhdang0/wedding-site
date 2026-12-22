import { Pipe, PipeTransform } from '@angular/core';

/** 399000 -> "399.000đ" */
@Pipe({ name: 'vnd' })
export class VndPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value == null) return '';
    return value.toLocaleString('vi-VN') + 'đ';
  }
}
