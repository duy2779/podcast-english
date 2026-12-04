# Tiến độ dự án Podcast English (PWA)

> Mỗi phiên làm việc: đọc `PLAN.md` (mục 7) và file này trước khi bắt đầu.
> Cuối mỗi phase: cập nhật bảng và nhật ký bên dưới, rồi **dừng lại chờ người dùng duyệt**.

## Trạng thái

| Phase | Tên | Trạng thái |
|---|---|---|
| 0 | Khung dự án | ✅ Đã duyệt |
| 1 | Đăng lên mạng và cài lên iPhone | ✅ Đã duyệt |
| 2 | Lõi phụ đề (TDD) | ✅ Đã duyệt |
| 3 | Script Whisper | ⏳ Chưa làm |
| 4 | Import + Thư viện + lưu trữ | ⏳ Chưa làm |
| 5 | Trình phát | ⏳ Chưa làm |
| 6a | Phụ đề: hiển thị, highlight, tua | ⏳ Chưa làm |
| 6b | Phụ đề: tự cuộn, lặp câu, cỡ chữ | ⏳ Chưa làm |
| 7 | Từ điển | ⏳ Chưa làm |
| 7b | Nghĩa tiếng Việt | ⏳ Chưa làm |
| 8 | Từ đã lưu | ⏳ Chưa làm |
| 9 | Hoàn thiện | ⏳ Chưa làm |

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
