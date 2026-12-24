// Định dạng kịch bản dùng chung cho trang soạn và máy chủ
const FMT=`YÊU CẦU ĐẦU RA: Chỉ trả về DUY NHẤT một đối tượng JSON hợp lệ, không Markdown, không bọc JSON trong khối mã và không giải thích bên ngoài JSON. Không bỏ sót nội dung truyện quan trọng. Không tự ý thay đổi tên, quan hệ, tính cách, sự kiện hoặc kết cục đã có trong truyện nguồn. Được sáng tạo các nhánh lựa chọn hợp lý nhưng phải nhất quán với truyện.

MỤC TIÊU: Chuyển truyện thành kịch bản tương tác tiếng Việt có nhánh lựa chọn. Đồng thời tự thiết kế cơ chế trò chơi phù hợp, nhưng không nhồi chỉ số nếu truyện không cần. Hãy tự quyết định:
- Chỉ số người chơi cần có; mỗi chỉ số có mã không dấu camelCase, tên tiếng Việt, macDinh, min, max, an (true nếu là chỉ số ẩn, false nếu hiển thị), vaLyDo (giải thích ngắn mục đích của chỉ số).
- Điều kiện lựa chọn dk; hiệu ứng hieuUng làm tăng (+), giảm (-) hoặc gán (=) chỉ số.
- Kết thúc ẩn: đánh dấu ketThucAn=true và đặt dkKetThuc có ít nhất một điều kiện.
- Không cần chỉ số ẩn nếu không tạo thêm giá trị cho trải nghiệm. Chỉ số ẩn không được nhắc trực tiếp trong lời thoại hoặc giao diện người chơi.
- Các điều kiện phải có khả năng đạt được qua những lựa chọn trước đó; không tạo điều kiện bất khả thi hoặc nhánh cụt ngoài ý muốn.
- Mọi den phải trỏ tới một cảnh tồn tại. Cảnh kết thúc thông thường không có lựa chọn. Cảnh kết thúc ẩn cũng không có lựa chọn đi tiếp.

CẤU TRÚC JSON BẮT BUỘC:
{
  "format": "readpen-interactive-v2",
  "ten": "Tên truyện",
  "boiCanh": "Bối cảnh mở đầu ngắn",
  "nv": [{"ten":"Lan","bo":"nu1"}],
  "chiSo": [{"ma":"linhCam","ten":"Linh cảm","macDinh":50,"min":0,"max":100,"an":false,"vaLyDo":"Giúp nhận ra manh mối."}],
  "canh": [{
    "id":"c1",
    "tin":[{"ai":"Lời kể","st":"thuong","nd":"Nội dung"}],
    "chon":[{"nd":"Lựa chọn","den":"c2","dk":[{"chiSo":"linhCam","phep":">=","giaTri":60}],"hieuUng":[{"chiSo":"linhCam","phep":"+","giaTri":10}]}],
    "ketThucAn":false,
    "dkKetThuc":[]
  }]
}

QUY TẮC DỮ LIỆU:
- nv.bo chỉ dùng: nu1, nu2, nu3, nam1, nam2, nam3, rieng. Nếu không có ảnh riêng thì chọn nu1/nam1 phù hợp.
- tin.ai là tên nhân vật đã khai báo trong nv, hoặc "Lời kể", hoặc "Bạn". tin.st chỉ dùng: thuong, vui, buon, gian, ngac.
- Mỗi cảnh có id duy nhất dạng c1, c2...; tin là mảng lời kể/lời thoại; chon là mảng lựa chọn.
- dk và dkKetThuc dùng phep: >=, >, <=, <, ==. Mỗi điều kiện phải tham chiếu đúng mã trong chiSo.
- hieuUng dùng phep: +, -, =. Mỗi hiệu ứng phải tham chiếu đúng mã trong chiSo.
- Nếu không có điều kiện hoặc hiệu ứng, dùng mảng rỗng []. Nếu không dùng chỉ số, chiSo là [].
- Mỗi chỉ số có macDinh nằm trong khoảng min..max; min mặc định 0, max mặc định 100. Mã chỉ số không trùng nhau.
- Cảnh đầu tiên không được là kết thúc ẩn. Kết thúc ẩn phải có dkKetThuc không rỗng và không có chon.
- Viết 6–10 cảnh nếu độ dài truyện cho phép; có ít nhất 2 kết thúc khác nhau nếu phù hợp. Không kéo dài hoặc bịa tình tiết vô lý chỉ để đủ số cảnh.
- Chỉ xuất JSON đúng cấu trúc trên. Trước khi trả lời, tự kiểm tra JSON hợp lệ, mã cảnh, mã chỉ số, điều kiện, hiệu ứng và các đích den.`;
if (typeof module !== 'undefined') module.exports = FMT;
