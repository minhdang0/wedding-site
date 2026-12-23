/** Một mẫu thiệp cưới trong thư viện. Dữ liệu nằm ở public/data/templates.json */
export interface WeddingTemplate {
  /** Mã mẫu, trùng tên thư mục thiệp (vd: wek-xuan) */
  id: string;
  name: string;
  /** Mô tả ngắn hiển thị trên thẻ */
  tagline: string;
  description: string;
  /** Nhóm phong cách để lọc (vd: "Bốn mùa", "Cổ điển") */
  tags: string[];
  /** Màu chủ đạo, dùng để vẽ chấm màu trên thẻ */
  colors: string[];
  price: number;
  /** Lượt xem gốc (khi có backend sẽ lấy từ máy chủ) */
  views: number;
  badge?: 'Mới' | 'Bán chạy' | 'Cao cấp';
  /** Đường dẫn tới trang thiệp (index.html) */
  url: string;
  /** Ảnh cưới đại diện của mẫu */
  poster: string;
  /** Ảnh chụp màn cổng 390x693, hiện trên thẻ khi chưa rê chuột (thiếu thì dùng poster) */
  cover?: string;
  /** poster thu nhỏ (rộng 480px) cho tường ảnh trang chủ (thiếu thì dùng poster) */
  thumb?: string;
  preview: TemplatePreview;
  features: string[];
  /** Cấu hình trang chỉnh thiệp (/chinh-thiep/:id) */
  editor?: TemplateEditor;
}

/** Các phần chỉnh được trong trình chỉnh thiệp */
export type EditorSectionKey =
  | 'couple' | 'cover' | 'letter' | 'album' | 'event' | 'places'
  | 'countdown' | 'story' | 'gift' | 'thanks' | 'settings';

/** Mẫu thiệp nào có phần nào và nằm ở đâu (form chỉnh thì giống nhau ở mọi mẫu) */
export interface TemplateEditor {
  /**
   * Phần tử trong thiệp ứng với từng phần chỉnh: CSS selector, "top" = đầu thiệp,
   * "selector@n" = phần tử thứ n khớp selector, null = mẫu không có phần này (ẩn khỏi trình chỉnh)
   */
  sections: Partial<Record<EditorSectionKey, string | null>>;
  /** số ảnh tối đa thiệp thực sự hiển thị cho từng danh sách ảnh (thiếu = không giới hạn) */
  max?: Partial<Record<'cover' | 'album' | 'countdown', number>>;
  /** các ô thiệp này không hiển thị -> ẩn khỏi trang chỉnh: 'couple.address' | 'places.label' */
  hide?: string[];
  /**
   * Nội bộ: thiệp tự tính ngày cưới chính từ event.ceremonies (lễ muộn nhất) thì để event.date trống.
   * Form chỉnh thiệp vẫn giống hệt mọi mẫu.
   */
  dateFrom?: 'ceremonies';
}
/** Cách điều khiển thiệp khi xem trước trong thẻ */
export interface TemplatePreview {
  /** Phần tử cần bấm để mở cổng thiệp */
  openSelector: string;
  /** Thời gian chờ hiệu ứng mở cổng chạy xong rồi mới cuộn (ms) */
  openDelay: number;
  /** Tốc độ cuộn tự động (px/giây) */
  scrollSpeed?: number;
}
