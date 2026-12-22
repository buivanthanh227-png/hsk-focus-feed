HSK Focus Feed

Chrome Extension – Facebook Focus Mode for Chinese Learning

HSK Focus Feed là tiện ích mở rộng dành cho Google Chrome và Microsoft Edge, giúp người dùng tập trung vào việc học tiếng Trung thông qua các nhóm Facebook và Fanpage đã lựa chọn.

Tiện ích cho phép chuyển đổi Facebook giữa hai trạng thái:

* OFF: Facebook hoạt động với giao diện mặc định.
* ON: Kích hoạt giao diện Focus, hiển thị danh sách nhóm và Fanpage đã lưu, đồng thời hạn chế một số nội dung gây mất tập trung.

1. Mục tiêu

Tạo một không gian sử dụng Facebook tập trung hơn vào các cộng đồng học tiếng Trung mà người dùng quan tâm.

Không xây dựng mạng xã hội riêng, không sao chép bảng tin Facebook và không thay thế các chức năng gốc của Facebook.

2. Tính năng dự kiến – V1.0

* Công tắc ON/OFF ngay trên thanh công cụ Chrome.
* Sidebar hiển thị danh sách nhóm và Fanpage đã lưu.
* Thêm và xóa nguồn Facebook trực tiếp trong Popup.
* Phân loại nguồn: Nhóm và Fanpage.
* Tìm kiếm nguồn đã lưu.
* Đánh dấu nguồn yêu thích.
* Ẩn một số thành phần gây mất tập trung khi bật Focus.
* Lưu danh sách nguồn và trạng thái bằng chrome.storage.local.
* Khôi phục giao diện Facebook khi tắt Focus.

3. Công nghệ

* Chrome Extension Manifest V3.
* JavaScript.
* HTML5.
* CSS3.
* Chrome Storage API.

Không yêu cầu backend hoặc máy chủ riêng.

4. Cấu trúc dự án

hsk-focus-feed/
├── manifest.json
├── popup.html
├── popup.js
├── content.js
├── styles.css
└── README.md

5. Cài đặt thử nghiệm

Dự kiến cài đặt trên Windows 11:

1. Mở Google Chrome.
2. Truy cập chrome://extensions/.
3. Bật Developer mode.
4. Chọn Load unpacked.
5. Chọn thư mục chứa mã nguồn HSK Focus Feed.
6. Mở Facebook và thử bật/tắt tiện ích.

6. Nguyên tắc phát triển

1. Không làm thay đổi chức năng gốc của Facebook.
2. Khi OFF, giao diện Facebook phải được khôi phục.
3. Chỉ hoạt động trên các trang Facebook.
4. Không tự động thu thập dữ liệu hàng loạt.
5. Không sử dụng API Facebook không chính thức.
6. Ưu tiên mã nguồn gọn nhẹ, dễ kiểm tra và bảo trì.
7. Chỉ bổ sung tính năng khi thực sự cần thiết.

7. Giới hạn

Facebook thường xuyên thay đổi cấu trúc giao diện. Vì vậy, khả năng nhận diện và ẩn quảng cáo, bài viết đề xuất, Stories và Reels cần được kiểm thử thực tế.

Tiện ích không cam kết loại bỏ hoàn toàn mọi nội dung quảng cáo hoặc đề xuất.

8. Phiên bản

* Project: HSK Focus Feed
* Current version: 1.0.0
* Status: Initial MVP Development
* Platform: Chrome / Microsoft Edge
* Operating system for initial testing: Windows 11
