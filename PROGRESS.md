# Tiến độ dự án Podcast English (PWA)

> Mỗi phiên làm việc: đọc `PLAN.md` (mục 7) và file này trước khi bắt đầu.
> Cuối mỗi phase: cập nhật bảng và nhật ký bên dưới, rồi **dừng lại chờ người dùng duyệt**.

## Trạng thái

| Phase | Tên | Trạng thái |
|---|---|---|
| 0 | Khung dự án | ✅ Đã duyệt |
| 1 | Đăng lên mạng và cài lên iPhone | ✅ Đã duyệt |
| 2 | Lõi phụ đề (TDD) | ✅ Đã duyệt |
| 3 | Script Whisper | ✅ Đã duyệt |
| 4 | Import + Thư viện + lưu trữ | ✅ Đã duyệt |
| 5 | Trình phát | ✅ Đã duyệt |
| 6a | Phụ đề: hiển thị, highlight, tua | ✅ Đã duyệt |
| 6b | Phụ đề: lặp câu, cỡ chữ (tự cuộn đã làm ở 6a) | ✅ Đã duyệt |
| 7 | Từ điển | ✅ Đã duyệt |
| 7b | Nghĩa tiếng Việt | ✅ Đã duyệt |
| 8 | Từ đã lưu | ✅ Đã duyệt |
| 9 | Hoàn thiện | ✅ Đã duyệt |
| 10 | Cụm từ và nghĩa tự ghi | ✅ Đã duyệt |

Ký hiệu: ⏳ chưa làm · 🔨 đang làm · 👀 chờ duyệt · ✅ đã duyệt

## Quyết định đã chốt

- Làm PWA (không làm app native, vì không có Mac). Không qua App Store.
- MP3 import từ app Files. Phụ đề tạo bằng faster-whisper chạy trên Windows.
- Từ điển: dictionaryapi.dev + cache, khi offline thì dùng "Tra cứu" của iOS.
- Giao diện mẫu: https://claude.ai/artifact/3ATgBU9G68hZyF698MaNzT
- Q1: chạm từ thì tra từ điển, chạm mốc thời gian thì tua.
- Q2: mở từ điển thì tự tạm dừng audio, đóng thì phát tiếp.
- Q3: có nghĩa tiếng Việt (Phase 7b, nguồn Anh–Việt mở, dùng offline).
- Q4: chỉ giao diện tối.
- Q5: giữ Import (audio hơn 3 GB, không đóng gói vào app). Phase 3 thêm `--compress`, Phase 4 thêm hướng dẫn chép file sang iPhone.
- Q6: phụ đề lưu cạnh MP3 trong thư mục audio, import cả hai, app ghép theo tên. Không đóng gói phụ đề, không tải từ cloud. Mới chạy Whisper cho Lesson 01 (Volume 1).
- Q7: bỏ chỉnh tốc độ phát (luôn 1×).
- Q8: bỏ mốc thời gian trên dòng phụ đề, chạm dòng để tua.
- Q9: chạm 2 bước. Chạm dòng khác thì tua; chạm từ trong dòng đang phát thì mở từ điển.
- Q10: sheet từ điển có 2 tab (Tiếng Anh, Tiếng Việt), luôn mở tab Tiếng Anh trước (Phase 7b).
- Q11: bỏ nút nghe lại câu gốc. Thêm cụm từ (từ liền nhau) và ô tự ghi nghĩa (Phase 10).

## Nhật ký

### 2026-12-03 · Lên kế hoạch
- Viết PLAN.md, thiết kế 5 màn hình mẫu, chia 10 phase.
- Tạo `CLAUDE.md` ở thư mục gốc (quy tắc làm việc theo phase, trả lời tiếng Việt).
- Việc tiếp theo: làm Phase 0 trong một phiên mới.

### 2026-12-04 · Phase 0 (Khung dự án)
- Người dùng yêu cầu Phase 1 nhưng Phase 0 chưa làm, đã chốt làm Phase 0 trước.
- Vite 8 + Preact + TypeScript 5, `vite-plugin-pwa` (autoUpdate, precache toàn bộ app), Vitest. `base: './'` để chạy được dưới đường dẫn con của GitHub Pages.
- Điều hướng bằng hash (`#/player`, `#/lyrics`, `#/word`, `#/saved`, mặc định Thư viện): `src/core/router.ts` + test `router.test.ts` (3 test đạt).
- 5 màn hình trống trong `src/screens/` (Library, Player, Lyrics, WordSheet, SavedWords) + `ui.tsx`. Màu lấy từ thiết kế mẫu, đặt thành biến CSS trong `src/styles.css`. Font Inter tự host (`@fontsource-variable/inter`) để chạy offline.
- Icon tạm: `npm run icons` (`scripts/gen-icons.mjs`) sinh `public/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`; thêm `public/favicon.svg`.
- Ghi chú: bản rollup 4.70.0 trên npm bị lỗi 404, đã ghim `overrides.rollup = 4.69.0` trong `package.json`.
- Cấu hình xem trước của Claude: `D:\Workspace\Claude Code\.claude\launch.json` (`podcast-preview`, cổng 4173).
- Đã duyệt 2026-12-04.

### 2026-12-04 · Phase 1 (Đăng lên mạng)
- Chốt Q5: giữ Import (audio hơn 3 GB). Đã ghi vào PLAN.md mục 7 (Phase 3: `--compress`; Phase 4: hướng dẫn chép file) và mục 9.
- `.github/workflows/deploy.yml`: push lên `main` thì chạy `npm ci`, `npm test`, `npm run build` rồi đăng `dist/` lên GitHub Pages. Đã chạy thử đủ các bước trên máy: đạt.
- `README.md`: hướng dẫn tạo repo, bật Pages, push, cài lên iPhone.
- Cài GitHub CLI (winget), người dùng tự `gh auth login` (tài khoản `duy2779`). Git của dự án dùng email noreply.
- Claude commit, tạo repo public https://github.com/duy2779/podcast-english, bật Pages (nguồn Actions), push. Lần deploy đầu đạt.
- App: https://duy2779.github.io/podcast-english/ (trang và manifest trả về 200).
- Nâng action lên bản mới (checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5) vì bản cũ chạy Node 20 bị cảnh báo.
- Người dùng đã cài lên iPhone và duyệt 2026-12-04. Việc tiếp theo: Phase 2.

### 2026-12-04 · Phase 2 (Lõi phụ đề, TDD)
- Viết test trước, chạy thấy đỏ, rồi mới viết code. `npm test`: 27 test đạt (5 file). `tsc --noEmit` đạt.
- `src/core/transcript.ts`: kiểu `Word`/`Segment`/`Transcript`, `parseTranscriptJson()` kiểm tra file JSON, báo lỗi tiếng Việt có đường dẫn (vd. `segments[3].words[0].e phải là số ≥ 0`), bỏ BOM, tự sắp xếp theo thời gian, dòng thiếu `words` thì ước lượng. Cờ `estimated` = thời gian từ là ước lượng.
- `src/core/srt.ts`: `parseSubtitles()` đọc SRT và VTT (CRLF, nhiều dòng, thẻ `<i>`, NOTE, cue id, mốc `mm:ss.mmm`); `estimateWords()` chia thời gian theo số chữ cái.
- `src/core/sync.ts`: `findSegmentIndex`, `findWordIndex`, `locate` (tìm kiếm nhị phân). Khoảng lặng giữa 2 dòng vẫn giữ dòng trước.
- `src/core/words.ts`: `normalizeWord()` (chữ thường, bỏ dấu câu đầu/cuối, `'s`, `s'`, nháy cong; giữ `don't`, `well-known`).
- `samples/sample.json`: 5 dòng mẫu đúng định dạng mục 3.
- Việc còn dở: không. Đã duyệt 2026-12-04. Việc tiếp theo: Phase 3.

### 2026-12-04 · Phase 3 (Script Whisper)
- `tools/transcribe.py`: faster-whisper (CPU, int8), nhận file hoặc thư mục, xuất `<tên>.json` đúng mục 3 (mỗi từ một dòng), `--srt`, `--compress` (MP3 64 kbps mono qua PyAV, ghi vào thư mục `iphone/` cạnh file gốc), `--force`, `--model`, `--no-vad`, `--out`. Bỏ qua file đã có phụ đề.
- `tools/requirements.txt`: `faster-whisper` + `av<17` (av 19 làm faster-whisper 1.2.1 lỗi `metadata_errors`).
- `scripts/check-transcript.mjs` + `npm run check-transcript -- <file>`: kiểm tra JSON/SRT/VTT bằng chính code Phase 2 (qua Vite).
- `.gitignore`: bỏ qua `*.mp3`, `*.wav`, `*.m4a`, `audio/`, `iphone/`.
- README: mục "Tạo phụ đề bằng Whisper".
- Chạy thử với giọng TTS Windows 19 giây (`audio/tts-test.wav`): nén 0,8 → 0,2 MB; `small.en` nhanh 4,4x thời lượng audio; JSON và SRT hợp lệ.
- Chạy với podcast thật `audio/101a A Kiss (main).mp3` (1,4 phút): 21 dòng, 188 từ, 21 giây (nhanh 3,9x), JSON hợp lệ, chữ khớp lời nói. Nén 0,8 → 0,7 MB (file gốc vốn đã nhỏ).
- Whisper hay ngắt dòng giữa câu, nên đã thêm `resegment()`: dựng lại dòng theo câu (dấu . ? !, bỏ qua Mr./Dr.…), tách thêm khi ngừng nói > 1,2 giây hoặc dòng dài quá 22 từ (cắt ở dấu phẩy). Tuỳ chọn `--keep-lines` giữ cách ngắt cũ. File thật: 21 → 25 dòng, mỗi dòng một câu, JSON hợp lệ.
- Đã duyệt 2026-12-04. Việc tiếp theo: Phase 4.

### 2026-12-04 · Phase 4 (Import + Thư viện + lưu trữ)
- Thêm `idb` (IndexedDB), `fake-indexeddb` (test). `npm test`: 40 test đạt (8 file). `tsc` và `npm run build` đạt.
- `src/core/importer.ts`: phân loại file theo đuôi, `episodeId` (bỏ hoa/thường, khoảng trắng thừa, chuẩn Unicode), `groupFiles` ghép MP3 với phụ đề cùng tên (JSON ưu tiên hơn SRT/VTT).
- `src/core/format.ts`: `formatDuration`, `progressLabel` ("Chưa nghe", "Đã nghe 31%", "Đã nghe xong"), `episodeBadge` (số tập đầu tên, vd. `101a`, hoặc chữ cái đầu).
- `src/storage/db.ts`: DB `podcast-english` v1, store `episodes` (key `id`), `dictionary`, `savedWords` (autoIncrement, index `byWord`, `byEpisode`); `listEpisodes`, `getEpisode`, `putEpisode`, `deleteEpisode`, `savePosition`, `countSavedWords`, `requestPersistentStorage`.
- `src/storage/library.ts`: `importFiles()` đọc + kiểm tra phụ đề (code Phase 2), lấy thời lượng từ metadata audio, import lại giữ vị trí nghe, phụ đề import riêng thì gắn vào tập đã có, báo lỗi từng file bằng tiếng Việt.
- `src/screens/Library.tsx` + CSS: nút ＋ (chọn nhiều file, không đặt `accept` vì iOS làm mờ .srt/.vtt/.json), thông báo kết quả import, thẻ "Từ đã lưu" (đếm thật), danh sách "Tất cả tập" theo thiết kế, nhãn "Chưa có phụ đề", vuốt trái để hiện nút Xoá (có hỏi lại), màn trống hướng dẫn 2 bước. Bấm vào tập mở `#/player?id=<id>` (Phase 5 dùng). Bỏ danh sách link tạm tới các màn hình trống.
- README: mục "Chép podcast sang iPhone và import vào app".
- Đã thử trên trình duyệt (khung iPhone): import 5 file (2 tập, 1 JSON lỗi, 1 file lạ), tải lại trang vẫn còn, vuốt + xoá, màn trống. Không lỗi console.
- Đổi hướng (Q6): phụ đề lưu cạnh MP3, import cả hai. Đã chạy Whisper cho Volume 1 Lesson 01 (4 JSON hợp lệ).
- Đã duyệt, commit và push 2026-12-04. Việc tiếp theo: Phase 5 (gồm thẻ "Đang nghe dở" và trình phát thu nhỏ).

### 2026-12-05 · Phase 5 (Trình phát)
- `src/core/playback.ts` + test: danh sách tốc độ 0.5–2×, `nextSpeed`, `formatRate`, `clampTime`, `skipTime`, `resumeAt` (nghe xong ≥97% thì phát lại từ đầu), `remainingLabel` ("Còn 19 phút"). `router.ts` thêm `routeParam`. `npm test`: 52 test đạt. `tsc` và `npm run build` đạt.
- `src/player/engine.ts`: một thẻ `<audio>` dùng chung cả app (chuyển màn hình vẫn phát), `usePlayer()`. Giữ cao độ khi đổi tốc độ (`preservesPitch`). Lưu vị trí mỗi 5 giây khi đang phát, khi tạm dừng, hết bài, app chạy nền (`visibilitychange`) và `pagehide`. Nhớ tập cuối và tốc độ trong `localStorage`, mở lại app thì nạp lại tập đó (tạm dừng). Media Session: tên tập, icon, play/pause, ±15 giây, kéo thanh tua trên màn hình khóa (không đăng ký previous/next track để iOS hiện nút 15 giây).
- `src/screens/Player.tsx` theo mẫu: nút thu nhỏ, ô số tập, tên, thanh tua (`input range`), thời gian còn lại, tốc độ, ±15 giây, play/pause. Chỗ nút lặp câu để trống (Phase 6b); thẻ Phụ đề tạm hiện chữ, mở `#/lyrics` (Phase 6a làm tiếp).
- `src/screens/MiniPlayer.tsx`: trình phát thu nhỏ ở đáy các màn hình (trừ Trình phát và Phụ đề), có thanh tiến độ mảnh. Thư viện có thẻ "Đang nghe dở" (còn bao nhiêu phút, tốc độ, nút phát). Xoá tập đang phát thì trình phát được dọn.
- Đã thử trên trình duyệt (khung iPhone): mở tập nghe tiếp đúng vị trí đã lưu, phát, tua +15, đổi tốc độ, thu nhỏ, tạm dừng ở trình phát thu nhỏ, tải lại trang vẫn đúng vị trí và tốc độ. Không lỗi console. Màn hình khóa chỉ kiểm tra được trên iPhone thật.
- Việc còn dở: không. Đã duyệt, commit và push 2026-12-05. Việc tiếp theo: Phase 6a.

### 2026-12-05 · Phase 6a (Phụ đề: hiển thị, highlight, tua)
- `src/core/sync.ts`: thêm `previewWindow` (3 dòng quanh dòng đang phát) + test. 52 test đạt, `tsc` và build đạt.
- `src/player/engine.ts`: state giữ `transcript` (thay `hasTranscript`), thêm `currentTime()` (thời gian chính xác cho từng khung hình) và `refreshCurrent()` (Thư viện gọi sau khi import, để tập đang mở nhận phụ đề mới mà không cần mở lại app).
- `src/player/usePosition.ts`: tìm dòng và từ đang đọc theo `requestAnimationFrame` khi đang phát (chỉ re-render khi dòng/từ đổi).
- `src/screens/TranscriptLine.tsx`: `LineText` (memo): dòng đã qua mờ 55%, dòng sắp tới 60%; dòng đang phát đậm, từ đã đọc trắng, từ đang đọc nền màu nhấn, từ chưa đọc mờ.
- `src/screens/Lyrics.tsx` theo mẫu: nền xanh, thanh tiêu đề dính trên cùng (nút ⌄ về Trình phát, tên tập, số tập), mốc thời gian trên mỗi dòng (chạm thì tua tới dòng đó và phát, theo Q1; dòng đang phát ghi "· đang phát"), thanh dưới cùng có tiến độ, thời gian, ±15 giây, play/pause. Khi mở màn hình thì cuộn tới dòng đang phát một lần. Chưa có: tự cuộn liên tục, nút "Về đoạn đang phát", lặp câu, cỡ chữ (Phase 6b); chạm từ mở từ điển (Phase 7).
- Trình phát: thẻ Phụ đề hiện 3 dòng quanh vị trí đang phát, có highlight từ; chạm để mở toàn màn hình.
- Đã thử trên trình duyệt (khung iPhone) với phụ đề thật Lesson 01 (101a): highlight dòng và từ chạy theo audio, chạm mốc 0:51 tua đúng, thẻ xem trước đúng. Không lỗi console.
- Việc còn dở: test Playwright WebKit dời sang Phase 6b (khi có tự cuộn, để test cả luồng một lần).

### 2026-12-05 · Sửa sau 6a (theo góp ý trên iPhone)
- Bỏ mốc thời gian trên từng dòng (Q8). Cả dòng là một nút: chạm thì tua tới dòng đó và phát.
- Làm sớm phần tự cuộn của 6b: dòng đang phát luôn được cuộn tới khoảng 1/3 màn hình (`scrollTo` mượt). Khi vuốt/cuộn tay (`touchmove`, `wheel`) thì tạm dừng tự cuộn và hiện nút "↓ Về đoạn đang phát" ở trên thanh điều khiển; bấm nút hoặc chạm một dòng thì tự cuộn lại.
- Đã thử trên trình duyệt: dòng đang phát nằm ở 270/812 px khi đang phát, cuộn tay hiện nút, bấm nút quay lại đúng chỗ. Không lỗi console.
- Phase 6b còn: lặp câu, cỡ chữ, test Playwright WebKit.
- Phase 6a đã duyệt 2026-12-05. Việc tiếp theo: Phase 6b.

### 2026-12-05 · Phase 6b (Phụ đề: lặp câu, cỡ chữ, test WebKit)
- `src/core/repeat.ts` + test: `loopRange` (vùng lặp một dòng, thêm 0,1 giây trước và 0,2 giây sau), `loopRestart`, `outsideLoop` (tua ra ngoài thì huỷ lặp), cỡ chữ `FONT` 20–34 bước 2 (mặc định 26), `stepFontSize`, `parseFontSize`. `npm test`: 60 test đạt; `tsc` và build đạt.
- `src/player/engine.ts`: state thêm `loop`, hàm `setLoop()`. Kiểm tra 20 lần/giây khi đang lặp (vì `timeupdate` chỉ khoảng 4 lần/giây), cả trong `timeupdate` và `ended` (dòng cuối file). Lặp chạy cả khi khoá màn hình hay rời màn Phụ đề. Tua ±15 giây ra khỏi dòng thì tự tắt lặp; đổi tập cũng tắt.
- `src/screens/Lyrics.tsx` theo mẫu: nút lặp câu bên phải thanh điều khiển (bật thì nền màu nhấn, `aria-pressed`); đang lặp mà chạm dòng khác thì lặp dòng đó. Nút "Aa" góc trên mở bảng A− / số cỡ / A+, nhớ trong `localStorage` (`pe.lyricSize`), áp dụng qua biến CSS `--lyric-size`. Thẻ xem trước ở Trình phát giữ cỡ 19px.
- Test Playwright WebKit: `playwright.config.ts`, `e2e/lyrics.spec.ts` (4 test: chạm dòng → phát và highlight; lặp câu giữ nguyên dòng, tắt thì sang dòng sau; cỡ chữ đổi và nhớ sau khi tải lại; cuộn tay hiện nút "Về đoạn đang phát"). Lệnh `npm run e2e`. Hai điều phát hiện: (1) WebKit của Playwright trên Windows không phát được audio (lỗi NotSupported với mọi định dạng), nên `e2e/fake-audio.ts` thay audio bằng đồng hồ chạy theo thời gian thật; (2) context thường của Playwright WebKit là chế độ riêng tư, không lưu được Blob vào IndexedDB, nên test dùng profile lưu trên ổ đĩa (`launchPersistentContext`).
- Việc còn dở: kiểm tra trên iPhone thật (lặp câu nghe có bị hụt đầu/cuối từ không, lặp khi khoá màn hình).
- Phase 6b đã duyệt và commit 2026-12-05. Việc tiếp theo: Phase 7 (trước đó cần chốt cách chạm từ mở từ điển, Q8).

### 2026-12-05 · Phase 7 (Từ điển)
- Chốt Q9 (chạm 2 bước), ghi vào PLAN.md mục 9.
- `src/core/dictionary.ts` + test: `parseEntries` gộp các entry của dictionaryapi.dev thành một thẻ (phiên âm, audio ưu tiên giọng Mỹ, tối đa 3 nghĩa mỗi từ loại, ví dụ, tối đa 6 từ đồng nghĩa); `lookupCandidates` đoán dạng gốc khi không tìm thấy (changes→change, stories→story, running→run, making→make), tối đa 3 lần thử.
- `src/storage/dictionary.ts` + test: `lookup()` xem cache IndexedDB (store `dictionary`) trước, rồi mới gọi API. Kết quả trả về là `ok` / `notfound` / `offline`. Từ không có trong từ điển cũng được nhớ 30 ngày. `npm test`: 72 test đạt; `tsc` và build đạt.
- `src/player/engine.ts`: `playRange()` phát một câu rồi tự dừng (nút "Nghe lại câu").
- `src/screens/TranscriptLine.tsx`, `Lyrics.tsx`: theo Q9, trong dòng đang phát mỗi từ là một nút, chạm vào thì mở từ điển; các dòng khác vẫn chạm để tua.
- `src/screens/DictSheet.tsx` theo mẫu: bottom sheet gồm từ, IPA, nút 🔊 (audio của API, nếu không có thì dùng giọng đọc iOS), thẻ "Trong podcast" có câu gốc (tô màu từ đã chạm) và nút "Nghe lại câu · m:ss", các nghĩa theo từ loại, ví dụ, đồng nghĩa, dòng gợi ý "Tra cứu", nút Xong. Khi mở thì tạm dừng audio, khi đóng thì phát tiếp (Q2). Nếu đã bấm "Nghe lại câu" thì đóng sheet không tự phát nữa. Khi offline hoặc từ điển không có từ: thông báo dễ hiểu, kèm hướng dẫn nhấn giữ từ → Tra cứu (chữ trong sheet chọn được). Chưa có nút Lưu từ (Phase 8).
- Test WebKit thêm 2 (tổng 6, đều đạt): chạm từ mở sheet, audio dừng rồi phát tiếp; offline vẫn hiện từ đã tra mà không gọi API lại; từ chưa tra khi offline thì hiện "Không có mạng"; từ điển không có từ thì hiện thông báo. API được giả lập bằng `page.route`. Đã kiểm tra một phản hồi thật của API ("dramatic") đúng định dạng.
- Việc còn dở: thử trên iPhone (phát âm, Tra cứu khi offline).
- Phase 7 đã duyệt, commit và push 2026-12-05. Việc tiếp theo: Phase 7b (Nghĩa tiếng Việt).

### 2026-12-05 · Thêm nút tập trước / tập sau (theo yêu cầu)
- Người dùng chọn nhảy theo **tập** (không phải theo câu), đặt ở cả Trình phát và Phụ đề.
- `src/core/playlist.ts` + test: `adjacentIds` xếp tập theo tên, số theo thứ tự tự nhiên (101a → 101b → … → 102a). 75 test đạt.
- `src/player/useAdjacent.ts`: `useAdjacent(id)` và `goToEpisode()`: nạp tập mới, đổi `?id=` trên URL (`location.replace`, không thêm vào lịch sử), đang phát thì phát tiếp. Tập mới nghe tiếp từ vị trí đã lưu của nó.
- `src/screens/TrackButtons.tsx`: nút ⏮ / ⏭, bị mờ ở tập đầu và tập cuối. Trình phát: ⏮ −15 ▶︎ +15 ⏭. Phụ đề: ⏮ −15 ▶︎ +15 ⏭ 🔁 (thay chỗ trống bên trái).
- Màn hình khoá giữ nguyên ±15 giây (nếu đăng ký previous/next track thì iOS sẽ thay mất nút ±15).
- Test WebKit thêm 1 (tổng 7, đều đạt).

### 2026-12-05 · Phase 7b (Nghĩa tiếng Việt) · bước 1: so sánh nguồn
- Tải thử 2 nguồn vào thư mục tạm (không đưa vào dự án), kiểm tra trên 308 từ khác nhau của phụ đề Lesson 01:
  - **OVDP** (sourceforge.net/projects/ovdp, bản StarDict `AnhViet.zip` 13 MB, GPLv2): 387k mục, phủ 93%. Có ví dụ và thành ngữ, nhưng định dạng văn bản lộn xộn, lẫn nghĩa chuyên ngành (vd. "lips" ra tên ngôn ngữ lập trình). Bản gọn (chỉ từ đơn, bỏ chuyên ngành): khoảng 3,3 MB (gzip) nếu bỏ ví dụ, 4,1 MB nếu giữ.
  - **Wiktionary tiếng Việt** (kaikki.org, phần Tiếng Anh, 110 MB JSONL, CC BY-SA): 119k từ, phủ 91% (thiếu một số từ chức năng như his, new, which, off). Nghĩa phần lớn lấy từ cùng nguồn Hồ Ngọc Đức nên nội dung gần giống OVDP, nhưng đã tách sẵn theo từ loại, không có ví dụ. Bản gọn khoảng 2,6 MB (gzip).
- Người dùng chọn **Wiktionary tiếng Việt**.

### 2026-12-05 · Phase 7b · bước 2: nhúng và 2 tab
- `scripts/build-vi-dict.mjs`: chuyển JSONL của kaikki.org thành `public/dict-vi/<a–z>.json` (26 file theo chữ cái đầu, 110.239 từ, 10,1 MB, nén còn 2,4 MB). Chỉ giữ từ đơn, tối đa 5 từ loại × 5 nghĩa; từ chỉ là dạng chia thì lưu tên từ gốc (vd. "kissed" → "kiss"); ưu tiên từ thường hơn danh từ riêng trùng chữ.
- `src/core/viDict.ts` + test (8 test): `resolveVi` thử dạng gốc (`lookupCandidates`), đi theo liên kết dạng chia tối đa 2 lần, chống vòng lặp. `src/storage/viDict.ts`: `lookupVi` tải file theo chữ cái đầu (nhớ trong bộ nhớ), lỗi tải thì báo `offline`.
- `vite.config.ts`: service worker precache cả `dict-vi/*.json` (precache 46 file, 10,1 MB).
- `src/screens/DictSheet.tsx`: 2 tab "Tiếng Anh" / "Tiếng Việt" (`role=tab`) nằm dưới thẻ "Trong podcast"; luôn mở tab Tiếng Anh (Q10). Tab Tiếng Việt: các nghĩa theo từ loại, "Dạng gốc: …" khi tra theo từ gốc, dòng nguồn CC BY-SA; từ không có thì thông báo kèm hướng dẫn "Tra cứu"; chưa tải được dữ liệu thì báo cần mở app khi có mạng.
- README: mục "Từ điển Anh–Việt (offline)". `npm test`: 83 test đạt; `tsc`, build đạt; Playwright WebKit 8 test đạt (thêm 1 test cho 2 tab).
- Việc còn dở: kiểm tra trên iPhone (20 từ thật, offline, dung lượng).
- Sửa (góp ý trên iPhone): sheet từ điển mở ở khoảng 30% rồi mới giãn lên 80% khi có nghĩa. `.sheet` đổi `max-height` thành `height` cố định, nên mở ra là đủ cao ngay và không nhảy khi đổi tab. Đã đo: chiều cao lúc "Đang tra…" và sau khi có nghĩa bằng nhau.
- Phase 7b đã duyệt, commit và push 2026-12-05. Việc tiếp theo: Phase 8 (Từ đã lưu).

### 2026-12-05 · Phase 8 (Từ đã lưu)
- `src/storage/db.ts`: `SavedWord` thêm `episodeTitle`, `end`, `words`, `wordIndex`, `ipa` (không cần nâng phiên bản DB).
- `src/storage/savedWords.ts` + test: `listSaved` (mới nhất trước), `findSaved`, `saveWord` (mỗi từ chỉ lưu 1 lần), `removeSaved`. `src/core/savedWords.ts` + test: `filterSaved` (tìm theo từ hoặc câu, không phân biệt hoa thường/dấu), `savedSegment` (dựng lại câu cho sheet từ điển), `sourceLabel` ("tên tập · m:ss").
- `src/player/engine.ts`: `playSentence(id, range)` nạp tập (nếu khác tập đang phát) rồi phát đúng câu, hết câu tự dừng.
- `src/screens/DictSheet.tsx`: nút Lưu (dấu trang) cạnh nút 🔊 theo mẫu; bấm lần nữa để bỏ lưu. "Nghe lại câu" giờ dùng `playSentence`, tập đã bị xoá thì báo.
- `src/screens/SavedWords.tsx` theo mẫu: "‹ Thư viện", tiêu đề + số từ, ô Tìm từ, mỗi dòng có từ, IPA, câu gốc, "tên tập · thời điểm", nút ▶ nghe lại câu gốc; chạm vào từ thì mở lại sheet từ điển; nút Sửa → hiện nút xoá từng từ. Chưa có từ nào thì có hướng dẫn.
- `npm test`: 91 test đạt; `tsc`, build đạt; Playwright WebKit 9 test đạt (thêm 1: lưu 2 từ, tìm, ▶ nghe lại câu rồi tự dừng, mở lại từ điển, xoá).
- Việc còn dở: thử trên iPhone. Lưu ý: bấm ▶ ở một tập khác khi app vừa mở (chưa phát gì) có thể bị iOS chặn tự phát; khi đó bấm ▶ ở trình phát mini.
- Phase 8 đã duyệt, commit và push 2026-12-05. Việc tiếp theo: Phase 9 (Hoàn thiện).

### 2026-12-05 · Phase 9 (Hoàn thiện)
- Rà soát theo `ios-review` trên màn hình thật (375×667, 375×812, 440×956) và đo bằng script: vùng an toàn đúng, mọi nút có nhãn, không chữ nào dưới 4.5:1. Chế độ sáng không làm (Q4). Người dùng chọn sửa 3 mục (bỏ qua Dynamic Type vì đã có nút Aa ở Phụ đề):
  1. `DictSheet.tsx` + CSS: nội dung cuộn trong `.sheet-scroll`, hàng "Xong" ghim ở đáy (luôn thấy); vuốt xuống từ thanh kéo (hoặc khi nội dung đang ở đầu) để đóng; phím Esc cũng đóng.
  2. Thanh tua ở Trình phát: vùng chạm 44pt (bố cục giữ nguyên).
  3. Trình phát mini: vùng chạm 44pt.
- Màn **Cài đặt** (`src/screens/Settings.tsx`, nút ⚙︎ ở Thư viện, route `#/settings`): dung lượng đã dùng + thanh, audio (số tập, dung lượng), số từ đã lưu, số từ đã tra; "Không tự xoá dữ liệu" (Đã bật / nút Bật). `src/core/storageInfo.ts` + test (`formatBytes`), `storageSummary()` trong `db.ts`.
- Bỏ màn giữ chỗ `WordSheet.tsx` và route `word` (từ điển là sheet).
- README: thêm Tính năng, `npm run e2e`, Cấu trúc đầy đủ, Dữ liệu và quyền riêng tư, Gặp sự cố trên iPhone.
- Test e2e cả luồng (import → nghe → tra → lưu → vuốt đóng sheet → Cài đặt → xoá tập → nghe lại câu của tập đã xoá thì báo). `npm test`: 93 test đạt; `tsc`, build đạt; Playwright WebKit 10 test đạt.
- Việc còn dở: người dùng dùng app một buổi học thật trên iPhone và ghi lại chỗ khó dùng.
- Phase 9 đã duyệt, commit và push 2026-12-05. Đã xong tất cả các phase của bản 1.

### 2026-12-05 · Sửa nút tập trước / tập sau (theo yêu cầu)
- ⏮ giống app nghe nhạc: đã nghe quá 3 giây thì về đầu tập đang nghe; bấm lần nữa (trong 3 giây đầu) thì sang tập trước. Ở tập đầu tiên, ⏮ vẫn dùng được để về đầu tập.
- ⏮ / ⏭ sang tập khác luôn phát **từ đầu** (không nghe tiếp từ vị trí đã lưu); đang phát thì phát tiếp.
- `src/core/playlist.ts`: `prevAction` + `RESTART_SECONDS` (3 test). `engine.load(id, { fromStart })`. `useAdjacent.ts`: `goToEpisode` nạp từ đầu. `TrackButtons.tsx`.
- `npm test`: 96 test đạt; Playwright WebKit thêm 1 test (tổng 11, đều đạt; test "cuộn tay" lỗi 1 lần do máy đang bận chạy Whisper, chạy lại 3 lần đều đạt).

### 2026-12-05 · Sửa nút 🔊 trong từ điển (không kêu trên iPhone)
- Nguyên nhân có thể: app phát file audio của API trước; nếu file đó lỗi thì mới chuyển sang giọng đọc, nhưng lúc đó đã ra ngoài lần chạm nên iOS chặn. Từ đã tra khi offline cũng không có file audio.
- Theo yêu cầu (chỉ cần nghe tiếng Anh): bỏ file audio của API, luôn dùng **giọng đọc tiếng Anh của iPhone** (chạy offline, từ nào cũng đọc được), gọi ngay trong lần chạm. `src/core/speech.ts` + test: `pickEnglishVoice` chọn giọng en-US → en-GB → tiếng Anh khác, ưu tiên giọng có sẵn trên máy. Đọc chậm hơn một chút (0,9).
- `npm test`: 99 test đạt; Playwright WebKit 12 test đạt (thêm 1: bấm 🔊 khi offline thì đọc "dramatic" bằng giọng en-US).
- Việc còn dở: thử trên iPhone. Nếu vẫn không nghe: tắt chế độ im lặng (công tắc bên hông), tăng âm lượng.

### 2026-12-07 · Bỏ "Nghe lại câu" trong từ điển (theo yêu cầu)
Lý do: xoá tập thì câu gốc không phát được nữa.
- `src/screens/DictSheet.tsx`: bỏ nút "Nghe lại câu" và dòng báo "tập đã bị xoá". Câu trong podcast vẫn hiện.
- `src/screens/SavedWords.tsx`: bỏ nút ▶ "Nghe lại câu gốc" cạnh mỗi từ.
- `src/player/engine.ts`: bỏ `playSentence`. `src/styles.css`: bỏ `.replay-btn`.
- `e2e/lyrics.spec.ts`: sửa 2 test theo. Unit 99/99, e2e lyrics 12/12 qua.

### 2026-12-07 · Phase 10 (Cụm từ và nghĩa tự ghi)
- `src/core/phrase.ts` + test: `extendSelection` (chạm từ liền trước/sau thì nối cụm, chạm đầu/cuối cụm thì bỏ bớt, chạm từ khác thì chọn lại; tối đa 8 từ), `phraseKey` ("look forward to").
- `src/core/dictionary.ts`: tra cụm như cũ, rồi thử dạng gốc của từ đầu ("looking forward to" → "look forward to"). Từ điển tiếng Việt chưa có cụm nên tab Tiếng Việt báo không có.
- `src/storage/db.ts`: `SavedWord` thêm `wordCount`, `note` (không đổi phiên bản DB, từ lưu cũ vẫn dùng được). `src/storage/savedWords.ts`: `setNote`. `filterSaved` tìm cả trong nghĩa tự ghi.
- `src/screens/DictSheet.tsx`: các từ trong "Trong podcast" chạm được để chọn cụm; ô "Nghĩa của bạn" (gõ vào là tự lưu). Mọi lần ghi xếp hàng, đóng sheet thì chờ ghi xong. Kéo từ thanh nắm luôn đóng được sheet (trước đây nội dung cuộn xuống vài px là không kéo được).
- `src/screens/SavedWords.tsx`: nhãn "Cụm", tô từ/cụm trong câu, hiện nghĩa tự ghi.
- `e2e/lyrics.spec.ts`: thêm test chọn cụm, ghi nghĩa, tìm theo nghĩa, sửa nghĩa. Unit 111/111, e2e 13/13.
- Ghi chú: chạy riêng một test e2e (`-g`) thì test "manual scroll" lỗi, đã lỗi như vậy từ trước (chạy cả bộ thì qua). Một bản `vite preview` cũ để lại khoá ở cổng 4173, phải chạy Playwright với `--bypass-lock` (không sửa config).
- Người dùng duyệt 2026-12-07, đã commit và push. Việc còn dở: thử trên iPhone.

## Chạy Whisper cho audio của người dùng (theo Q6)

Khi người dùng gõ **"Chạy Whisper cho <Volume/Lesson>"** (vd. "Chạy Whisper cho Volume 1 Lesson 02–10"), làm như sau, không hỏi lại:

- Gốc audio: `audio/EffortlessEnglishClub.vn/EffortlessEnglishClub.vn/` (khoảng 3,4 GB, 485 MP3, tên file không trùng). Cấu trúc: `(Level N) …/(Volume N) …/Lesson NN/*.mp3`. Mỗi lesson thường có 4 MP3 (`main`, `vb`, `ms A`, `ms B`).
  - Volume 1 = `(Level 2) Original Course/(Volume 1) Original English Lessons` (39 lesson, 164 MP3, 28,9 giờ).
  - Các volume khác: 2 Flow, 3 Business (Level 2), 4 Power (Level 3), 5 Real (Level 4), 6 VIP (Level 5).
- Lệnh cho một lesson (chạy nền, mỗi lesson một lệnh, **không** dùng `--compress`, để file JSON nằm ngay cạnh MP3):
  `python tools/transcribe.py "<đường dẫn Lesson NN>"`
- Script chỉ đọc đúng thư mục được chỉ định (không vào thư mục con) và tự bỏ qua MP3 đã có `.json`.
- Tốc độ: nhanh khoảng 4 lần thời lượng audio (`small.en`, CPU); Volume 1 mất khoảng 7 giờ.
- Chạy xong: kiểm tra từng JSON bằng `npm run check-transcript -- "<file.json>"`, rồi ghi lesson đã xong vào bảng dưới.
- Người dùng tự chạy được bằng PowerShell (không tốn token), xem lệnh vòng lặp trong README, mục "Tạo phụ đề bằng Whisper".

| Volume | Lesson đã có phụ đề | Ghi chú |
|---|---|---|
| 1 | 01 (2026-12-04) | 4 file, 38,6 phút audio, chạy 10 phút (nhanh 3,2–4,3x), JSON hợp lệ |
| 1 | 02–10 (2026-12-05) | 38 file, chạy 107 phút (mỗi lesson 9–18 phút), 38/38 JSON hợp lệ |
| 1 | 11–20 (2026-12-07) | 46 file, chạy 149 phút (mỗi lesson 8–19 phút), 46/46 JSON hợp lệ |
| 1 | 21–39 (2026-12-07) | 76 file, chạy 256 phút (mỗi lesson 7–20 phút), 76/76 JSON hợp lệ. **Volume 1 xong: 164/164 MP3 có JSON** |

### 2026-12-04 · Sửa nhỏ sau Phase 4
- Chặn zoom trên iPhone (chạm 2 lần và dùng 2 ngón): viewport `maximum-scale=1, user-scalable=no`, CSS `touch-action: manipulation`, chặn sự kiện `gesture*` và `touchmove` nhiều ngón trong `main.tsx`. Ô nhập chữ ≥16px để iOS không tự zoom khi gõ. Cỡ chữ phụ đề sẽ chỉnh trong app (Phase 6b).

### 2026-12-05 · Sửa lỗi sau Phase 5: iPhone chỉ phát được khoảng 15 giây
- Nguyên nhân: cứ 5 giây app lưu vị trí bằng cách ghi lại cả bản ghi tập (kể cả Blob MP3). Trên iOS việc này thay file Blob, nên audio đang phát từ object URL cũ bị dừng khi hết phần đã tải sẵn.
- Sửa: DB lên v2, thêm store `positions` (id → giây). `savePosition` chỉ ghi vào đó; `getEpisode`/`listEpisodes` ghép vị trí từ store này (nếu chưa có thì dùng `position` cũ trong bản ghi); `deleteEpisode` xoá cả hai. Thêm test chống lỗi tái phát. 53 test đạt.

### 2026-12-05 · Bỏ chỉnh tốc độ phát (Q7)
- Người dùng không cần nghe nhanh/chậm. Đã bỏ nút tốc độ ở Trình phát (3 nút ±15 / ▶︎ căn giữa), bỏ "· 1.0×" ở thẻ "Đang nghe dở", bỏ `SPEEDS`/`nextSpeed`/`formatRate`, `cycleRate`/`setRate` và cài đặt `pe.rate`. 50 test đạt. Đã ghi Q7 vào PLAN.md mục 9.
