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

Chạy cho cả một volume (mỗi lesson một thư mục, JSON nằm cạnh MP3; chạy lại sẽ làm tiếp phần còn thiếu):

```powershell
Get-ChildItem "audio\EffortlessEnglishClub.vn\EffortlessEnglishClub.vn\(Level 2) Original Course\(Volume 1) Original English Lessons" -Directory | ForEach-Object { python tools/transcribe.py $_.FullName }
```

## Chép podcast sang iPhone và import vào app

Mỗi tập cần file MP3 và file phụ đề **cùng tên** (vd. `tap-1.mp3` + `tap-1.json`; cũng nhận `.srt`, `.vtt`). Chép cả thư mục `iphone\` (do script Whisper tạo) sang app **Files** bằng một trong các cách:

- **iCloud Drive** (dễ nhất): cài iCloud cho Windows (Microsoft Store), đăng nhập Apple ID, bật iCloud Drive. Chép thư mục vào mục **iCloud Drive** trong File Explorer. Trên iPhone: Files → iCloud Drive. Nên bấm giữ thư mục → **Tải về** để file có sẵn khi offline.
- **Google Drive / OneDrive**: tải thư mục lên từ trình duyệt, cài app Google Drive/OneDrive trên iPhone. Trong Files → Duyệt → bấm ⋯ → Sửa → bật Drive/OneDrive.
- **USB (cáp)**: cắm iPhone vào máy, mở **Apple Devices** (hoặc iTunes) → Tệp → kéo file vào một app có thư mục riêng (vd. VLC). File hiện trong Files → Trên iPhone.

Import trong app:

1. Mở app → bấm **＋** ở góc trên → **Chọn tệp**.
2. Vào thư mục, bấm **Chọn** (góc phải trên) → chọn tất cả MP3 và phụ đề → **Mở**.
3. App tự ghép MP3 với phụ đề cùng tên. Tập không có phụ đề có nhãn "Chưa có phụ đề"; import riêng file phụ đề sau cũng được (giữ nguyên chỗ đang nghe).
4. Vuốt sang trái trên một tập để **Xoá**.

Audio được lưu trong app (IndexedDB), nên sau khi import có thể xoá bản trong Files. App xin quyền lưu trữ lâu dài để iOS không tự xoá dữ liệu.

## Cấu trúc

- `src/core/`: logic thuần, có test (Vitest).
- `src/screens/`: các màn hình (Preact).
- `src/storage/`: IndexedDB (`db.ts`) và import file (`library.ts`).
- `scripts/gen-icons.mjs`: sinh icon tạm (`npm run icons`).
- Kế hoạch: `PLAN.md`. Tiến độ: `PROGRESS.md`.

## Từ điển Anh–Việt (offline)

Nghĩa tiếng Việt lấy từ phần Tiếng Anh của Wiktionary tiếng Việt (dữ liệu của kaikki.org, giấy phép CC BY-SA). Các file đã tạo sẵn nằm trong `public/dict-vi/` (26 file, khoảng 10 MB, 2,4 MB khi nén). Service worker tải chúng một lần rồi dùng offline.

Tạo lại (khi muốn cập nhật dữ liệu): tải file JSONL ở https://kaikki.org/viwiktionary/Ti%E1%BA%BFng%20Anh/kaikki.org-dictionary-Ti%E1%BA%BFngAnh.jsonl rồi chạy:

```powershell
node scripts/build-vi-dict.mjs "<đường dẫn file .jsonl>"
```
