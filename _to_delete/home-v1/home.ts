import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemplateService } from '../../core/services/template.service';
import { TemplateCard } from '../../shared/components/template-card/template-card';
import { SectionTitle } from '../../shared/components/section-title/section-title';

@Component({
  selector: 'app-home',
  imports: [RouterLink, TemplateCard, SectionTitle],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly store = inject(TemplateService);
  protected readonly featured = computed(() => this.store.templates().slice(0, 4));
  protected readonly heroPosters = computed(() => this.store.templates().slice(0, 3).map((t) => t.poster));

  protected readonly steps = [
    { no: '01', title: 'Chọn mẫu', text: 'Rê chuột xem thử từng mẫu, chọn mẫu hợp với hai bạn.' },
    { no: '02', title: 'Gửi thông tin', text: 'Tên, ngày giờ, địa điểm, ảnh cưới và tài khoản mừng cưới.' },
    { no: '03', title: 'Nhận link thiệp', text: 'Gửi link qua Zalo, Messenger. Mỗi khách có thể có link mang tên riêng.' },
  ];

  protected readonly features = [
    { icon: '🎵', title: 'Nhạc nền', text: 'Bài hát của hai bạn phát khi khách mở thiệp.' },
    { icon: '📷', title: 'Album ảnh', text: 'Album ảnh cưới xem ngay trên điện thoại.' },
    { icon: '⏳', title: 'Đếm ngược', text: 'Đồng hồ đếm ngược tới ngày chung đôi.' },
    { icon: '📍', title: 'Bản đồ', text: 'Một chạm mở Google Maps tới nơi tổ chức.' },
    { icon: '💌', title: 'Lời chúc & xác nhận', text: 'Khách gửi lời chúc và báo có tham dự hay không.' },
    { icon: '🎁', title: 'Mừng cưới QR', text: 'Mã QR, số tài khoản và nút sao chép.' },
  ];
}
