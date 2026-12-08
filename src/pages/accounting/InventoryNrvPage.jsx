import { useEffect, useMemo, useState } from 'react';
import accountingService from '../../services/accountingService';
import SearchableSelect from '../../components/shared/SearchableSelect';

const today = new Date().toISOString().slice(0, 10);
const money = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });

export default function InventoryNrvPage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [group, setGroup] = useState('feedmil');
  const [asOfDate, setAsOfDate] = useState(today);
  const [items, setItems] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [selected, setSelected] = useState('');
  const [inputs, setInputs] = useState({ selling_price: '', completion_cost: '0', selling_cost: '0', notes: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    accountingService.getSettings().then((response) => {
      const list = response?.data ?? [];
      setSettings(list);
      if (list.length) setSettingId(String(list[0].id));
    }).catch((exception) => setError(exception?.message || 'Gagal memuat entitas.'));
  }, []);

  const load = async () => {
    if (!settingId) return;
    setBusy(true);
    setError('');
    try {
      const params = { setting_id: Number(settingId), inventory_group: group };
      const [itemResponse, assessmentResponse] = await Promise.all([
        accountingService.getInventoryNrvItems(params),
        accountingService.getInventoryNrvAssessments({ setting_id: Number(settingId), as_of_date: asOfDate }),
      ]);
      setItems(itemResponse?.data ?? []);
      setAssessments(assessmentResponse?.data ?? []);
    } catch (exception) {
      setError(exception?.message || 'Gagal memuat data NRV.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { load(); // initial and filter refresh
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingId, group, asOfDate]);

  const selectedItem = items.find((item) => item.item_ref === selected);
  const nrvUnit = Math.max(0, Number(inputs.selling_price || 0) - Number(inputs.completion_cost || 0) - Number(inputs.selling_cost || 0));
  const writeDown = selectedItem ? Math.max(0, (Number(selectedItem.cost_value) / Number(selectedItem.quantity) - nrvUnit) * Number(selectedItem.quantity)) : 0;
  const settingOptions = useMemo(() => settings.map((setting) => ({ value: String(setting.id), label: `${setting.nama_perusahaan} (${setting.entitas})` })), [settings]);

  const save = async (event) => {
    event.preventDefault();
    if (!selectedItem || !inputs.notes.trim()) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await accountingService.saveInventoryNrvAssessment({
        setting_id: Number(settingId), inventory_group: group, as_of_date: asOfDate,
        item_ref: selectedItem.item_ref, selling_price: Number(inputs.selling_price),
        completion_cost: Number(inputs.completion_cost), selling_cost: Number(inputs.selling_cost), notes: inputs.notes,
      });
      setNotice('Draft penilaian NRV tersimpan. Tinjau bukti, lalu setujui untuk posting jurnal jika ada penurunan.');
      await load();
    } catch (exception) { setError(exception?.message || 'Gagal menyimpan penilaian.'); }
    finally { setBusy(false); }
  };

  const approve = async (id) => {
    setBusy(true); setError(''); setNotice('');
    try {
      await accountingService.approveInventoryNrvAssessment(id);
      setNotice('Penilaian disetujui. Jurnal penurunan diposting jika NRV lebih rendah dari biaya.');
      await load();
    } catch (exception) { setError(exception?.message || 'Gagal menyetujui penilaian.'); }
    finally { setBusy(false); }
  };

  return <main className="space-y-5 p-4 md:p-6">
    <header><h1 className="text-xl font-semibold">Penilaian NRV Persediaan</h1><p className="mt-1 text-sm text-slate-600">NRV = estimasi harga jual dikurangi biaya penyelesaian dan biaya penjualan. Persetujuan membuat jurnal hanya bila NRV di bawah biaya.</p></header>
    {error && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {notice && <div role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</div>}
    <section className="grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-4">
      <label className="text-sm">Entitas<SearchableSelect className="mt-1" options={settingOptions} value={settingId} onChange={setSettingId} isClearable={false} /></label>
      <label className="text-sm">Kelompok<select className="mt-1 w-full rounded border p-2" value={group} onChange={(event) => { setGroup(event.target.value); setSelected(''); }}><option value="feedmil">Feedmil (COA 1120)</option><option value="ovk">OVK (COA 1130)</option></select></label>
      <label className="text-sm">Tanggal penilaian<input className="mt-1 w-full rounded border p-2" type="date" max={today} value={asOfDate} onChange={(event) => setAsOfDate(event.target.value)} /></label>
      <label className="text-sm">Item<select className="mt-1 w-full rounded border p-2" value={selected} onChange={(event) => setSelected(event.target.value)}><option value="">Pilih item</option>{items.map((item) => <option key={item.item_ref} value={item.item_ref}>{item.item_name} | Qty {item.quantity}</option>)}</select></label>
    </section>
    {selectedItem && <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
      <div className="rounded-xl border bg-white p-4"><h2 className="font-semibold">Snapshot Biaya</h2><dl className="mt-3 grid grid-cols-2 gap-2 text-sm"><dt>Item</dt><dd>{selectedItem.item_name}</dd><dt>Kuantitas</dt><dd>{selectedItem.quantity}</dd><dt>Nilai biaya</dt><dd>Rp {money(selectedItem.cost_value)}</dd><dt>Biaya per unit</dt><dd>Rp {money(Number(selectedItem.cost_value) / Number(selectedItem.quantity))}</dd></dl></div>
      <form onSubmit={save} className="space-y-3 rounded-xl border bg-white p-4"><h2 className="font-semibold">Estimasi NRV</h2>
        {[['selling_price','Estimasi harga jual'],['completion_cost','Biaya penyelesaian'],['selling_cost','Biaya penjualan']].map(([key,label]) => <label key={key} className="block text-sm">{label}<input required min="0" step="0.01" type="number" className="mt-1 w-full rounded border p-2" value={inputs[key]} onChange={(event) => setInputs({ ...inputs, [key]: event.target.value })} /></label>)}
        <label className="block text-sm">Dasar penilaian / referensi bukti<textarea required maxLength={1000} className="mt-1 w-full rounded border p-2" rows={2} value={inputs.notes} onChange={(event) => setInputs({ ...inputs, notes: event.target.value })} /></label>
        <div className="rounded bg-slate-50 p-3 text-sm">NRV/unit: Rp {money(nrvUnit)} · Perkiraan write-down: Rp {money(writeDown)}</div>
        <button disabled={busy} className="rounded bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Simpan Draft</button>
      </form>
    </section>}
    <section className="overflow-x-auto rounded-xl border bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr>{['Tanggal','Kelompok','Item','Biaya','NRV','Penurunan','Status','Aksi'].map((heading) => <th key={heading} className="p-3">{heading}</th>)}</tr></thead><tbody>{assessments.map((row) => <tr key={row.id} className="border-t"><td className="p-3">{String(row.as_of_date).slice(0,10)}</td><td className="p-3">{row.inventory_group}</td><td className="p-3">{row.item_name}</td><td className="p-3">Rp {money(row.cost_value)}</td><td className="p-3">Rp {money(row.nrv_value)}</td><td className="p-3">Rp {money(row.required_write_down)}</td><td className="p-3">{row.status}</td><td className="p-3">{row.status === 'draft' && <button disabled={busy} onClick={() => approve(row.id)} className="rounded bg-emerald-600 px-3 py-1 text-white">Setujui & Posting</button>}</td></tr>)}</tbody></table></section>
  </main>;
}
