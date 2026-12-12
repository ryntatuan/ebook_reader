import type { Book } from '../types/book'

export const DEMO_BOOK: Book = {
  id: 'demo-book-it-bapm-2026',
  title: 'Hành Trình Khám Phá Hệ Thống (Demo)',
  author: 'Excel Reader Demo',
  format: 'epub',
  fileName: 'Demo_Truyen_Mau.epub',
  addedAt: 1700000000000,
  totalParagraphs: 19,
  chapters: [
    {
      id: 'ch-0',
      index: 0,
      title: 'Chương 1: Buổi sáng ở tầng 14',
      disguisedTitle: 'Sprint_01',
      paragraphs: [
        'Chương 1: Buổi sáng ở tầng 14',
        'Chín giờ sáng thứ Hai, ánh nắng mùa đông xuyên qua lớp kính cường lực của tòa nhà văn phòng, hắt lên màn hình laptop những vệt sáng nhạt. Tiếng gõ bàn phím lách cách hòa cùng âm thanh máy pha cà phê từ khu pantry tạo nên bản giao hưởng quen thuộc của dân công sở.',
        'Minh mở chiếc cốc giữ nhiệt, nhấp một ngụm cà phê đen không đường. Trước mặt cậu là ba cuộc họp review backlog kéo dài từ mười giờ cho đến tận trưa, chưa kể file đặc tả nghiệp vụ dài bốn mươi trang vẫn đang chờ cập nhật.',
        '“Lại thêm một ngày chạy đua với deadline,” cậu khẽ thở dài, tay lướt nhanh qua danh sách công việc trong ngày. Nhưng ít ai biết rằng, ẩn sau giao diện bảng tính dày đặc mã yêu cầu và số liệu kia là cuốn tiểu thuyết cậu đã đọc dở từ tối qua.',
        'Mỗi khi sếp đi ngang qua, chỉ cần một thao tác bấm phím Esc nhẹ nhàng, toàn bộ màn hình lập tức biến thành bảng tổng hợp KPI và tiến độ dự án quý IV chuẩn chỉnh đến từng con số.',
        'Cậu bật chế độ Formula Bar trên thanh công cụ: toàn bộ cột mô tả bỗng hóa thành những công thức VLOOKUP và mã tài liệu kỹ thuật khô khan, còn câu chữ thực sự của truyện chỉ hiển thị gọn ghẽ ngay trên thanh fx phía trên.',
        'Mẹo nhỏ ấy giúp cậu vừa giải tỏa căng thẳng trong những khoảng nghỉ ngắn giữa các buổi họp, vừa giữ được sự tập trung và phong thái chuyên nghiệp tuyệt đối tại bàn làm việc.',
      ],
    },
    {
      id: 'ch-1',
      index: 1,
      title: 'Chương 2: Dữ liệu ẩn giấu',
      disguisedTitle: 'Sprint_02',
      paragraphs: [
        'Chương 2: Dữ liệu ẩn giấu',
        'Khi mở một file EPUB hoặc AZW3 bất kỳ vào ứng dụng, toàn bộ dữ liệu được xử lý hoàn toàn cục bộ ngay trên trình duyệt của máy tính, không gửi bất kỳ gói tin nào ra máy chủ bên ngoài.',
        'Mỗi chương truyện được chuyển đổi thành một Sheet riêng biệt ở thanh tab phía dưới. Bạn có thể chuyển đổi tên tab từ tên chương gốc sang tên công việc như Sprint_01, Sprint_02 chỉ bằng một cú nhấp chuột trên thẻ View.',
        'Nếu cần mang theo để đọc ngoại tuyến ngay trong Microsoft Excel bản desktop, tính năng Xuất file .xlsx sẽ đóng gói toàn bộ các chương thành một sổ làm việc hoàn chỉnh, kèm theo trang Executive Summary ở đầu file và đầy đủ định dạng bảng biểu.',
        'Nhờ vậy, dù bạn sử dụng chế độ Table Mode với các cột Req ID, Module, Priority hay chuyển sang UAT Defects, RAID Log, giao diện vẫn giữ nguyên sự quen thuộc của môi trường làm việc IT BA/PM hàng ngày.',
        'Bạn có thể dùng phím mũi tên Lên và Xuống để di chuyển từng đoạn văn như đang rà soát từng dòng dữ liệu, hoặc dùng tổ hợp Alt + Mũi tên Trái/Phải để chuyển nhanh qua lại giữa các chương.',
        'Mọi vị trí bạn đang đọc dở đều được tự động lưu lại vào IndexedDB, để sáng hôm sau chỉ cần mở lại là con trỏ đã đứng sẵn ở đúng ô bạn vừa dừng.',
      ],
    },
    {
      id: 'ch-2',
      index: 2,
      title: 'Chương 3: Mẹo sử dụng nhanh',
      disguisedTitle: 'Sprint_03',
      paragraphs: [
        'Chương 3: Mẹo sử dụng nhanh',
        'Phím Esc: Bật hoặc tắt nhanh Boss Key để chuyển tức thì sang bảng báo cáo Executive_Summary.',
        'Chế độ hiển thị (Ribbon -> Home): Chọn Table để đọc thoải mái với các cột ngụy trang, chọn Formula (fx) để ẩn hoàn toàn chữ truyện khỏi lưới bảng tính, hoặc chọn Clean khi bạn muốn một cột văn bản rộng rãi.',
        'Mẫu ngụy trang IT BA/PM (Ribbon -> Home): Chuyển linh hoạt giữa Requirements Traceability, UAT Test & Defects và RAID & Risk Log tùy theo tài liệu bạn thường mở.',
        'Nhấn Ctrl + O để mở Thư viện sách và kéo thả file .epub hoặc .azw3 không DRM của bạn vào. Nhấn Ctrl + E để xuất ra file .xlsx thật mở bằng Microsoft Excel.',
        'Chúc bạn có những phút giây thư giãn nhẹ nhàng và hiệu quả!',
      ],
    },
  ],
}
