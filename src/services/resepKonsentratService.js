import httpClient from './httpClient';

const API_BASE = '/api/ho/resep-konsentrat';

const postOpnameAction = async (action, payload) => {
  const labels = { verify: 'verifikasi', approve: 'persetujuan', cancel: 'pembatalan' };

  try {
    const response = await httpClient.post(`${API_BASE}/opname/${action}`, payload, {
      headers: { 'X-Idempotency-Key': `opname-konsentrat-ho-${action}-${Date.now()}` },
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

const resepKonsentratService = {
  getData: async (params = {}) => {
    try {
      const response = await httpClient.get(`${API_BASE}/data`, { params, cache: false });
      return { success: true, data: response };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal mengambil data resep konsentrat',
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
        message: error?.data?.message || error?.message || 'Gagal mengambil detail resep konsentrat',
      };
    }
  },

  store: async (data) => {
    try {
      const response = await httpClient.post(`${API_BASE}/store`, data);
      return {
        success: true,
        data: response?.data,
        message: response?.message || 'Resep konsentrat berhasil disimpan',
      };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal menyimpan resep konsentrat',
      };
    }
  },

  cancel: async (pid, alasan) => {
    try {
      const response = await httpClient.post(`${API_BASE}/cancel`, { pid, alasan });
      return {
        success: true,
        data: response?.data,
        message: response?.message || 'Resep konsentrat dibatalkan',
      };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal membatalkan resep konsentrat',
      };
    }
  },

  getStokBahanBaku: async (idOffice) => {
    try {
      const response = await httpClient.get(`${API_BASE}/stok-bahan-baku`, {
        params: { id_office: idOffice },
        cache: false,
      });
      return { success: true, data: response?.data || [] };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal mengambil stok bahan baku',
        data: [],
      };
    }
  },

  // P2-2 — opname konsentrat HO (per resep): hitung fisik → verifikasi → setujui.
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

  /** Ringkasan sesi opname HO (badge tab). */
  opnameSummary: async () => {
    try {
      const response = await httpClient.get(`${API_BASE}/opname/summary`, { cache: false });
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

export default resepKonsentratService;
