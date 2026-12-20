// Choose a built-in avatar or upload your own picture.
// The picture is cropped to a square and shrunk in the browser (256x256 JPEG) before it is sent,
// then saved in MongoDB by PUT /api/users/me/avatar.
import { useRef, useState } from 'react';
import { Upload, RotateCcw } from 'lucide-react';
import { PRESETS } from './avatars';
import { Avatar } from './ui';

export function resizeImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return reject(new Error('Please choose a JPG, PNG or WebP image.'));
    if (file.size > 8 * 1024 * 1024) return reject(new Error('That file is bigger than 8 MB.'));
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image.')); };
    img.src = url;
  });
}

// value: 'preset:<key>' | 'photo:...' | ''   onPreset(key|'')   onPhoto(dataUrl)
export default function AvatarPicker({ user, value, onPreset, onPhoto, allowUpload = true, busy = false, previewSrc }) {
  const fileRef = useRef(null);
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setErr('');
    try { onPhoto(await resizeImage(f)); } catch (x) { setErr(x.message); }
  };
  const selected = value?.startsWith('preset:') ? value.slice(7) : null;
  return (
    <div className="col gap-16">
      <div className="row gap-16 wrap">
        {previewSrc
          ? <span className="av" style={{ width: 88, height: 88 }}><span className="av-inner"><img src={previewSrc} alt="Your new picture" /></span></span>
          : <Avatar user={{ ...user, avatar: value }} size={88} />}
        <div className="col gap-8">
          {allowUpload && (
            <>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
                <Upload size={16} />{busy ? 'Uploading...' : 'Upload your photo'}
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} data-testid="photo-input" />
            </>
          )}
          {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onPreset('')} disabled={busy}><RotateCcw size={16} />Use my initials</button>}
        </div>
      </div>
      {err && <div className="alert alert-error">{err}</div>}
      <div>
        <p className="label">Or pick an avatar</p>
        <div className="avatar-grid" role="radiogroup" aria-label="Avatars">
          {PRESETS.map((p) => (
            <button key={p.key} type="button" role="radio" aria-checked={selected === p.key} title={p.label} data-preset={p.key}
              className={`avatar-option ${selected === p.key ? 'selected' : ''}`} onClick={() => onPreset(p.key)} disabled={busy}>
              <Avatar user={{ _id: p.key, name: p.label, avatar: `preset:${p.key}` }} size={56} title={p.label} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
