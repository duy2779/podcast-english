import { useEffect, useState } from 'preact/hooks';
import { href } from '../core/router';
import { formatBytes } from '../core/storageInfo';
import { requestPersistentStorage, storageSummary, type StorageSummary } from '../storage/db';

interface Estimate {
  usage: number;
  quota: number;
}

export function Settings() {
  const [sum, setSum] = useState<StorageSummary | null>(null);
  const [est, setEst] = useState<Estimate | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    storageSummary().then(setSum).catch(() => {});
    navigator.storage
      ?.estimate?.()
      .then((e) => setEst({ usage: e.usage ?? 0, quota: e.quota ?? 0 }))
      .catch(() => {});
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(false));
  }, []);

  const askPersist = async () => setPersisted(await requestPersistentStorage());
  const pct = est && est.quota > 0 ? Math.min(100, (est.usage / est.quota) * 100) : 0;

  return (
    <main class="screen">
      <div class="topbar">
        <a class="back-link" href={href('library')}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          Thư viện
        </a>
      </div>
      <h1 class="title">Cài đặt</h1>

      <section class="settings-group" aria-labelledby="st-storage">
        <h2 id="st-storage" class="section-title">Dung lượng</h2>
        <div class="settings-card">
          <div class="settings-row">
            <span>Đã dùng</span>
            <span class="value">{est ? formatBytes(est.usage) : '—'}</span>
          </div>
          {est && est.quota > 0 && (
            <div class="usage-bar" role="img" aria-label={`Đã dùng ${Math.round(pct)}% chỗ trống cho phép`}>
              <span style={{ width: `${Math.max(pct, 1)}%` }} />
            </div>
          )}
          <div class="settings-row">
            <span>Audio ({sum?.episodes ?? '—'} tập)</span>
            <span class="value">{sum ? formatBytes(sum.audioBytes) : '—'}</span>
          </div>
          <div class="settings-row">
            <span>Từ đã lưu</span>
            <span class="value">{sum?.savedWords ?? '—'}</span>
          </div>
          <div class="settings-row">
            <span>Từ đã tra (dùng được offline)</span>
            <span class="value">{sum?.dictionary ?? '—'}</span>
          </div>
        </div>
        {est && est.quota > 0 && (
          <p class="settings-note">Còn trống khoảng {formatBytes(Math.max(0, est.quota - est.usage))} cho app. Số liệu do iPhone ước tính.</p>
        )}
      </section>

      <section class="settings-group" aria-labelledby="st-keep">
        <h2 id="st-keep" class="section-title">Giữ dữ liệu</h2>
        <div class="settings-card">
          <div class="settings-row">
            <span>Không tự xoá dữ liệu</span>
            {persisted ? (
              <span class="value ok">Đã bật</span>
            ) : (
              <button class="pill-btn" onClick={askPersist}>
                Bật
              </button>
            )}
          </div>
        </div>
        <p class="settings-note">
          {persisted
            ? 'iPhone sẽ không tự xoá audio và từ đã lưu khi máy thiếu chỗ.'
            : 'Chưa bật: khi máy thiếu chỗ, iPhone có thể xoá dữ liệu của app. App đã thêm vào màn hình chính thường được bật tự động.'}
        </p>
      </section>
    </main>
  );
}
