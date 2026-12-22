import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FavoriteService } from '../../services/favorite.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  protected readonly favorites = inject(FavoriteService);
  protected readonly menuOpen = signal(false);

  protected readonly links = [
    { path: '/', label: 'Trang chủ', exact: true },
    { path: '/mau-thiep', label: 'Mẫu thiệp', exact: false },
    { path: '/bang-gia', label: 'Bảng giá', exact: false },
    { path: '/lien-he', label: 'Liên hệ', exact: false },
  ];
}
