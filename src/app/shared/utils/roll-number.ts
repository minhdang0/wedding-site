/** số ô trong một cột: hai vòng 0–9 để chữ số nào cũng lăn ít nhất một vòng */
const CELLS = 20;
const format = new Intl.NumberFormat('vi-VN');

/**
 * Số chạy kiểu đồng hồ: dựng sẵn các cột 0–9 rồi trượt bằng transform (Web Animations).
 * Trình duyệt chạy hiệu ứng trên GPU, không đổi chữ và không tính lại bố cục mỗi khung hình
 * nên vẫn mượt khi luồng chính đang bận.
 * Trả về hàm bắt đầu chạy; trước khi gọi, số đứng ở 0.
 */
export function prepareRollNumber(el: HTMLElement, value: number): (delay?: number) => void {
  const text = format.format(Math.round(value));
  const root = document.createElement('span');
  root.className = 'roll';
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', text);
  const strips: { node: HTMLElement; to: string }[] = [];

  for (const ch of text) {
    const cell = document.createElement('span');
    cell.setAttribute('aria-hidden', 'true');
    if (/\d/.test(ch)) {
      cell.className = 'roll-d';
      const strip = document.createElement('span');
      strip.innerHTML = Array.from({ length: CELLS }, (_, i) => `<b>${i % 10}</b>`).join('');
      cell.innerHTML = '<i>0</i>';
      cell.append(strip);
      strips.push({ node: strip, to: `translateY(${(-(10 + Number(ch)) / CELLS) * 100}%)` });
    } else cell.textContent = ch;
    root.append(cell);
  }
  el.replaceChildren(root);

  return (delay = 0) =>
    strips.forEach(({ node, to }, i) => {
      node.style.transform = to;
      node.animate([{ transform: 'translateY(0)' }, { transform: to }], {
        duration: 1500 + i * 160,
        delay,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'backwards',
      });
    });
}
