# Thực hành TDD — Chỉ hủy được lịch chưa bắt đầu (`demo-dat-phong`)

Bài thực hành áp dụng **TDD (Test-Driven Development)** trên starter kit đặt/hủy phòng (`node:http` + `node:test`, không cần cài thêm package). Nghiệp vụ bám sát **3 tiêu chí hủy lịch trên lớp**, kết hợp kiểm tra biên & trạng thái theo 2 lô **Red → Green → Refactor**.

## Yêu cầu & cách chạy

- **Node.js >= 18** (đã kiểm chứng trên Node `v24.16.0`).
- Chạy toàn bộ test:

```bash
npm test
```

- Kết quả hiện tại: **11/11 test pass, 0 fail**.

## Cấu trúc dự án

```text
.
├── SPEC.md                          # Đặc tả nghiệp vụ gốc (spec-to-test)
├── package.json                     # Cấu hình ESM & lệnh npm test (giữ nguyên)
├── src/
│   └── app.js                       # HTTP server + logic đặt/hủy lịch
└── tests/
    ├── helper.js                    # Server cô lập & đồng hồ now có thể thay đổi (setNow)
    ├── booking.test.js              # 2 test gốc của starter kit (giữ nguyên)
    ├── cancel.test.js               # Lô 1: 3 tiêu chí hủy lịch cốt lõi (C1–C3)
    └── cancel-edge-cases.test.js    # Lô 2: biên qua ngày, hủy lặp, 404, đồng hồ động & đặt lại (C4–C6)
```

---

## Đối chiếu bài làm với 5 chủ đề trên lớp

### Nhóm 1 — TDD là gì? Test là cảm biến, `spec-to-test`

Quy tắc được viết thành đặc tả rõ ràng trước khi code trong [`SPEC.md`](./SPEC.md) và ánh xạ trực tiếp sang test:

| Mã spec | Nội dung | File kiểm thử |
| --- | --- | --- |
| `B0.1`–`B0.2` | Đặt chồng giờ bị `409`, hai lịch liền kề được `201` (gốc) | [`tests/booking.test.js`](./tests/booking.test.js) |
| `C1`–`C3` | Hủy lịch chưa bắt đầu (`200`), đã qua / đang diễn ra / đúng giờ bắt đầu (`409`) | [`tests/cancel.test.js`](./tests/cancel.test.js) |
| `C4`–`C6` | Biên qua ngày, hủy lặp (`409`), `id` không tồn tại (`404`), đồng hồ `now` động & đặt lại slot đã hủy | [`tests/cancel-edge-cases.test.js`](./tests/cancel-edge-cases.test.js) |

### Nhóm 2 — Chu trình `Red → Green → Refactor`

Cả 2 lô đều thực hiện đầy đủ 3 pha trước khi hoàn thiện:

- **Lô 1 (`C1`–`C3`)**:
  - **Red**: Viết 4 test cho 3 tiêu chí hủy lịch → `3 pass / 3 fail` (các case đã qua, đang diễn ra, đúng giờ bắt đầu trả `200` thay vì `409`).
  - **Green**: Thêm điều kiện kiểm tra `${booking.date}T${booking.start} <= now()` → `6/6 pass`.
  - **Refactor**: Tách hàm thuần `hasNotStarted(booking, currentTime)` → `6/6 pass`.
- **Lô 2 (`C4`–`C6`)**:
  - **Red**: Bổ sung `setNow` và 5 test biên qua ngày, hủy lặp, `404`, đồng hồ `now` động & đặt lại slot → `10 pass / 1 fail` (hủy lặp trả `200` thay vì `409`).
  - **Green**: Chặn hủy lại lịch đã `'Đã hủy'` → `11/11 pass`.
  - **Refactor**: Chuẩn hóa hằng số `BOOKING_STATUS`, tách `hasConflict` & `cancelBooking` → `11/11 pass`.

### Nhóm 3 — Lỗi test thường gặp của Agent & cách phòng tránh

1. **Assertion lỏng (chỉ check HTTP status, không check dữ liệu)**: Mọi test đều kiểm tra thêm `app.list()` để xác nhận trạng thái vẫn giữ nguyên `'Đã đặt'` hoặc `'Đã hủy'`.
2. **Phụ thuộc giờ hệ thống (`Date.now()` / `new Date()`)**: Mọi test đều tiêm đồng hồ qua `startApp(t, now)` và đổi thời điểm bằng `app.setNow(...)`.
3. **Bỏ sót giá trị biên**: Phủ trực tiếp biên `start === now` (`10:00` vs `10:00` → `409`), `start === now + 1 phút` (`10:01` → `200`), và biên qua ngày (`23:59` ↔ `00:00`).
4. **Test gắn chặt nội bộ / mock quá đà**: Toàn bộ test gọi HTTP API thật của server cô lập (`server.listen(0)`), nên khi refactor `src/app.js` không cần sửa bất kỳ dòng test nào.
5. **Sửa test cho pass**: 2 test gốc trong `tests/booking.test.js` và `package.json` được giữ nguyên từ commit baseline.

### Nhóm 4 — Thực thi theo lô

- **Lô 1**: Tập trung đúng 3 tiêu chí hủy lịch cốt lõi (`C1`–`C3`) để hoàn thành và kiểm chứng nhanh vòng lặp TDD đầu tiên.
- **Lô 2**: Mở rộng kiểm thử các trường hợp biên & trạng thái liên quan (`C4`–`C6`: qua ngày, hủy lặp, `404`, đồng hồ `now` động, đặt lại khung giờ đã hủy).

### Nhóm 5 — Demo TDD với Agent & kiểm chứng nhanh

```bash
# Kiểm tra toàn bộ 11 test
npm test

# Xem lịch sử commit gọn (baseline starter kit + bài hoàn thiện)
git log --oneline --reverse
```
