# HSK Focus Feed

**Chrome Extension – Facebook Focus Mode for Chinese Learning**

HSK Focus Feed là tiện ích mở rộng Manifest V3 dành cho Google Chrome và Microsoft Edge. Tiện ích tạo sidebar quản lý các nhóm Facebook và Fanpage người dùng muốn theo dõi khi học tiếng Trung.

## Trạng thái

- Phiên bản: 1.1.0 (bổ sung lọc bảng tin theo danh sách nguồn; cần kiểm thử DOM Facebook thực tế).
- Nền tảng mục tiêu: Windows 11 + Google Chrome; Microsoft Edge tương thích theo Manifest V3.
- Bản sửa tập trung vào nguyên tắc không ẩn nhầm nội dung học tập.

## Tính năng

- Công tắc ON/OFF trong Popup, lưu bằng `chrome.storage.local`.
- Thêm nguồn Facebook bằng tên, URL và loại nguồn (Nhóm/Fanpage).
- Xóa nguồn, tìm kiếm, lọc theo loại và đánh dấu yêu thích.
- Sidebar trong Facebook với các bộ lọc Tất cả, Nhóm, Fanpage và Yêu thích.
- Chỉ giữ lại bài đăng có nguồn được nhận diện khớp với URL nhóm/Fanpage đã lưu; bài không xác định được nguồn sẽ bị ẩn khi Focus bật.\n- Chọn nguồn trong Popup hoặc Sidebar để mở trang Facebook gốc trong tab mới.
- Sidebar đặt bên phải, có thể thu gọn; trên màn hình nhỏ chuyển xuống góc dưới.
- Khi OFF, Extension gỡ sidebar, các dấu ẩn do Extension thêm và MutationObserver. CSS khai báo tĩnh vẫn được trình duyệt nạp nhưng chỉ có hiệu lực khi thuộc tính Focus bật.

## Cài đặt thử nghiệm trên Windows 11

1. Tải repository bằng **Code → Download ZIP**, sau đó giải nén.
2. Mở Chrome và truy cập `chrome://extensions/`.
3. Bật **Developer mode**.
4. Chọn **Load unpacked**.
5. Chọn thư mục `hsk-focus-feed` (thư mục chứa `manifest.json`).
6. Mở hoặc tải lại Facebook.
7. Ghim HSK Focus Feed trên thanh công cụ Chrome để bật/tắt và quản lý nguồn.

Sau khi cập nhật mã nguồn, vào `chrome://extensions/`, nhấn **Reload** trên thẻ HSK Focus Feed rồi tải lại tab Facebook.

## Nguyên tắc quyền riêng tư và an toàn

- Chỉ khai báo quyền `storage` và host permissions cho `facebook.com` cùng `www.facebook.com`.
- CSS được khai báo trực tiếp trong `content_scripts`, không cần `web_accessible_resources` hay chèn thẻ stylesheet động; CSS chỉ có hiệu lực khi trạng thái Focus được bật.
- Đã bổ sung icon 16/48/128 px cho tiện ích và nút trên thanh công cụ.
- Không có máy chủ riêng, không gửi danh sách nguồn tới dịch vụ bên ngoài.
- Không tự động thu thập hàng loạt dữ liệu Facebook.
- Không sử dụng API Facebook không chính thức.
- Không thay thế thao tác gốc như thích, bình luận hoặc chia sẻ.
- URL nguồn chỉ chấp nhận HTTPS trên tên miền Facebook chính thức; từ chối link chuyển hướng `l.facebook.com`, `business.facebook.com`, credentials và port không chuẩn.

## Sửa bổ sung sau kiểm toán v1.0.3

- Khi Facebook thêm nội dung vào một section/region đã bị ẩn, bộ lọc đưa các section tổ tiên vào hàng đợi đánh giá lại. Nếu vùng đó đã chứa feed hoặc bài viết, dấu ẩn cũ được gỡ trước khi đánh giá lại.
- Section Stories/Reels phải có ít nhất 20 ký tự nội dung mới được xem là ứng viên ẩn; section chỉ có tiêu đề chờ hydrate sẽ được giữ nguyên.
- Popup bắt lỗi khi người dùng bấm mở nguồn sau khi extension context bị reload.
- GitHub Actions kiểm tra cú pháp cả `filter-rules.js` cùng các file JavaScript còn lại.

Các thay đổi này giữ nguyên version 1.0.3; chúng không thay thế việc kiểm thử DOM Facebook đã đăng nhập trên Chrome/Edge thực tế.

## Thay đổi sau kiểm toán

- Bộ lọc Sponsored/Suggested chỉ xét nhãn khớp chính xác trong vùng `header` ngữ nghĩa của từng bài viết. Nhãn nằm trong bình luận lồng nhau hoặc nội dung bài viết thông thường không được dùng để ẩn bài. Nếu Facebook không cung cấp cấu trúc header rõ ràng, bài viết được giữ nguyên.
- Bỏ cơ chế fallback quét các khối `div` chung chung trong feed vì có thể ẩn nhầm nội dung.
- Observer gom các node mới được thêm và chỉ xử lý phần DOM mới; không quét lại toàn bộ trang cho mọi thay đổi trong Sidebar.
- Stories/Reels hỗ trợ một số tiêu đề tiếng Việt/Anh, nhưng chỉ ẩn khi tìm được section/region nhỏ, rõ ràng; vùng feed lớn hoặc mơ hồ được giữ nguyên.
- Không còn ẩn mọi `div[role="complementary"]`. Chỉ đánh dấu các pagelet có tên RightRail/FeedRightRail rõ ràng.
- Dữ liệu nguồn được kiểm tra và chuẩn hóa khi đọc; phần tử hỏng, URL không hợp lệ và URL trùng được loại bỏ an toàn.
- Các thao tác ghi Popup được xếp hàng để giảm nguy cơ ghi đè thay đổi; lỗi lưu được hiển thị thay vì làm Popup dừng.
- Sidebar chuyển sang bên phải, có nút thu gọn và bố cục riêng cho màn hình nhỏ.

## Gia cố sau đợt kiểm toán độc lập (vẫn giữ v1.0.3)

- MutationObserver theo dõi thay đổi text node và đánh giá lại bài viết/DOM cục bộ thay vì đưa mọi section/region tổ tiên vào hàng đợi; section ẩn có mutation bên trong được mở ra an toàn trước khi xử lý nội dung mới.
- Hàng đợi mutation có giới hạn để tránh tích lũy quá nhiều node khi tab nền bị trì hoãn requestAnimationFrame; lỗi trong callback được bắt và ghi log.
- Khi Facebook chuyển trang SPA, Sidebar được dựng lại nhưng bộ lọc Nhóm/Fanpage đã chọn được giữ nguyên.
- Trạng thái ẩn của section/rail được cập nhật theo sai khác, tránh gỡ rồi áp lại toàn bộ dấu ẩn ở mỗi batch mutation.
- Sidebar dùng z-index thấp hơn các lớp popover/dialog của Facebook, giới hạn chiều rộng/chiều cao và tính cả padding/border trong kích thước.
- Popup chờ Promise tạo tab và hiển thị thông báo nếu Chrome từ chối thao tác.

Các thay đổi trên được kiểm tra bằng GitHub Actions. Chúng chưa thay thế kiểm thử trên tài khoản Facebook đã đăng nhập và Chrome/Edge Windows 11 thực tế. Bộ nhận diện quảng cáo lồng sâu vẫn ưu tiên tránh ẩn nhầm bài học, nên có thể bỏ sót một số quảng cáo.

## Lọc bảng tin theo nguồn (v1.1.0)\n\nKhi Focus bật, tiện ích chỉ cho hiển thị bài đăng mà có liên kết nguồn trong vùng tiêu đề/nhận diện tác giả khớp với URL nhóm hoặc Fanpage đã lưu. Bài đăng không xác định được nguồn sẽ bị ẩn theo nguyên tắc allowlist. Facebook có thể thay đổi DOM hoặc không cung cấp liên kết nguồn rõ ràng; vì vậy một số bài từ nguồn đã chọn có thể bị ẩn nhầm. Cần kiểm thử trên feed thực tế và điều chỉnh bộ nhận diện theo DOM Facebook hiện hành.\n\n## Giới hạn quan trọng

Facebook thường xuyên thay đổi DOM, ngôn ngữ và nhãn giao diện. Bộ lọc Sponsored/Suggested ưu tiên tránh ẩn nhầm hơn là cố gắng nhận diện mọi bài quảng cáo. Vì vậy một số bài quảng cáo có thể không bị ẩn nếu Facebook không cung cấp nhãn/header rõ ràng.

Nhận diện Stories/Reels và RightRail vẫn phụ thuộc cấu trúc Facebook. Stories/Reels chỉ bị ẩn khi nhãn khớp chính xác và vùng chứa đáp ứng đồng thời các giới hạn cấu trúc nhỏ; nếu có bài viết, feed, quá nhiều phần tử hoặc nội dung quá dài, tiện ích giữ nguyên vùng đó. Chưa có kiểm thử với feed Facebook đã đăng nhập trên máy Windows 11 của người dùng; cần kiểm tra thủ công trước khi sử dụng thường xuyên.

Chế độ OFF chỉ khôi phục thay đổi do Extension thực hiện; CSS tĩnh vẫn được nạp nhưng không có hiệu lực nếu thuộc tính Focus đã tắt. Khi vô hiệu hóa hoặc gỡ Extension, hãy tải lại tab Facebook để loại bỏ content script còn tồn tại trong tài liệu hiện tại.

## Kiểm thử

GitHub Actions tự động kiểm tra cú pháp JavaScript, manifest và các bài kiểm thử hồi quy khi có Pull Request hoặc push lên nhánh chính/nhánh sửa lỗi.


Chạy toàn bộ kiểm thử hồi quy bằng Node.js 22 trở lên:

```bash
node --check shared.js
node --check filter-rules.js
node --check content.js
node --check popup.js
node --test tests/*.test.js
```

Kiểm thử thủ công sau khi cài:
- Bật/tắt Focus nhiều lần và tải lại trang.
- Thêm/xóa/tìm kiếm/yêu thích nguồn; thử dữ liệu cũ hoặc bị lỗi.
- Kiểm tra bài viết thường, bình luận có từ “Sponsored”, và bài quảng cáo.
- Kiểm tra Stories/Reels; chỉ vùng có tiêu đề rõ ràng, nhỏ và không chứa bài viết/feed mới được ẩn. Nhãn chung như “Tin” hoặc “Video ngắn” không được dùng để suy đoán.
- Kiểm tra Sidebar và Popup đều mở nguồn trong tab mới.
- Sau khi tắt/gỡ Extension, tải lại tab Facebook để xóa content script đã chạy trong phiên cũ.
- Kiểm tra chuyển trang Facebook (SPA), thao tác like/bình luận/chia sẻ và độ rộng màn hình.

## Phiên bản

- Project: HSK Focus Feed
- Version: 1.1.4
- Platform: Chrome / Microsoft Edge
- Initial target: Windows 11


## Bản 1.1.4 — sửa nhận diện bài đăng theo nguồn

- Bổ sung nhận diện bài viết qua `role="article"`, các FeedUnit pagelet và marker feed story thường gặp.
- Ưu tiên khối FeedUnit ngoài cùng khi Facebook lồng các phần tử bài viết.
- So khớp nguồn bằng URL chuẩn hóa; bổ sung đối chiếu nhãn liên kết nguồn chính xác khi Facebook dùng profile URL thay cho vanity URL.
- Sidebar hiển thị số bài đã nhận diện và số bài được giữ lại để hỗ trợ chẩn đoán.
- Tăng version lên 1.1.4 để phân biệt bản thử nghiệm này với 1.1.0.

**Lưu ý:** bản này cần kiểm thử trên Facebook đã đăng nhập. Nếu Sidebar báo “Chưa nhận diện được khung bài đăng Facebook”, cấu trúc feed trên tài khoản đó chưa được bộ chọn hiện tại nhận ra. Nếu số bài nhận diện lớn hơn 0 nhưng giữ lại 0, cần xem HTML của một bài đăng để hoàn thiện quy tắc xác định nguồn.
