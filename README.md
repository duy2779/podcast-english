# Podcast English

PWA học tiếng Anh qua podcast: phát MP3, phụ đề đồng bộ kiểu Spotify, chạm từ để tra từ điển. Chạy offline, cài lên màn hình chính iPhone.

## Tính năng

- **Thư viện**: import cả thư mục MP3 kèm phụ đề (`.json` của Whisper, `.srt`, `.vtt`) từ app Files; app ghép theo tên file. Vuốt sang trái để xoá một tập. Nhớ vị trí nghe của từng tập.
- **Trình phát**: phát/tạm dừng, tua, ±15 giây, tập trước/sau (luôn phát từ đầu; ⏮ lần đầu về đầu tập, lần hai sang tập trước), vẫn phát khi khoá màn hình (có nút trên màn hình khoá).
- **Phụ đề**: tự cuộn, tô sáng dòng và từ đang đọc. Chạm dòng khác để tua tới đó; chạm một từ trong dòng đang phát để tra từ. Có lặp lại câu (🔁) và chỉnh cỡ chữ (Aa).
- **Từ điển**: nghĩa tiếng Anh (dictionaryapi.dev, nhớ lại để dùng offline) và tiếng Việt (offline). Phát âm bằng giọng đọc tiếng Anh của iPhone (offline), câu gốc trong podcast, nghe lại câu, lưu từ. Vuốt xuống hoặc bấm Xong để đóng.
- **Từ đã lưu**: tìm theo từ hoặc câu, ▶ nghe lại câu gốc, chạm để mở lại từ điển, Sửa → xoá.
- **Cài đặt** (⚙︎ ở Thư viện): dung lượng đã dùng, số tập, số từ, bật "không tự xoá dữ liệu".

## Chạy trên máy tính

```powershell
npm install
npm run dev      # bản dev: http://localhost:5173
npm test         # chạy test
npm run build    # build ra thư mục dist/
npm run preview  # xem bản build: http://localhost:4173
npm run e2e      # test giao diện trên WebKit (engine của Safari), giả lập iPhone
```

Lần đầu chạy `npm run e2e` cần cài trình duyệt WebKit cho Playwright: `npx playwright install webkit`.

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

- `src/core/`: logic thuần, có test (Vitest): đọc phụ đề, đồng bộ từ, tra từ, lọc từ đã lưu…
- `src/player/engine.ts`: một thẻ `<audio>` dùng chung cho cả app, Media Session (màn hình khoá).
- `src/screens/`: các màn hình (Preact): Thư viện, Trình phát, Phụ đề, sheet Từ điển, Từ đã lưu, Cài đặt.
- `src/storage/`: IndexedDB (`db.ts`), import file (`library.ts`), từ điển (`dictionary.ts`, `viDict.ts`), từ đã lưu (`savedWords.ts`).
- `e2e/`: test Playwright (WebKit) cho các luồng chính.
- `scripts/`: sinh icon, kiểm tra file phụ đề, tạo từ điển Anh–Việt.
- Kế hoạch: `PLAN.md`. Tiến độ: `PROGRESS.md`.

## Từ điển Anh–Việt (offline)

Nghĩa tiếng Việt lấy từ phần Tiếng Anh của Wiktionary tiếng Việt (dữ liệu của kaikki.org, giấy phép CC BY-SA). Các file đã tạo sẵn nằm trong `public/dict-vi/` (26 file, khoảng 10 MB, 2,4 MB khi nén). Service worker tải chúng một lần rồi dùng offline.

Tạo lại (khi muốn cập nhật dữ liệu): tải file JSONL ở https://kaikki.org/viwiktionary/Ti%E1%BA%BFng%20Anh/kaikki.org-dictionary-Ti%E1%BA%BFngAnh.jsonl rồi chạy:

```powershell
node scripts/build-vi-dict.mjs "<đường dẫn file .jsonl>"
```

## Dữ liệu và quyền riêng tư

- Mọi thứ (audio, phụ đề, vị trí nghe, từ đã lưu) chỉ nằm trên máy, trong IndexedDB của app. Không có tài khoản, không gửi dữ liệu đi đâu.
- Mạng chỉ dùng để tải app và tra nghĩa tiếng Anh ở `api.dictionaryapi.dev` (chỉ gửi từ cần tra).
- Xoá app khỏi màn hình chính sẽ xoá toàn bộ dữ liệu.

## Gặp sự cố trên iPhone

- **Không thấy bản mới**: đóng hẳn app (vuốt lên khỏi đa nhiệm) rồi mở lại; app tự cập nhật khi có mạng.
- **Bấm ▶ mà không phát** (thường gặp ngay sau khi mở app): bấm ▶ ở trình phát một lần nữa. iOS chỉ cho phát âm thanh sau khi người dùng chạm.
- **Từ không có nghĩa khi offline**: nghĩa tiếng Anh chỉ có cho từ đã tra khi có mạng. Nhấn giữ vào từ → **Tra cứu** để dùng từ điển của iPhone.
