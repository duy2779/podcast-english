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

### Đã thiết lập

- Repo: https://github.com/duy2779/podcast-english (public)
- App: https://duy2779.github.io/podcast-english/
- Pages dùng nguồn **GitHub Actions**. Git trong dự án dùng email noreply của GitHub.
- Máy đã cài GitHub CLI (`gh`) và đăng nhập. Xem lần đăng gần nhất: `gh run list --limit 3`.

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
