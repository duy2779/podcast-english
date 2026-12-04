"""Create word-timed transcripts (PLAN.md section 3) for podcast audio with faster-whisper.

Usage:
    python tools/transcribe.py "D:\\Podcasts\\episode-12.mp3"
    python tools/transcribe.py "D:\\Podcasts" --compress --srt
    python tools/transcribe.py --help

Each input audio gets a <name>.json (and <name>.srt with --srt).
With --compress, a 64 kbps mono <name>.mp3 is written too. Outputs go to
--out, or to an "iphone" folder next to the input when --compress is used,
otherwise next to the input file. Copy that folder to the Files app.
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
import time
from pathlib import Path

AUDIO_EXTS = {".mp3", ".m4a", ".wav", ".aac", ".ogg", ".flac"}


def find_inputs(paths: list[str]) -> list[Path]:
    files: list[Path] = []
    for p in map(Path, paths):
        if p.is_dir():
            files += sorted(f for f in p.iterdir() if f.suffix.lower() in AUDIO_EXTS)
        elif p.is_file():
            files.append(p)
        else:
            sys.exit(f"Không tìm thấy: {p}")
    if not files:
        sys.exit("Không có file audio nào (.mp3, .m4a, .wav...)")
    return files


def fmt_srt_time(t: float) -> str:
    ms = round(t * 1000)
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def write_srt(segments: list[dict], path: Path) -> None:
    lines = []
    for i, seg in enumerate(segments, 1):
        lines += [str(i), f"{fmt_srt_time(seg['start'])} --> {fmt_srt_time(seg['end'])}", seg["text"], ""]
    path.write_text("\n".join(lines), encoding="utf-8")


def write_json(doc: dict, path: Path) -> None:
    """Pretty JSON with one word per line, like samples/sample.json."""
    d = lambda v: json.dumps(v, ensure_ascii=False)
    head = ",\n".join(f"  {d(k)}: {d(v)}" for k, v in doc.items() if k != "segments")
    segs = []
    for seg in doc["segments"]:
        words = ",\n".join(f'        {{ "w": {d(w["w"])}, "s": {w["s"]}, "e": {w["e"]} }}' for w in seg["words"])
        segs.append(
            "    {\n"
            f'      "start": {seg["start"]},\n      "end": {seg["end"]},\n'
            f'      "text": {d(seg["text"])},\n      "words": [\n{words}\n      ]\n    }}'
        )
    path.write_text(f'{{\n{head},\n  "segments": [\n' + ",\n".join(segs) + "\n  ]\n}\n", encoding="utf-8")


def compress(src: Path, dst: Path, bitrate: int = 64_000) -> None:
    """Re-encode to mono MP3 at `bitrate` using PyAV (installed with faster-whisper)."""
    import av

    with av.open(str(src)) as inp, av.open(str(dst), "w", format="mp3") as out:
        stream = out.add_stream("libmp3lame", rate=44100)
        stream.layout = "mono"
        stream.bit_rate = bitrate
        resampler = av.AudioResampler(format="s16p", layout="mono", rate=44100)
        for frame in inp.decode(audio=0):
            for f in resampler.resample(frame):
                out.mux(stream.encode(f))
        for f in resampler.resample(None):
            out.mux(stream.encode(f))
        out.mux(stream.encode(None))


ABBREVIATIONS = {"mr.", "mrs.", "ms.", "dr.", "st.", "vs.", "etc.", "e.g.", "i.e.", "u.s.", "jr.", "sr."}


def resegment(segments: list[dict], max_words: int = 22, max_pause: float = 1.2) -> list[dict]:
    """Rebuild lines so each one is a whole sentence, using word timestamps.

    A line ends after a word ending in . ? ! (not an abbreviation), before a
    pause longer than `max_pause`, or when it grows past `max_words` (then it
    is cut after the last comma, if any).
    """
    if any(not s["words"] for s in segments):
        return segments  # cannot rebuild without word times
    words = [w for s in segments for w in s["words"]]
    lines: list[list[dict]] = []
    cur: list[dict] = []

    def flush(n: int | None = None) -> None:
        nonlocal cur
        n = len(cur) if n is None else n
        if n:
            lines.append(cur[:n])
            cur = cur[n:]

    for i, w in enumerate(words):
        cur.append(w)
        token = w["w"].rstrip("\"'”’)]")
        nxt = words[i + 1] if i + 1 < len(words) else None
        if token.endswith((".", "?", "!", "…")) and token.lower() not in ABBREVIATIONS:
            flush()
        elif nxt and nxt["s"] - w["e"] > max_pause:
            flush()
        elif len(cur) >= max_words:
            commas = [j for j, x in enumerate(cur[:-1]) if x["w"].endswith((",", ";", ":"))]
            flush(commas[-1] + 1 if commas else None)
    flush()
    return [
        {"start": ws[0]["s"], "end": ws[-1]["e"], "text": " ".join(x["w"] for x in ws), "words": ws}
        for ws in lines
    ]


def transcribe(model, audio: Path, args) -> tuple[list[dict], float]:
    r2 = lambda x: round(float(x), 2)
    seg_iter, info = model.transcribe(
        str(audio),
        language=args.language,
        word_timestamps=True,
        vad_filter=not args.no_vad,
        beam_size=5,
    )
    segments = []
    for seg in seg_iter:
        words = []
        for w in seg.words or []:
            text = w.word.strip()
            if text:
                words.append({"w": text, "s": r2(w.start), "e": max(r2(w.end), r2(w.start))})
        text = seg.text.strip()
        if not text:
            continue
        start = words[0]["s"] if words else r2(seg.start)
        end = max(words[-1]["e"] if words else r2(seg.end), start)
        segments.append({"start": start, "end": end, "text": text, "words": words})
        pct = 100 * seg.end / info.duration if info.duration else 0
        print(f"\r  {pct:5.1f}%  {fmt_srt_time(seg.end)[:8]}", end="", flush=True)
    print()
    if not args.keep_lines:
        segments = resegment(segments)
    return segments, r2(info.duration)


def main() -> None:
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Tạo phụ đề có thời gian từng từ cho podcast (faster-whisper).")
    ap.add_argument("inputs", nargs="+", help="File audio hoặc thư mục chứa audio")
    ap.add_argument("--model", default="small.en", help="tiny.en, base.en, small.en (mặc định), medium.en, large-v3")
    ap.add_argument("--language", default="en")
    ap.add_argument("--srt", action="store_true", help="Xuất kèm file .srt")
    ap.add_argument("--compress", action="store_true", help="Nén audio xuống MP3 64 kbps mono")
    ap.add_argument("--out", help="Thư mục xuất (mặc định: cạnh file gốc, hoặc thư mục 'iphone' khi --compress)")
    ap.add_argument("--force", action="store_true", help="Làm lại cả file đã có phụ đề")
    ap.add_argument("--no-vad", action="store_true", help="Tắt lọc khoảng lặng (VAD)")
    ap.add_argument("--keep-lines", action="store_true", help="Giữ cách ngắt dòng của Whisper (mặc định: mỗi dòng một câu)")
    ap.add_argument("--threads", type=int, default=0, help="Số luồng CPU (0 = tự chọn)")
    args = ap.parse_args()

    files = find_inputs(args.inputs)
    model = None
    total_start = time.perf_counter()
    for i, audio in enumerate(files, 1):
        out_dir = Path(args.out) if args.out else (audio.parent / "iphone" if args.compress else audio.parent)
        out_dir.mkdir(parents=True, exist_ok=True)
        out_audio = out_dir / (audio.stem + ".mp3")
        json_path = out_dir / (audio.stem + ".json")
        print(f"[{i}/{len(files)}] {audio.name}")

        if args.compress and (args.force or not out_audio.exists()):
            t0 = time.perf_counter()
            compress(audio, out_audio)
            mb = lambda p: p.stat().st_size / 1e6
            print(f"  Nén: {mb(audio):.1f} MB -> {mb(out_audio):.1f} MB ({time.perf_counter() - t0:.0f} s)")
        elif not args.compress and out_dir != audio.parent and not out_audio.exists():
            shutil.copy2(audio, out_dir / audio.name)
            out_audio = out_dir / audio.name

        if json_path.exists() and not args.force:
            print(f"  Đã có {json_path.name}, bỏ qua (thêm --force để làm lại)")
            continue

        if model is None:
            from faster_whisper import WhisperModel

            print(f"  Tải model {args.model} (lần đầu sẽ tải về, hơi lâu)...")
            model = WhisperModel(args.model, device="cpu", compute_type="int8", cpu_threads=args.threads)

        t0 = time.perf_counter()
        segments, duration = transcribe(model, audio, args)
        took = time.perf_counter() - t0
        doc = {
            "version": 1,
            "language": args.language,
            "title": audio.stem,
            "audioFile": out_audio.name if out_audio.exists() else audio.name,
            "duration": duration,
            "segments": segments,
        }
        write_json(doc, json_path)
        if args.srt:
            write_srt(segments, json_path.with_suffix(".srt"))
        speed = duration / took if took else 0
        print(f"  Xong: {len(segments)} dòng, {took:.0f} s cho {duration / 60:.1f} phút audio (nhanh gấp {speed:.1f}x)")
        print(f"  -> {json_path}")

    print(f"Tổng thời gian: {time.perf_counter() - total_start:.0f} s")


if __name__ == "__main__":
    main()
