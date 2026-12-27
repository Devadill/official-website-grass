import { expect, test } from '@playwright/test';

const adminUsername = process.env.E2E_ADMIN_USERNAME;
const adminPassword = process.env.E2E_ADMIN_PASSWORD;

if (!adminUsername || !adminPassword) {
  throw new Error('E2E_ADMIN_USERNAME dan E2E_ADMIN_PASSWORD wajib diatur.');
}

test('admin login, article, upload, attendance session, and member check-in', async ({ page }) => {
  const stamp = Date.now();
  const sessionTitle = `E2E Playwright Session ${stamp}`;
  const articleSlug = `e2e-playwright-${stamp}`;

  await page.goto('/admin/login');
  await page.getByLabel('Username').fill(adminUsername);
  await page.getByLabel('Password').fill(adminPassword);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto('/admin/agenda');
  const addAgenda = page.getByRole('button', { name: 'Tambah agenda' }).first();
  await addAgenda.click();
  const agendaDialog = page.getByRole('dialog', { name: 'Tambah agenda' });
  await expect(agendaDialog).toBeVisible();
  for (let index = 0; index < 20; index += 1) await page.keyboard.press('Tab');
  expect(await agendaDialog.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(agendaDialog).toHaveCount(0);
  await expect(addAgenda).toBeFocused();

  await page.goto('/kegiatan/e2e-playwright-gallery');
  const firstPhoto = page.getByRole('button', { name: 'Perbesar foto 1 dari album E2E Playwright Gallery' });
  await firstPhoto.click();
  const lightbox = page.getByRole('dialog', { name: 'Foto 1 dari 2' });
  await expect(lightbox).toBeVisible();
  for (let index = 0; index < 6; index += 1) await page.keyboard.press('Tab');
  expect(await lightbox.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(lightbox).toHaveCount(0);
  await expect(firstPhoto).toBeFocused();

  await page.goto('/admin/artikel/baru');
  await page.getByLabel('Judul', { exact: true }).fill(`E2E Playwright Article ${stamp}`);
  await page.getByLabel('Slug (URL)').fill(articleSlug);
  await page.getByRole('button', { name: 'Simpan artikel' }).click();
  await expect(page).toHaveURL(/\/admin\/artikel\?saved=1/);

  await page.goto('/admin/media');
  await page.getByLabel('Berkas gambar').setInputFiles({
    name: 'e2e-playwright.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
      'base64',
    ),
  });
  await page.getByRole('button', { name: 'Unggah' }).click();
  await expect(page.getByRole('status')).toContainText('Gambar tersimpan: /media/');

  await page.goto('/admin/presensi');
  await page.getByLabel('Nama kegiatan').fill(sessionTitle);
  await page.getByLabel('Lokasi').fill('Lokasi E2E');
  await page.getByRole('button', { name: 'Buat sesi kegiatan' }).click();
  await expect(page.getByRole('status')).toContainText('Sesi berhasil dibuat.');
  await page.getByRole('button', { name: 'Buka sesi' }).click();

  const sessionUrl = new URL(page.url());
  const sessionId = sessionUrl.searchParams.get('id');
  const token = sessionUrl.searchParams.get('token');
  expect(sessionId).toBeTruthy();
  expect(token).toMatch(/^[A-Za-z0-9_-]{40,50}$/);

  await page.goto(`/presensi/check-in/${sessionId}?token=${encodeURIComponent(token ?? '')}`);
  await page.getByLabel('Nama anggota').selectOption({ label: 'E2E Playwright Member' });
  await page.getByRole('button', { name: 'Konfirmasi hadir' }).click();
  await expect(page).toHaveURL(/\/presensi\/berhasil$/);
  await expect(page.getByRole('heading', { name: 'Check-in tercatat' })).toBeVisible();
});
