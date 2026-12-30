import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helper.js';

const NOW = '2030-01-15T10:00';

test('Tiêu chí 1: hủy lịch chưa bắt đầu thì được (mã 200, lịch thành Đã hủy)', async (t) => {
  // Arrange
  const app = await startApp(t, NOW);
  const created = await app.book('2030-01-15', '10:01', '11:00');
  assert.equal(created.status, 201);

  // Act
  const res = await app.cancel(created.body.id);

  // Assert
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'Đã hủy');
  const [saved] = await app.list();
  assert.equal(saved.status, 'Đã hủy');
});

test('Tiêu chí 2: hủy lịch đã qua thì bị từ chối (mã 409, lịch vẫn Đã đặt)', async (t) => {
  // Arrange
  const app = await startApp(t, NOW);
  const created = await app.book('2030-01-15', '08:00', '09:00');
  assert.equal(created.status, 201);

  // Act
  const res = await app.cancel(created.body.id);

  // Assert
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'Chỉ hủy được lịch chưa bắt đầu');
  const [saved] = await app.list();
  assert.equal(saved.status, 'Đã đặt');
});

test('Tiêu chí 2: hủy lịch đang diễn ra (đã bắt đầu) thì bị từ chối (mã 409, lịch vẫn Đã đặt)', async (t) => {
  // Arrange
  const app = await startApp(t, NOW);
  const created = await app.book('2030-01-15', '09:30', '10:30');
  assert.equal(created.status, 201);

  // Act
  const res = await app.cancel(created.body.id);

  // Assert
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'Chỉ hủy được lịch chưa bắt đầu');
  const [saved] = await app.list();
  assert.equal(saved.status, 'Đã đặt');
});

test('Tiêu chí 3: hủy lịch bắt đầu đúng lúc này thì bị từ chối (mã 409, lịch vẫn Đã đặt)', async (t) => {
  // Arrange
  const app = await startApp(t, NOW);
  const created = await app.book('2030-01-15', '10:00', '11:00');
  assert.equal(created.status, 201);

  // Act
  const res = await app.cancel(created.body.id);

  // Assert
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'Chỉ hủy được lịch chưa bắt đầu');
  const [saved] = await app.list();
  assert.equal(saved.status, 'Đã đặt');
});
