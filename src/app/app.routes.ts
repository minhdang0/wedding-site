import { Routes } from '@angular/router';

/** Mỗi trang nạp riêng (lazy) để lần mở đầu nhẹ */
export const routes: Routes = [
  { path: '', title: 'Thiệp Hồng · Thiệp cưới online', loadComponent: () => import('./features/home/home').then((m) => m.Home) },
  {
    path: 'mau-thiep',
    children: [
      { path: '', title: 'Mẫu thiệp · Thiệp Hồng', loadComponent: () => import('./features/templates/template-list/template-list').then((m) => m.TemplateList) },
      { path: ':id', title: 'Chi tiết mẫu · Thiệp Hồng', loadComponent: () => import('./features/templates/template-detail/template-detail').then((m) => m.TemplateDetail) },
    ],
  },
  // link demo: thiệp toàn màn hình, không header/footer (xem app.ts)
  { path: 'demo/:id', loadComponent: () => import('./features/demo/demo').then((m) => m.Demo) },
  // trình chỉnh thiệp: trái chỉnh dữ liệu theo section, phải thiệp thật (xem app.ts: ẩn header/footer)
  { path: 'chinh-thiep', pathMatch: 'full', redirectTo: 'chinh-thiep/wek-xuan' },
  { path: 'chinh-thiep/:id', title: 'Chỉnh thiệp · Thiệp Hồng', loadComponent: () => import('./features/editor/editor').then((m) => m.Editor) },
  { path: 'dat-thiep', title: 'Đặt thiệp · Thiệp Hồng', loadComponent: () => import('./features/order/order').then((m) => m.Order) },
  { path: 'bang-gia', title: 'Bảng giá · Thiệp Hồng', loadComponent: () => import('./features/pricing/pricing').then((m) => m.Pricing) },
  { path: 'lien-he', title: 'Liên hệ · Thiệp Hồng', loadComponent: () => import('./features/contact/contact').then((m) => m.Contact) },
  { path: 'yeu-thich', title: 'Yêu thích · Thiệp Hồng', loadComponent: () => import('./features/favorites/favorites').then((m) => m.Favorites) },
  { path: '**', title: 'Không tìm thấy · Thiệp Hồng', loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound) },
];
