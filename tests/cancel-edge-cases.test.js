import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helper.js';

test('C4a: biên qua ngày - lịch 00:00 ngày hôm sau lúc 23:59 vẫn hủy được (200)', async (t) => {
  const app = await startApp(t, '2030-01-15T23:59');
  const created = await app.book('2030-01-16', '00:00', '01:00');
  assert.equal(created.status, 201);

  const res = await app.cancel(created.body.id);
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'Đã hủy');
  assert.equal((await app.list())[0].status, 'Đã hủy');
});

test('C4b: biên qua ngày - lịch 23:00 ngày hôm trước lúc 00:00 bị từ chối hủy (409)', async (t) => {
  const app = await startApp(t, '2030-01-15T00:00');
  const created = await app.book('2030-01-14', '23:00', '23:59');
  assert.equal(created.status, 201);

  const res = await app.cancel(created.body.id);
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'Chỉ hủy được lịch chưa bắt đầu');
  assert.equal((await app.list())[0].status, 'Đã đặt');
});

test('C5a: hủy lặp lịch đã ở trạng thái Đã hủy bị từ chối (409)', async (t) => {
  const app = await startApp(t, '2030-01-15T10:00');
  const created = await app.book('2030-01-15', '11:00', '12:00');
  assert.equal((await app.cancel(created.body.id)).status, 200);

  const second = await app.cancel(created.body.id);
  assert.equal(second.status, 409);
  assert.equal(second.body.error, 'Lịch này đã được hủy trước đó');
  assert.equal((await app.list())[0].status, 'Đã hủy');
});

test('C5b: hủy lịch không tồn tại trả về 404', async (t) => {
  const app = await startApp(t, '2030-01-15T10:00');
  const res = await app.cancel(999);
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'Không tìm thấy lịch');
});

test('C6: đồng hồ now động khi hủy và đặt lại được khung giờ đã hủy', async (t) => {
  const app = await startApp(t, '2030-01-15T08:00');
  const first = await app.book('2030-01-15', '10:00', '11:00');
  assert.equal(first.status, 201);

  // Đồng hồ tiến đúng giờ bắt đầu -> không cho hủy nữa
  app.setNow('2030-01-15T10:00');
  const blocked = await app.cancel(first.body.id);
  assert.equal(blocked.status, 409);
  assert.equal((await app.list())[0].status, 'Đã đặt');

  // Hủy hợp lệ lịch chưa bắt đầu rồi đặt lại đúng khung giờ đó
  const second = await app.book('2030-01-15', '11:00', '12:00');
  assert.equal(second.status, 201);
  assert.equal((await app.cancel(second.body.id)).status, 200);

  const rebooked = await app.book('2030-01-15', '11:00', '12:00');
  assert.equal(rebooked.status, 201);

  const all = await app.list();
  assert.equal(all.length, 3);
  assert.equal(all[0].status, 'Đã đặt');
  assert.equal(all[1].status, 'Đã hủy');
  assert.equal(all[2].status, 'Đã đặt');
});
