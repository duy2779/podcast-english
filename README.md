# Podcast English

PWA học tiếng Anh qua podcast: phát MP3, phụ đề đồng bộ kiểu Spotify, chạm từ để tra từ điển. Chạy offline, cài lên màn hình chính iPhone.

## Chạy trên máy tính

```powershell
npm install
npm run dev      # bản dev: http://localhost:5173
npm test         # chạy test
npm run build    # build ra thư mục dist/
npm run preview  # xem bản build: http://localhost:4173
```

## Đăng lên mạng (GitHub Pages)

Mỗi lần push lên nhánh `main`, GitHub Actions tự chạy test, build và đăng app (file `.github/workflows/deploy.yml`). Nếu test lỗi thì không đăng.

### Lần đầu

1. Tạo tài khoản tại https://github.com (nếu chưa có).
2. Tạo repo mới: bấm **+ → New repository**, đặt tên `podcast-english`, chọn **Public**, **không** tick "Add a README". Bấm **Create repository**.
3. Trong repo vừa tạo: **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
4. Lấy email ẩn danh của GitHub để ghi vào commit (email thật sẽ không bị lộ công khai): **Settings (của tài khoản) → Emails**, tick **Keep my email addresses private**, rồi chép địa chỉ dạng `12345678+ten-ban@users.noreply.github.com`.
5. Mở PowerShell trong thư mục `podcast-english-pwa` và chạy lần lượt (thay `TEN-BAN` và email):

   ```powershell
   git config --global user.name "TEN-BAN"
   git config --global user.email "12345678+TEN-BAN@users.noreply.github.com"
   git add -A
   git commit -m "Initial commit: app shell and Pages deploy"
   git remote add origin https://github.com/TEN-BAN/podcast-english.git
   git push -u origin main
   ```

   Lần push đầu, Windows mở cửa sổ đăng nhập GitHub: chọn **Sign in with your browser**.
6. Vào tab **Actions** của repo, đợi dòng "Deploy to GitHub Pages" có dấu ✓ xanh (1–2 phút).
7. App có tại `https://TEN-BAN.github.io/podcast-english/`.

### Các lần sau

```powershell
git add -A
git commit -m "Mô tả thay đổi"
git push
```

## Cài lên iPhone

1. Mở link app bằng **Safari** (Chrome trên iPhone không cài được).
2. Bấm nút **Chia sẻ** (ô vuông có mũi tên) → **Thêm vào Màn hình chính** → **Thêm**.
3. Mở app từ icon trên màn hình chính.

Khi có bản mới, app tự tải về ở lần mở sau. Nếu chưa thấy thay đổi, tắt hẳn app (vuốt lên) rồi mở lại.

## Cấu trúc

- `src/core/`: logic thuần, có test (Vitest).
- `src/screens/`: các màn hình (Preact).
- `scripts/gen-icons.mjs`: sinh icon tạm (`npm run icons`).
- Kế hoạch: `PLAN.md`. Tiến độ: `PROGRESS.md`.
