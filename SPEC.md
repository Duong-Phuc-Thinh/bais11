# Đặc tả nghiệp vụ — Quy tắc hủy lịch chưa bắt đầu (`demo-dat-phong`)

Tài liệu này là nguồn sự thật duy nhất để chuyển đặc tả thành test (**spec-to-test**, Nhóm 1) và thực thi TDD theo từng lô (**Red → Green → Refactor**, Nhóm 2 & Nhóm 4).

## Quy ước chung

- Đồng hồ `now` được tiêm vào `createApp({ now })`, trả về chuỗi thời điểm hiện tại theo định dạng `YYYY-MM-DDTHH:MM` (không dùng giờ hệ thống `Date.now()` / `new Date()`).
- Kiểm thử thực hiện qua HTTP API (`POST /bookings`, `GET /bookings`, `POST /bookings/:id/cancel`).
- Khi yêu cầu hủy bị từ chối (`404`, `409`), trạng thái lịch trong hệ thống **không được thay đổi**.

## Quy tắc gốc (Starter Kit)

| Mã | Quy tắc | Kết quả mong đợi |
| --- | --- | --- |
| `B0.1` | Đặt chồng giờ cùng phòng, cùng ngày với lịch đang `'Đã đặt'` | `409 Conflict`, lịch cũ còn nguyên |
| `B0.2` | Hai lịch liền kề nhau (vd `09:00–10:00` và `10:00–11:00`) | `201 Created` cho cả hai |

---

## Lô 1 — Quy tắc hủy lịch cốt lõi (3 tiêu chí demo trên lớp)

Quy tắc: **Chỉ hủy được lịch chưa bắt đầu** (`${date}T${start} > now()`).

| Mã | Tiêu chí | Ví dụ (`now = 2030-01-15T10:00`) | Mã HTTP & Trạng thái |
| --- | --- | --- | --- |
| `C1` | **Tiêu chí 1**: Hủy lịch chưa bắt đầu | Hủy lịch `2030-01-15 10:01–11:00` | `200`, `status: 'Đã hủy'` |
| `C2` | **Tiêu chí 2**: Hủy lịch đã qua hoặc đang diễn ra | Hủy lịch `08:00–09:00` hoặc `09:30–10:30` | `409`, `{ error: 'Chỉ hủy được lịch chưa bắt đầu' }`, lịch vẫn `'Đã đặt'` |
| `C3` | **Tiêu chí 3**: Hủy lịch bắt đầu đúng thời điểm hiện tại | Hủy lịch `10:00–11:00` | `409`, `{ error: 'Chỉ hủy được lịch chưa bắt đầu' }`, lịch vẫn `'Đã đặt'` |

---

## Lô 2 — Trường hợp biên & trạng thái liên quan

| Mã | Quy tắc | Ví dụ | Mã HTTP & Trạng thái |
| --- | --- | --- | --- |
| `C4` | Biên qua ngày (so sánh đầy đủ ngày + giờ) | `now = 2030-01-15T23:59`, hủy `2030-01-16 00:00–01:00` → `200`; `now = 2030-01-15T00:00`, hủy `2030-01-14 23:00–23:59` → `409` | `200` (`'Đã hủy'`) / `409` (`'Đã đặt'`) |
| `C5` | Hủy lặp lịch đã hủy & hủy `id` không tồn tại | Hủy lần 2 cùng `id` → `409`, `{ error: 'Lịch này đã được hủy trước đó' }`; hủy `id = 999` → `404`, `{ error: 'Không tìm thấy lịch' }` | `409` (giữ `'Đã hủy'`) / `404` |
| `C6` | Đồng hồ `now` động & đặt lại khung giờ đã hủy | Đặt `10:00–11:00` khi `now = 08:00`, chuyển `now = 10:00` rồi hủy → `409` (vẫn `'Đã đặt'`). Hủy hợp lệ lịch `10:30–11:30` khi `now = 10:00`, sau đó đặt lại `10:30–11:30` → `201` (2 bản ghi: `'Đã hủy'` + `'Đã đặt'`). | `409` / `201` |
