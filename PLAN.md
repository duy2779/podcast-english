# Podcast English: kế hoạch chi tiết (PWA)

> Trạng thái: **bản nháp chờ duyệt**. Chưa viết code.
> Giao diện mẫu: xem canvas thiết kế (link trong tin nhắn của Claude).

## 1. Mục tiêu

Web app cài lên màn hình chính iPhone (PWA) để học tiếng Anh qua podcast:

1. Phát file MP3 import từ app Files. Có play/pause, tua, nhảy ±15 giây, và vẫn phát khi khóa màn hình.
2. Màn hình phụ đề giống lời bài hát trên Spotify: phụ đề tự cuộn theo audio và tô sáng **dòng** cùng **từ** đang được đọc. Chạm vào một dòng để nhảy tới đoạn đó.
3. Chạm vào một từ để mở từ điển: định nghĩa, phiên âm, nút nghe phát âm, ví dụ, câu gốc trong podcast. Có nút lưu từ.
4. Dùng cá nhân, không qua App Store, chạy offline sau lần mở đầu tiên.

**Ngoài phạm vi bản 1:** đồng bộ giữa nhiều máy, tải podcast từ RSS/URL, chạy Whisper ngay trên điện thoại, dịch cả câu sang tiếng Việt (chỉ dịch nghĩa từng từ, ở Phase 7b).

## 2. Kiến trúc

| Phần | Lựa chọn | Lý do |
|---|---|---|
| Build | **Vite + TypeScript** | Nhanh, ít cấu hình. Máy đã có Node 22 |
| UI | **Preact** (~4 KB) | Nhẹ hơn React, render nhanh danh sách hàng nghìn từ |
| PWA | `vite-plugin-pwa` (Workbox) | Tự sinh service worker và manifest, cache toàn bộ app để chạy offline |
| Lưu trữ | **IndexedDB** (thư viện `idb`) | Lưu được file MP3 lớn (Blob), phụ đề, vị trí nghe, từ đã lưu |
| Audio | Thẻ `<audio>` + **Media Session API** | Hiện nút điều khiển và tên bài trên màn hình khóa iOS |
| Test logic | **Vitest** | TDD cho phần lõi: đọc phụ đề, tìm từ đang phát, chuẩn hoá từ |
| Test giao diện | **Playwright (WebKit)** | WebKit là engine của Safari, chạy được trên Windows, giả lập màn hình iPhone |
| Hosting | **GitHub Pages** + GitHub Actions | Miễn phí, có HTTPS (iOS bắt buộc HTTPS để cài PWA) |

### Cấu trúc thư mục dự kiến

```
podcast-english-pwa/
├─ index.html
├─ public/            icon, manifest
├─ src/
│  ├─ core/           logic thuần, có test: transcript.ts, sync.ts, words.ts, srt.ts
│  ├─ storage/        db.ts (IndexedDB)
│  ├─ audio/          player.ts (audio + Media Session)
│  ├─ dictionary/     api.ts (dictionaryapi.dev + cache)
│  ├─ screens/        Library, Player, Lyrics, WordSheet, SavedWords
│  └─ main.tsx
├─ tools/
│  └─ transcribe.py   script Whisper chạy trên Windows
├─ samples/           phụ đề mẫu
├─ tests/e2e/         Playwright
└─ README.md
```

## 3. Định dạng phụ đề (timestamp theo từng từ)

File `<tên-podcast>.json` đặt cạnh file `.mp3` cùng tên:

```json
{
  "version": 1,
  "language": "en",
  "title": "Episode 12 – Small habits",
  "audioFile": "episode-12.mp3",
  "duration": 1834.2,
  "segments": [
    {
      "start": 12.40,
      "end": 16.85,
      "text": "Most of us think change has to be dramatic.",
      "words": [
        { "w": "Most",     "s": 12.40, "e": 12.62 },
        { "w": "of",       "s": 12.62, "e": 12.71 },
        { "w": "us",       "s": 12.71, "e": 12.90 },
        { "w": "dramatic.", "s": 16.10, "e": 16.85 }
      ]
    }
  ]
}
```

- Thời gian tính bằng **giây** (số thập phân).
- `w` giữ nguyên dấu câu để hiển thị. Khi tra từ điển, app tự bỏ dấu câu, chuyển về chữ thường và bỏ đuôi `'s`.
- **App cũng đọc được SRT/VTT** (chỉ có thời gian theo dòng). Khi đó thời gian của từng từ được chia theo độ dài chữ, nên tô sáng theo từ sẽ kém chính xác hơn.

## 4. Tạo phụ đề bằng Whisper (chạy một lần trên Windows)

- `tools/transcribe.py` dùng **faster-whisper**: chạy được trên CPU, không cần cài ffmpeg riêng, và có `word_timestamps=True`.
- Cài đặt: `pip install faster-whisper`.
- Cách chạy: `python tools/transcribe.py "D:\Podcasts\episode-12.mp3" --model small.en`. Lệnh này xuất file `episode-12.json` theo định dạng ở mục 3.
- Model gợi ý: `small.en` cân bằng giữa tốc độ và độ chính xác. `medium.en` chính xác hơn nhưng chậm hơn. Có thể thêm `--srt` để xuất kèm file SRT.
- Ghi chú về tốc độ sẽ được đo thật và ghi vào README khi làm.

## 5. Chi tiết từng màn hình

### 5.1 Thư viện
- Danh sách tập: tên, thời lượng, thanh tiến độ đã nghe, nhãn "Chưa có phụ đề" nếu thiếu file JSON.
- Nút **＋ Import**: chọn nhiều file cùng lúc (`.mp3`, `.json`, `.srt`, `.vtt`). App tự ghép MP3 với phụ đề có cùng tên file.
- Vuốt để xoá một tập. Có thẻ "Từ đã lưu".
- Khi chưa có tập nào: hướng dẫn 2 bước (tạo phụ đề bằng script, rồi import).

### 5.2 Trình phát
- Tên tập, thanh tua có thời gian, nút ⏮15s / ▶︎ / ⏭15s. Không có chỉnh tốc độ (Q7).
- Thẻ xem trước phụ đề (3 dòng quanh vị trí đang phát). Chạm vào thẻ để mở toàn màn hình phụ đề.
- Lưu vị trí nghe mỗi 5 giây và khi rời app, mở lại sẽ nghe tiếp từ chỗ cũ.
- Media Session: tên tập và nút play/tua hiện trên màn hình khóa.

### 5.3 Phụ đề (kiểu Spotify)
- Chữ lớn, nền màu đậm. Dòng đã qua mờ, dòng đang phát sáng rõ.
- Trong dòng đang phát: các từ đã đọc màu trắng, **từ đang đọc có nền màu nhấn**, các từ chưa đọc mờ hơn.
- Dòng đang phát luôn được cuộn tới khoảng 1/3 chiều cao màn hình. Highlight cập nhật theo `requestAnimationFrame`, vì sự kiện `timeupdate` chỉ khoảng 4 lần/giây nên highlight từ sẽ bị giật.
- Khi người dùng tự cuộn, tạm dừng tự động cuộn và hiện nút **"↓ Về đoạn đang phát"**.
- Không hiện mốc thời gian trên từng dòng (Q8). **Chạm vào một dòng thì nhảy audio tới dòng đó.** Chạm từ để mở từ điển (Phase 7) cần chốt lại cách phân biệt với chạm dòng (Q8).
- Thanh điều khiển gọn ở cuối màn hình: tua, play/pause, nút **lặp lại câu** (A-B một dòng, hữu ích để luyện nghe).

### 5.4 Từ điển (bottom sheet)
- Kéo lên từ dưới, phụ đề vẫn thấy phía sau. Mặc định **tạm dừng audio** khi mở và phát tiếp khi đóng (Q2).
- Hiển thị: từ, phiên âm IPA, nút 🔊 phát âm (audio từ API, nếu không có thì dùng giọng đọc của iOS), các nghĩa theo từ loại, ví dụ, từ đồng nghĩa.
- **"Trong podcast"**: câu gốc có chứa từ (không có nút nghe lại câu, xem Q11). Chạm từ liền bên để chọn **cụm từ** (Phase 10).
- Ô **"Nghĩa của bạn"**: tự ghi nghĩa cho từ hoặc cụm (Phase 10).
- Nút **Lưu từ** (ghi lại từ, câu ngữ cảnh, tập, thời điểm).
- Khi offline hoặc API không có từ: dùng bản đã cache nếu có. Nếu không, hiện hướng dẫn "Nhấn giữ vào từ → **Tra cứu**" để dùng từ điển có sẵn trên iPhone.
- Nguồn: `https://api.dictionaryapi.dev/api/v2/entries/en/<word>`. Mọi kết quả đều được cache trong IndexedDB.

### 5.5 Từ đã lưu
- Danh sách từ và cụm từ kèm câu ngữ cảnh, tên tập và nghĩa tự ghi. Chạm vào để mở lại từ điển. Không có nút nghe lại câu (Q11).
- Bản 1 chưa có flashcard hay ôn tập (có thể làm sau).

## 6. Lưu trữ (IndexedDB)

| Store | Nội dung |
|---|---|
| `episodes` | id, title, audio (Blob), transcript, duration, position, addedAt |
| `dictionary` | word → JSON trả về từ API (cache) |
| `savedWords` | word, episodeId, segmentIndex, time, sentence, savedAt |

- Gọi `navigator.storage.persist()` để xin không bị xoá dữ liệu. PWA đã thêm vào màn hình chính không bị áp quy tắc xoá dữ liệu sau 7 ngày của Safari.
- Hiện dung lượng đã dùng trong phần Cài đặt.

## 7. Chia phase (mỗi phase vừa một phiên làm việc, xong phải được bạn duyệt mới làm tiếp)

### Cách làm việc để tiết kiệm token (gói Pro)

1. **Mỗi phase là một phiên chat mới.** Mở phiên mới và gõ: `Làm Phase N theo podcast-english-pwa/PLAN.md`. Phiên mới chỉ cần đọc `PLAN.md` và `PROGRESS.md`, không phải mang theo cả cuộc trò chuyện cũ nên tốn ít token hơn nhiều.
2. Cuối mỗi phase, Claude **cập nhật `PROGRESS.md`**: đã làm gì, các file đã tạo, cách bạn kiểm tra, việc còn dở. Nếu hết token giữa chừng, phiên sau đọc file này để làm tiếp.
3. Claude **dừng ở cuối mỗi phase** và đưa ra danh sách để bạn kiểm tra. Bạn duyệt xong mới sang phase tiếp theo.
4. Phase nào có dấu ✂️ là phase lớn. Nếu thấy sắp hết token, có thể tách nó làm 2 phiên (a/b) như ghi bên dưới.
5. Mẹo: gõ `/compact` khi cuộc trò chuyện dài. Phase nhỏ, ít phải suy nghĩ (0, 1, 3, 8) có thể chọn model rẻ hơn.

### Danh sách phase

Cỡ phase: **S** = nhỏ (khoảng nửa phiên), **M** = vừa (khoảng 1 phiên), **L** = lớn (có thể cần 2 phiên).

---

**Phase 0 · Khung dự án** (S)
- Làm: tạo dự án Vite + Preact + TypeScript, cài `vite-plugin-pwa`, manifest, icon tạm, khung điều hướng 5 màn hình (màn hình trống), màu và font theo thiết kế, cài Vitest.
- Bạn kiểm tra: chạy `npm run dev`, mở trong trình duyệt, chuyển qua lại được giữa các màn hình trống, nền tối đúng màu.
- Không làm: logic thật, IndexedDB, audio.

**Phase 1 · Đăng lên mạng và cài lên iPhone** (S, cần bạn thao tác)
- Làm: workflow GitHub Actions để tự deploy lên GitHub Pages, hướng dẫn từng bước tạo repo và bật Pages.
- Bạn tự làm: tạo tài khoản/repo GitHub, push code. Trên iPhone: mở link trong Safari, chọn Chia sẻ → Thêm vào Màn hình chính.
- Bạn kiểm tra: icon app nằm trên màn hình chính, mở toàn màn hình, **bật chế độ máy bay vẫn mở được**.
- Làm sớm để mọi phase sau đều thử được trên iPhone thật.

**Phase 2 · Lõi phụ đề (TDD)** (M)
- Làm: kiểu dữ liệu ở mục 3; đọc và kiểm tra file JSON; đọc SRT/VTT và chia thời gian cho từng từ; tìm dòng và từ đang phát theo thời gian (tìm kiếm nhị phân); chuẩn hoá từ để tra từ điển (bỏ dấu câu, `'s`, chữ hoa); file mẫu `samples/sample.json`.
- Bạn kiểm tra: chạy `npm test`, tất cả test đều đạt (Claude dán kết quả). Mở `samples/sample.json` xem định dạng có dễ hiểu không.
- Chưa có giao diện. Đây là phần quan trọng nhất cho việc đồng bộ.

**Phase 3 · Script Whisper** (S)
- Làm: `tools/transcribe.py` (faster-whisper, xuất JSON theo mục 3, tuỳ chọn xuất kèm SRT), hướng dẫn cài đặt trên Windows. Thêm tuỳ chọn `--compress` nén MP3 xuống 64 kbps mono (giọng nói vẫn rõ, file nhỏ còn khoảng một nửa) để đỡ tốn chỗ trên iPhone; chạy được cho cả thư mục.
- Bạn tự làm: chép 1 file MP3 podcast thật vào thư mục dự án (đoạn ngắn 2–5 phút là đủ).
- Bạn kiểm tra: chạy script ra file JSON. Claude dùng code ở Phase 2 kiểm tra file JSON đó và báo thời gian chạy.
- Từ đây bạn đã có dữ liệu thật để thử các phase sau.

**Phase 4 · Import + Thư viện + lưu trữ** (M)
- Làm: IndexedDB (các store ở mục 6), nút ＋ Import chọn nhiều file, tự ghép MP3 với phụ đề cùng tên, danh sách tập, nhãn "Chưa có phụ đề", xoá tập, màn hình trống có hướng dẫn, xin quyền lưu trữ lâu dài. README có hướng dẫn chép thư mục MP3 + phụ đề từ máy tính Windows sang app Files trên iPhone (iCloud Drive, Google Drive/OneDrive, hoặc USB).
- Bạn kiểm tra (trên iPhone): import MP3 + JSON từ Files, tắt hẳn app rồi mở lại vẫn còn, xoá được một tập.

**Phase 5 · Trình phát** (M)
- Làm: màn hình Trình phát và trình phát thu nhỏ, play/pause, thanh tua, ±15 giây, lưu vị trí nghe, Media Session (màn hình khóa).
- Bạn kiểm tra: nghe khi khóa màn hình, bấm play/pause và tua từ màn hình khóa, mở lại app nghe tiếp đúng chỗ.

**Phase 6 · Phụ đề đồng bộ** (L ✂️, cần chốt Q1 trước)
- **6a:** hiển thị phụ đề, highlight dòng và từ theo `requestAnimationFrame`, chạm mốc thời gian để tua, khung xem trước phụ đề ở màn Trình phát.
- **6b:** nút lặp lại câu, chỉnh cỡ chữ, test Playwright WebKit. (Tự cuộn và nút "Về đoạn đang phát" đã làm sớm ở 6a theo yêu cầu.)
- Bạn kiểm tra (trên iPhone, dùng phụ đề thật từ Phase 3): highlight khớp tiếng nói, không giật, cuộn mượt, tua đúng chỗ. Ngoài ra có test Playwright WebKit.

**Phase 7 · Từ điển** (M, cần chốt Q2, Q3 trước)
- Làm: bottom sheet từ điển, gọi dictionaryapi.dev và cache, phát âm (audio từ API, nếu không có thì dùng giọng đọc của iOS), câu gốc kèm nút nghe lại, xử lý khi offline hoặc không tìm thấy từ (hướng dẫn "Tra cứu"), tự tạm dừng audio khi mở (theo Q2).
- Bạn kiểm tra: chạm từ ra đúng nghĩa; tra lại cùng từ khi offline vẫn hiện; từ không có trong từ điển thì hiện thông báo dễ hiểu.

**Phase 7b · Nghĩa tiếng Việt** (M)
- Làm: tìm và so sánh các nguồn từ điển Anh–Việt mở, dùng được offline. Ứng viên: dữ liệu của Free Vietnamese Dictionary Project (OVDP), và phần dịch tiếng Việt trong Wiktionary. Kiểm tra giấy phép, dung lượng, chất lượng, rồi chuyển thành file gọn nhúng vào app (tải một lần, dùng offline). Sheet từ điển có **2 tab: "Tiếng Anh" và "Tiếng Việt"** (Q10). Mỗi lần mở sheet luôn mở tab Tiếng Anh trước (không nhớ tab đã chọn lần trước). Phần trên cùng (từ, IPA, nút 🔊) và thẻ "Trong podcast" dùng chung cho cả 2 tab, chỉ phần nghĩa đổi theo tab. Tab Tiếng Việt: các nghĩa tiếng Việt theo từ loại; từ không có trong từ điển Anh–Việt thì hiện thông báo dễ hiểu kèm hướng dẫn "Tra cứu".
- Bạn kiểm tra: mở sheet luôn thấy tab Tiếng Anh trước; chuyển sang tab Tiếng Việt xem được nghĩa; tra khoảng 20 từ trong podcast thật, nghĩa tiếng Việt đúng và dễ hiểu; tra được khi offline; app không nặng quá mức.
- Claude báo cáo các nguồn tìm được và chờ bạn chọn **trước khi** nhúng.

**Phase 8 · Từ đã lưu** (S)
- Làm: nút Lưu từ trong sheet từ điển, màn hình Từ đã lưu (tìm kiếm, nghe lại câu gốc, xoá).
- Bạn kiểm tra: lưu vài từ, tìm được, nghe lại đúng câu gốc.

**Phase 9 · Hoàn thiện** (M)
- Làm: rà theo chuẩn iOS (skill `ios-review`), khả năng truy cập, vùng an toàn của màn hình, chế độ sáng (nếu Q4 chọn có), màn Cài đặt (dung lượng đã dùng), README đầy đủ, test e2e Playwright cho cả luồng.
- Bạn kiểm tra: dùng app một buổi học thật và ghi lại những chỗ khó dùng.

**Phase 10 · Cụm từ và nghĩa tự ghi** (M, theo Q11)
- Làm: trong sheet từ điển, các từ của câu "Trong podcast" chạm được. Chạm từ liền trước/liền sau để nối dài cụm, chạm từ ở đầu/cuối cụm để bỏ bớt, chạm từ không liền kề thì chọn lại từ đó. Chỉ chọn từ liền nhau (tối đa 8 từ). Có cụm thì tra cả cụm (dictionaryapi.dev có một số cụm), 🔊 đọc cả cụm, Lưu lưu cả cụm. Ô "Nghĩa của bạn" để tự ghi nghĩa; gõ nghĩa thì tự lưu từ/cụm. Màn Từ đã lưu: nhãn "Cụm", tô từ/cụm trong câu, hiện nghĩa tự ghi, tìm được theo nghĩa tự ghi. Dữ liệu: thêm `wordCount` và `note` vào `savedWords` (từ đã lưu cũ vẫn dùng được).
- Bạn kiểm tra: chọn và lưu được cụm "look forward to"; tự ghi nghĩa rồi mở lại vẫn còn; Từ đã lưu hiện cụm có nhãn "Cụm" và nghĩa tự ghi.

---

**Sau Phase 5** bạn đã có app nghe podcast dùng được. **Sau Phase 7** là có đủ 3 tính năng chính.
Các quyết định Q1–Q4 đã chốt ở mục 9.

## 8. Skill dùng trong dự án

**Đã có sẵn:**
- `tdd`: viết test trước cho phần lõi (giai đoạn 2).
- `frontend-design`: định hướng thẩm mỹ khi dựng giao diện.
- `mobile-app-design:ios-screens` / `ios-review`: quy ước iOS (vùng an toàn, nút ≥44pt, Dynamic Type, chế độ tối). Dùng để rà lại giao diện PWA.
- `prototype`: thử nhanh cách tương tác (chạm từ hay chạm dòng) nếu cần.
- `run`: chạy app và xem trước trong trình duyệt.

**Gợi ý cài thêm** (từ skills.sh, nguồn uy tín, nhiều lượt cài):
- `anthropics/skills@webapp-testing` (221K lượt cài): test web app bằng Playwright.
- `vercel-labs/agent-skills@web-design-guidelines` (937K): rà giao diện web theo chuẩn, gồm cả khả năng truy cập.
- `alinaqi/maggy@pwa-development` (4.9K, tác giả cá nhân): tham khảo về PWA. Ít lượt cài hơn, nên đọc kỹ trước khi dùng.
- `openclaw/openclaw@openai-whisper` (4.7K): hướng dẫn Whisper. Không bắt buộc, vì script faster-whisper đơn giản.

## 9. Quyết định đã chốt (2026-12-03)

- **Q1:** chạm vào **từ** thì mở từ điển, chạm vào **mốc thời gian** phía trên mỗi dòng thì tua tới dòng đó.
- **Q2:** mở từ điển thì **tự tạm dừng audio**, đóng lại thì phát tiếp.
- **Q3:** **có nghĩa tiếng Việt**, dùng nguồn Anh–Việt mở nhúng offline (Phase 7b).
- **Q4:** **chỉ giao diện tối** như mẫu.
- **Q5 (2026-12-04):** **giữ Import**, không đóng gói MP3 vào app. Tổng audio hơn 3 GB, vượt giới hạn khoảng 1 GB của GitHub Pages. Import một lần cả thư mục từ app Files. App đăng công khai được (không kèm MP3).
- **Q6 (2026-12-04):** phụ đề tạo bằng Whisper **lưu cạnh file MP3** trong thư mục audio của người dùng (mỗi MP3 một file `.json` cùng tên). Khi dùng, import cả MP3 lẫn phụ đề của một lesson cùng lúc, app tự ghép theo tên (đã có ở Phase 4). **Không** đóng gói phụ đề lên GitHub, **không** tải audio từ cloud. Hiện chỉ chạy Whisper cho Volume 1 / Lesson 01; các lesson khác người dùng quyết định sau khi app xong.
- **Q7 (2026-12-05):** **bỏ chỉnh tốc độ phát** (nghe nhanh/chậm), người dùng không cần. Audio luôn phát ở 1×. Phase 6b cũng không có nút tốc độ.
- **Q8 (2026-12-05):** **bỏ mốc thời gian** trên từng dòng phụ đề (thay Q1). Chạm vào dòng thì tua tới dòng đó. Cách chạm từ đã chốt ở Q9.
- **Q9 (2026-12-05):** **chạm 2 bước**. Chạm dòng khác: tua tới dòng đó. Chạm một từ trong dòng **đang phát**: mở từ điển. Tra từ ở dòng khác thì chạm 2 lần (lần 1 tua, lần 2 tra).
- **Q10 (2026-12-05):** sheet từ điển có **2 tab: Tiếng Anh và Tiếng Việt**, mỗi lần mở luôn mở tab **Tiếng Anh** trước (thay cách cũ là hiện nghĩa Việt ở đầu sheet).
- **Q11 (2026-12-07):** **bỏ nút nghe lại câu gốc** (trong sheet từ điển và Từ đã lưu), vì xoá tập thì không nghe được nữa. Thêm **cụm từ** (chọn các từ liền nhau trong câu) và ô **tự ghi nghĩa** (Phase 10).
