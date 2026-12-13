// Journal note editor: title and text (plus photos and a voice note when FEATURES.media is on).
import { state, actions, habitById, weekStart } from '../core/store.js';
import { todayKey, fmtMedium } from '../core/dates.js';
import { icon, esc, uid, habitVars, compressImage, fileToDataURL } from '../core/dom.js';
import { openSheet, toast, confirmDialog } from './overlays.js';
import { pickDate } from './calendar.js';
import { voiceHTML, toggleVoice, fmtDur } from './timeline.js';
import { FEATURES } from '../config.js';

const MAX_PHOTOS = 9;

export function openEntryEditor({ habitId = null, entry = null, date = null, autoPhoto = false }) {
  const h = habitById(entry ? entry.habitId : habitId);
  if (!h) return;
  const draft = entry ? JSON.parse(JSON.stringify(entry)) : {
    id: uid('e-'), habitId: h.id, date: date || (state.ui.selectedDate <= todayKey() ? state.ui.selectedDate : todayKey()),
    title: '', text: '', photos: [], audio: null, createdAt: new Date().toISOString(),
  };
  let rec = null;

  const photosHTML = () => `${draft.photos.map((src, i) => `<div class="ed-photo"><img src="${src}" alt=""><button data-x="rm-photo" data-i="${i}" aria-label="Remove photo">${icon('close')}</button></div>`).join('')}
    ${draft.photos.length < MAX_PHOTOS ? `<label class="ed-add">${icon('add_a_photo')}<input type="file" accept="image/*" multiple data-x="photos" aria-label="Add photos"></label>` : ''}`;

  const audioHTML = () => {
    if (rec) return `<div class="rec-row"><button class="rec-btn on" data-x="rec-stop" aria-label="Stop recording">${icon('stop')}</button><span class="grow">Recording…</span><span class="rec-time">0:00</span></div>`;
    if (draft.audio) return `<div class="row">${voiceHTML(`draft-${draft.id}`, draft.audio).replace('class="voice"', 'class="voice grow"').replace('data-act="voice-play"', 'data-x="play"')}<button class="icon-btn sm" data-x="rm-audio" aria-label="Remove voice note">${icon('delete')}</button></div>`;
    return `<div class="ed-tools"><button class="btn sm" data-x="rec">${icon('mic')}Record</button>
      <label class="btn sm" style="position:relative">${icon('audio_file')}Attach audio<input type="file" accept="audio/*" data-x="audio" style="position:absolute;inset:0;opacity:0" aria-label="Attach audio"></label></div>`;
  };

  const sheet = openSheet({
    className: 'full',
    style: habitVars(h.color),
    dismissible: false,
    html: `<div class="sheet-head" style="margin:0 -12px 8px">
        <button class="icon-btn sm" data-x="close" aria-label="Close">${icon('close')}</button>
        <h2>${entry ? 'Edit note' : 'New note'}</h2>
        <button class="pill-btn" data-x="save">Save</button></div>
      <div class="ed-meta"><span class="chip habit">${icon(h.icon)}${esc(h.name)}</span>
        <button class="chip" data-x="date">${icon('calendar_month')}<span class="d">${esc(fmtMedium(draft.date))}</span></button></div>
      <input class="ed-title" placeholder="Title" value="${esc(draft.title)}" maxlength="120">
      <textarea class="ed-text" placeholder="How did it go? Write about your progress…">${esc(draft.text)}</textarea>
      ${FEATURES.media ? `<div class="ed-section"><div class="field-label">Photos</div><div class="ed-photos">${photosHTML()}</div></div>
      <div class="ed-section"><div class="field-label">Voice note</div><div class="ed-audio">${audioHTML()}</div></div>` : ''}
      ${entry ? `<button class="btn danger block" style="margin-top:28px" data-x="delete">${icon('delete')}Delete note</button>` : ''}`,
    onMount: (api) => {
      const b = api.body;
      const sync = () => {
        draft.title = b.querySelector('.ed-title').value.trim();
        draft.text = b.querySelector('.ed-text').value.trim();
      };
      const drawPhotos = () => { b.querySelector('.ed-photos').innerHTML = photosHTML(); };
      const drawAudio = () => { b.querySelector('.ed-audio').innerHTML = audioHTML(); };
      const dirty = () => { sync(); return entry ? JSON.stringify(draft) !== JSON.stringify(entry) : !!(draft.title || draft.text || draft.photos.length || draft.audio); };

      b.addEventListener('click', async (e) => {
        const t = e.target.closest('[data-x]');
        if (!t) return;
        const x = t.dataset.x;
        if (x === 'close') {
          if (rec || (dirty() && !(await confirmDialog('Discard this note?', 'Your changes will be lost.', 'Discard')))) return;
          api.close();
        } else if (x === 'save') {
          sync();
          if (rec) return toast('Stop the recording first', { icon: 'mic' });
          if (!draft.title && !draft.text && !draft.photos.length && !draft.audio) return toast(FEATURES.media ? 'Add some text, a photo or a voice note' : 'Write something first', { icon: 'edit_note' });
          api.close();
          await actions.saveEntry(draft);
          toast(entry ? 'Note updated' : 'Note added to your journal', { icon: 'check_circle' });
        } else if (x === 'date') {
          const k = await pickDate({ value: draft.date, max: todayKey(), ws: weekStart(), title: 'Note date' });
          if (k) { draft.date = k; t.querySelector('.d').textContent = fmtMedium(k); }
        } else if (x === 'rm-photo') {
          draft.photos.splice(Number(t.dataset.i), 1); drawPhotos();
        } else if (x === 'rm-audio') {
          draft.audio = null; drawAudio();
        } else if (x === 'play') {
          toggleVoice(`draft-${draft.id}`, draft.audio);
        } else if (x === 'rec') {
          startRecording(drawAudio, b);
        } else if (x === 'rec-stop') {
          rec && rec.stop();
        } else if (x === 'delete') {
          if (await confirmDialog('Delete this note?', FEATURES.media ? 'Its text, photos and voice note will be removed.' : 'This note will be removed.')) {
            api.close();
            await actions.deleteEntry(entry.id);
            toast('Note deleted', { icon: 'delete' });
          }
        }
      });

      b.addEventListener('change', async (e) => {
        const t = e.target.closest('[data-x]');
        if (!t || !t.files || !t.files.length) return;
        if (t.dataset.x === 'photos') {
          const files = [...t.files].slice(0, MAX_PHOTOS - draft.photos.length);
          for (const f of files) {
            try { draft.photos.push(await compressImage(f)); } catch { toast(`Couldn't read ${f.name}`, { icon: 'error' }); }
          }
          drawPhotos();
        } else if (t.dataset.x === 'audio') {
          const f = t.files[0];
          const src = await fileToDataURL(f);
          const a = new Audio(src);
          a.addEventListener('loadedmetadata', () => { draft.audio = { src, duration: Number.isFinite(a.duration) ? a.duration : 0 }; drawAudio(); });
          a.addEventListener('error', () => toast("That audio file can't be played", { icon: 'error' }));
        }
      });

      if (autoPhoto && FEATURES.media) setTimeout(() => { const inp = b.querySelector('[data-x="photos"]'); inp && inp.click(); }, 50);
      else if (!entry) setTimeout(() => b.querySelector('.ed-title').focus(), 300);
    },
    onClose: () => { if (rec) rec.cancel(); },
  });

  async function startRecording(draw, body) {
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Recording isn\'t supported here. Attach an audio file instead.', { icon: 'mic_off' });
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch {
      return toast('Microphone unavailable. Attach an audio file instead.', { icon: 'mic_off', timeout: 3600 });
    }
    const mr = new MediaRecorder(stream);
    const chunks = [];
    const started = Date.now();
    let cancelled = false;
    mr.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
    mr.onstop = async () => {
      clearInterval(timer);
      stream.getTracks().forEach((tr) => tr.stop());
      rec = null;
      if (!cancelled && chunks.length) {
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        draft.audio = { src: await fileToDataURL(blob), duration: (Date.now() - started) / 1000 };
      }
      if (!cancelled) draw();
    };
    rec = { stop: () => mr.stop(), cancel: () => { cancelled = true; mr.state !== 'inactive' && mr.stop(); } };
    mr.start();
    draw();
    const timer = setInterval(() => {
      const el = body.querySelector('.rec-time');
      if (el) el.textContent = fmtDur((Date.now() - started) / 1000);
      if (Date.now() - started > 5 * 60 * 1000) mr.stop();
    }, 250);
  }

  return sheet;
}
