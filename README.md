# HSK Focus Feed

**Chrome Extension – Facebook Focus Mode for Chinese Learning**

HSK Focus Feed là tiện ích mở rộng Manifest V3 dành cho Google Chrome và Microsoft Edge. Tiện ích tạo một sidebar quản lý các nhóm Facebook và Fanpage người dùng muốn theo dõi khi học tiếng Trung.

## Trạng thái

- Phiên bản: 1.0.0 (MVP thử nghiệm)
- Nền tảng thử nghiệm đầu tiên: Windows 11 + Google Chrome
- Trạng thái: Đã có mã nguồn ban đầu; chưa được kiểm thử trên máy Facebook thực tế của người dùng.

## Tính năng hiện có

- Công tắc ON/OFF trong Popup, lưu bằng `chrome.storage.local`.
- Thêm nguồn Facebook bằng tên, URL và loại nguồn (Nhóm/Fanpage).
- Xóa nguồn, tìm kiếm, lọc theo loại và đánh dấu yêu thích.
- Sidebar trong Facebook với các bộ lọc Tất cả, Nhóm, Fanpage và Yêu thích.
- Chọn một nguồn để mở trang Facebook gốc trong tab hiện tại.
- Khi OFF, Extension gỡ sidebar, stylesheet được nạp động, các dấu ẩn do Extension thêm và MutationObserver.

## Cấu trúc

```text
hsk-focus-feed/
├── manifest.json
├── popup.html
├── popup.js
├── content.js
├── styles.css
└── README.md
```

## Cài đặt thử nghiệm trên Windows 11

1. Tải repository về máy bằng **Code → Download ZIP**, sau đó giải nén.
2. Mở Chrome và truy cập `chrome://extensions/`.
3. Bật **Developer mode**.
4. Chọn **Load unpacked**.
5. Chọn thư mục `hsk-focus-feed` đã giải nén (thư mục có file `manifest.json`).
6. Mở hoặc tải lại Facebook.
7. Ghim HSK Focus Feed trên thanh công cụ Chrome để bật/tắt và quản lý nguồn.

Sau khi cập nhật code từ GitHub, vào `chrome://extensions/`, nhấn nút **Reload** trên thẻ HSK Focus Feed và tải lại tab Facebook.

## Nguyên tắc quyền riêng tư và an toàn

- Chỉ khai báo quyền lưu trữ `storage` và quyền host trên Facebook HTTPS.
- Không có máy chủ riêng, không gửi danh sách nguồn tới dịch vụ bên ngoài.
- Không tự động thu thập hàng loạt dữ liệu Facebook.
- Không sử dụng API Facebook không chính thức.
- Không thay thế thao tác gốc như thích, bình luận hoặc chia sẻ.
- URL nguồn chỉ chấp nhận HTTPS trên `facebook.com` hoặc subdomain hợp lệ.

## Giới hạn cần biết

Facebook thường xuyên thay đổi cấu trúc giao diện. Bộ nhận diện Sponsored/Suggested hiện chỉ ẩn bài khi tìm thấy nhãn văn bản khớp chính xác trong vùng nội dung bài viết để giảm nguy cơ ẩn nhầm. Stories/Reels chỉ được ẩn khi có tiêu đề khu vực nhận diện rõ ràng. Cột phụ có vai trò `complementary` được ẩn khi Focus bật.

Các selector này chưa thể bảo đảm nhận diện đầy đủ trên mọi phiên bản giao diện Facebook. Nếu không nhận diện được một thành phần, tiện ích sẽ để nguyên thay vì đoán và ẩn nội dung không chắc chắn.

Chế độ OFF chỉ khôi phục các thay đổi do Extension thực hiện; không thể hoàn tác những thay đổi giao diện độc lập do chính Facebook thực hiện trong lúc trang đang mở.

## Kiểm thử

Chưa tuyên bố đạt kiểm thử thực tế trên Chrome/Edge. Cần kiểm tra tối thiểu:

- Bật/tắt Focus nhiều lần và tải lại trang.
- Thêm/xóa/tìm kiếm/yêu thích nguồn.
- Kiểm tra dữ liệu vẫn còn sau khi đóng/mở trình duyệt.
- Kiểm tra chuyển trang Facebook (SPA) và mở nguồn đã lưu.
- Xác nhận bài viết bình thường, like, bình luận và chia sẻ vẫn hoạt động.
- Kiểm tra giao diện ở độ rộng màn hình phổ biến.

## Phiên bản

- Project: HSK Focus Feed
- Version: 1.0.0
- Platform: Chrome / Microsoft Edge
- Initial test environment: Windows 11
