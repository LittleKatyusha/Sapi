import httpClient from './httpClient';

const API_BASE = '/api/rph/pembelian-konsentrat';

const postOpnameAction = async (action, payload) => {
  const labels = { verify: 'verifikasi', approve: 'persetujuan', cancel: 'pembatalan' };

  try {
    const response = await httpClient.post(`${API_BASE}/opname/${action}`, payload, {
      headers: { 'X-Idempotency-Key': `opname-konsentrat-rph-${action}-${Date.now()}` },
    });
    return {
      success: true,
      data: response?.data,
      message: response?.message || `Opname ${labels[action]} berhasil`,
    };
  } catch (error) {
    return {
      success: false,
      message: error?.data?.message || error?.message || `Gagal memproses ${labels[action]} opname`,
    };
  }
};

const pembelianKonsentratService = {
  downloadDocument: async (pid, type = 'purchase') => {
    if (typeof pid !== 'string' || !pid.trim()) throw new Error('PID tidak ditemukan');
    if (!['purchase', 'stock'].includes(type)) throw new Error('Jenis dokumen tidak valid');
    const blob = await httpClient.get(`${API_BASE}/document`, { params: { pid, type }, responseType: 'blob', cache: false });
    if (!(blob instanceof Blob) || !blob.size || await blob.slice(0, 5).text() !== '%PDF-') {
      throw new Error('Respons server bukan dokumen PDF yang valid');
    }
    return blob;
  },

  getData: async (params = {}) => {
    try {
      const response = await httpClient.get(`${API_BASE}/data`, { params, cache: false });
      return { success: true, data: response };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal mengambil data pembelian konsentrat',
      };
    }
  },

  getStok: async (params = {}) => {
    try {
      const response = await httpClient.get(`${API_BASE}/stok`, { params, cache: false });
      return { success: true, data: response };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal mengambil stok konsentrat RPH',
        data: { data: [] },
      };
    }
  },

  getResepTersedia: async (params = {}) => {
    try {
      const response = await httpClient.get(`${API_BASE}/resep-tersedia`, { params, cache: false });
      return { success: true, data: response?.data || [] };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal mengambil resep tersedia',
        data: [],
      };
    }
  },

  store: async (data) => {
    try {
      const response = await httpClient.post(`${API_BASE}/store`, data);
      return {
        success: true,
        data: response?.data,
        message: response?.message || 'Pembelian konsentrat berhasil',
      };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal menyimpan pembelian konsentrat',
      };
    }
  },

  show: async (pid) => {
    try {
      const response = await httpClient.post(`${API_BASE}/show`, { pid });
      return { success: true, data: response?.data };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal mengambil detail pembelian konsentrat',
      };
    }
  },

  cancel: async (pid, alasan) => {
    try {
      const response = await httpClient.post(`${API_BASE}/cancel`, { pid, alasan });
      return {
        success: true,
        data: response?.data,
        message: response?.message || 'Pembelian konsentrat dibatalkan',
      };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal membatalkan pembelian konsentrat',
      };
    }
  },

  storePayment: async (data) => {
    try {
      let payload = data;
      if (data && !(data instanceof FormData) && data.file instanceof File) {
        payload = new FormData();
        Object.keys(data).forEach((key) => {
          if (data[key] !== null && data[key] !== undefined) {
            payload.append(key, data[key]);
          }
        });
      }
      const response = await httpClient.post(`${API_BASE}/bayar`, payload);
      return {
        success: true,
        data: response?.data,
        message: response?.message || 'Pembayaran berhasil dicatat',
      };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal mencatat pembayaran',
      };
    }
  },

  getPaymentHistory: async (pid) => {
    try {
      const response = await httpClient.post(`${API_BASE}/payment-history`, { pid });
      return { success: true, data: response?.data };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal mengambil riwayat pembayaran',
      };
    }
  },

  getCardData: async (params = {}) => {
    try {
      const response = await httpClient.get(`${API_BASE}/card`, { params, cache: false });
      return { success: true, data: response?.data ?? response };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal mengambil card data',
      };
    }
  },

  // P2-2 — opname konsentrat RPH (per batch): hitung fisik → verifikasi → setujui.
  opname: async (data) => {
    try {
      const response = await httpClient.post(`${API_BASE}/opname`, data);
      return {
        success: true,
        data: response?.data,
        message: response?.message || 'Sesi opname konsentrat dibuat',
      };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal membuat sesi opname konsentrat',
      };
    }
  },

  opnameHistory: async (params = {}) => {
    try {
      const response = await httpClient.get(`${API_BASE}/opname/data`, { params, cache: false });
      return {
        success: true,
        data: response?.data?.data || [],
        pagination: response?.data?.pagination || { current_page: 1, last_page: 1, total: 0 },
      };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal memuat riwayat opname konsentrat',
        data: [],
        pagination: { current_page: 1, last_page: 1, total: 0 },
      };
    }
  },

  opnameVerify: async (payload) => postOpnameAction('verify', payload),
  opnameApprove: async (payload) => postOpnameAction('approve', payload),
  opnameCancel: async (payload) => postOpnameAction('cancel', payload),

  /** Ringkasan sesi opname RPH (badge). */
  opnameSummary: async (params = {}) => {
    try {
      const response = await httpClient.get(`${API_BASE}/opname/summary`, { params, cache: false });
      return { success: true, data: response?.data || {} };
    } catch (error) {
      return {
        success: false,
        data: {},
        message: error?.data?.message || error?.message || 'Gagal memuat ringkasan opname',
      };
    }
  },
};

export default pembelianKonsentratService;
