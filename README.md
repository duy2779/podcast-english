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

## Tạo phụ đề bằng Whisper (Windows)

Cài một lần (cần Python 3.10+):

```powershell
python -m pip install --user -r tools/requirements.txt
```

Tạo phụ đề cho một file hoặc cả thư mục:

```powershell
python tools/transcribe.py "D:\Podcasts" --compress --srt
```

- Kết quả nằm trong `D:\Podcasts\iphone\`: `<tên>.mp3` (đã nén 64 kbps mono) và `<tên>.json` (phụ đề). Chép cả thư mục này sang iPhone.
- Bỏ `--compress` thì file `.json` được ghi ngay cạnh file MP3 gốc.
- File đã có phụ đề sẽ được bỏ qua. Thêm `--force` để làm lại.
- Mỗi dòng phụ đề là một câu. Thêm `--keep-lines` để giữ cách ngắt dòng gốc của Whisper.
- `--model`: `small.en` (mặc định) cân bằng giữa tốc độ và độ chính xác. `medium.en` chính xác hơn nhưng chậm khoảng 2–3 lần. Lần đầu dùng một model, script phải tải model về.
- Tốc độ đo được (CPU, `small.en`): nhanh khoảng 4 lần thời lượng audio (đo trên podcast 1,4 phút: 21 giây), tức 1 giờ audio mất khoảng 15 phút.
- Kiểm tra một file phụ đề: `npm run check-transcript -- "D:\Podcasts\iphone\tap-1.json"`

## Cấu trúc

- `src/core/`: logic thuần, có test (Vitest).
- `src/screens/`: các màn hình (Preact).
- `scripts/gen-icons.mjs`: sinh icon tạm (`npm run icons`).
- Kế hoạch: `PLAN.md`. Tiến độ: `PROGRESS.md`.
