import http from 'node:http';

const BOOKING_STATUS = Object.freeze({
  BOOKED: 'Đã đặt',
  CANCELLED: 'Đã hủy',
});

function hasNotStarted(booking, currentTime) {
  return `${booking.date}T${booking.start}` > currentTime;
}

function hasConflict(bookings, { room, date, start, end }) {
  return bookings.some((b) =>
    b.status === BOOKING_STATUS.BOOKED &&
    b.room === room &&
    b.date === date &&
    start < b.end &&
    b.start < end);
}

function cancelBooking(bookings, id, currentTime) {
  const booking = bookings.find((b) => b.id === id);
  if (!booking) return { status: 404, body: { error: 'Không tìm thấy lịch' } };
  if (booking.status === BOOKING_STATUS.CANCELLED) {
    return { status: 409, body: { error: 'Lịch này đã được hủy trước đó' } };
  }
  if (!hasNotStarted(booking, currentTime)) {
    return { status: 409, body: { error: 'Chỉ hủy được lịch chưa bắt đầu' } };
  }
  booking.status = BOOKING_STATUS.CANCELLED;
  return { status: 200, body: booking };
}

// now: hàm trả về thời điểm hiện tại, dạng 'YYYY-MM-DDTHH:MM'
export function createApp({ now }) {
  const bookings = [];

  return http.createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };

    if (req.method === 'GET' && req.url === '/bookings') {
      return send(200, bookings);
    }

    if (req.method === 'POST' && req.url === '/bookings') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      const { room, date, start, end } = JSON.parse(raw);
      if (hasConflict(bookings, { room, date, start, end })) {
        return send(409, { error: 'Phòng đã có lịch trong giờ này' });
      }
      const booking = { id: bookings.length + 1, room, date, start, end, status: BOOKING_STATUS.BOOKED };
      bookings.push(booking);
      return send(201, booking);
    }

    const cancel = req.url.match(/^\/bookings\/(\d+)\/cancel$/);
    if (req.method === 'POST' && cancel) {
      const result = cancelBooking(bookings, Number(cancel[1]), now());
      return send(result.status, result.body);
    }

    send(404, { error: 'Không có đường dẫn này' });
  });
}
