/* ---------- On-device storage for the web build (GitHub Pages) ----------
   Outside Claude there is no artifact database, so the web copy of Neuron keeps everything in
   this browser's localStorage under one key. It offers the small part of the artifact db API the
   page uses: db.collection(name).onSnapshot / .doc(id).set / .delete, and db.doc('col/id').
   Nothing leaves the device. */
window.NEURON_WEB = true;
function neuronLocalDB() {
  const KEY = 'neuron-local-db';
  const subs = {};
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
  const store = load();
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { console.warn('Neuron: could not save on this device', e); } };
  const snap = col => ({ docs: Object.entries(store[col] || {}).map(([id, v]) => ({ id, data: () => JSON.parse(JSON.stringify(v)) })) });
  const emit = col => setTimeout(() => (subs[col] || []).forEach(fn => { try { fn(snap(col)); } catch (e) { console.error(e); } }), 0);
  const doc = (col, id) => ({
    id,
    async set(data) { (store[col] = store[col] || {})[id] = JSON.parse(JSON.stringify(data)); persist(); emit(col); },
    async delete() { if (store[col]) { delete store[col][id]; persist(); emit(col); } },
    async get() { const v = (store[col] || {})[id]; return { id, exists: v !== undefined, data: () => v }; },
  });
  const collection = col => ({
    doc: id => doc(col, id),
    onSnapshot(fn) { (subs[col] = subs[col] || []).push(fn); setTimeout(() => fn(snap(col)), 0);
      return () => { subs[col] = (subs[col] || []).filter(f => f !== fn); }; },
  });
  return { local: true, collection, doc: p => { const i = p.lastIndexOf('/'); return doc(p.slice(0, i), p.slice(i + 1)); } };
}
