import HttpClient from './httpClient';

class PersediaanHasilPotongService {
  static API_BONING = '/api/rph/persediaan/boning';
  static API_SAPI = '/api/rph/persediaan/sapi';
  static API_KARKAS = '/api/rph/persediaan/karkas';
  static API_KULIT = '/api/rph/persediaan/kulit';
  // P3.1 — opname ternak (sapi hidup) memakai endpoint pemeliharaan sapi.
  static API_TERNAK = '/api/rph/pemeliharaansapi';

  static getEndpoint(type) {
    const endpoints = {
      boning: this.API_BONING,
      sapi: this.API_SAPI,
      karkas: this.API_KARKAS,
      kulit: this.API_KULIT,
      ternak: this.API_TERNAK,
      // P3.2 — opname ekor per kandang memakai endpoint pemeliharaan sapi.
      ternak_kandang: this.API_TERNAK,
    };

    return endpoints[type];
  }

  /** P3.2 — base path opname; kandang memakai sub-path /opname/kandang. */
  static getOpnameBase(type) {
    const endpoint = this.getEndpoint(type);
    return type === 'ternak_kandang' ? `${endpoint}/opname/kandang` : `${endpoint}/opname`;
  }

  static async getData(type, params = {}) {
    const endpoint = this.getEndpoint(type);
    if (!endpoint) return { success: false, data: null, message: 'Invalid type' };

    try {
      const response = await HttpClient.get(`${endpoint}/data`, {
        params: { ...params, _t: Date.now() },
        cache: false,
      });
      return {
        success: true,
        data: response.data || [],
        recordsTotal: response.recordsTotal || 0,
        recordsFiltered: response.recordsFiltered || 0,
        summary: response.summary || null,
        draw: response.draw || 1,
        message: 'Success',
      };
    } catch (error) {
      console.error(`PersediaanHasilPotongService.getData(${type}) error:`, error);
      return {
        success: false,
        data: null,
        recordsTotal: 0,
        recordsFiltered: 0,
        summary: null,
        draw: 1,
        message: error?.data?.message || error?.message || 'Failed to fetch data',
      };
    }
  }

  static async show(type, payload) {
    const endpoint = this.getEndpoint(type);
    if (!endpoint) return { success: false, data: null, message: 'Invalid type' };

    try {
      const body = typeof payload === 'object' && payload !== null
        ? payload
        : { pid: payload };
      const response = await HttpClient.post(`${endpoint}/show`, body);
      return { success: true, data: response.data, message: 'Success' };
    } catch (error) {
      console.error(`PersediaanHasilPotongService.show(${type}) error:`, error);
      return {
        success: false,
        data: null,
        message: error?.data?.message || error?.message || 'Failed to fetch detail',
      };
    }
  }

  static async update(type, payload) {
    const endpoint = this.getEndpoint(type);
    if (!endpoint) return { success: false, data: null, message: 'Invalid type' };

    try {
      const response = await HttpClient.post(`${endpoint}/update`, payload);
      return { success: true, data: response.data, message: response.message || 'Updated successfully' };
    } catch (error) {
      console.error(`PersediaanHasilPotongService.update(${type}) error:`, error);
      let errorMessage = 'Failed to update data';
      if (error?.data?.data) {
        const validationErrors = error.data.data;
        const messages = Object.values(validationErrors).flat();
        errorMessage = messages.join(', ');
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      return { success: false, data: null, message: errorMessage };
    }
  }

  static async opname(type, payload) {
    const endpoint = this.getEndpoint(type);
    if (!endpoint) return { success: false, data: null, message: 'Invalid type' };

    try {
      const response = await HttpClient.post(`${endpoint}/opname`, payload);
      return { success: true, data: response.data, message: response.message || 'Opname berhasil disimpan' };
    } catch (error) {
      console.error(`PersediaanHasilPotongService.opname(${type}) error:`, error);
      let errorMessage = 'Gagal menyimpan opname';
      if (error?.data?.data) {
        const validationErrors = error.data.data;
        const messages = Object.values(validationErrors).flat();
        errorMessage = messages.join(', ');
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      return { success: false, data: null, message: errorMessage };
    }
  }

  static async opnameHistory(type, params = {}) {
    const endpoint = this.getEndpoint(type);
    if (!endpoint) return { success: false, data: null, message: 'Invalid type' };

    try {
      const response = await HttpClient.get(`${this.getOpnameBase(type)}/data`, { params, cache: false });
      return {
        success: true,
        data: response?.data?.data || [],
        pagination: response?.data?.pagination || { current_page: 1, last_page: 1, total: 0 },
        message: 'ok',
      };
    } catch (error) {
      console.error(`PersediaanHasilPotongService.opnameHistory(${type}) error:`, error);
      return {
        success: false,
        data: [],
        pagination: { current_page: 1, last_page: 1, total: 0 },
        message: error?.data?.message || error?.message || 'Gagal memuat riwayat opname',
      };
    }
  }

  /**
   * P2-3 — daftar baris potong karkas per item (tab Karkas & opname).
   */
  static async karkasOpnameItems(params = {}) {
    try {
      const response = await HttpClient.get(`${this.API_KARKAS}/opname/items`, { params, cache: false });
      return {
        success: true,
        data: response?.data || [],
        recordsTotal: response?.recordsTotal || 0,
        recordsFiltered: response?.recordsFiltered || 0,
      };
    } catch (error) {
      return {
        success: false,
        data: [],
        recordsTotal: 0,
        recordsFiltered: 0,
        message: error?.data?.message || error?.message || 'Gagal memuat baris karkas',
      };
    }
  }

  /** Ringkasan sesi opname per tipe (badge tab). */
  static async opnameSummary(type, params = {}) {
    const endpoint = this.getEndpoint(type);
    if (!endpoint) return { success: false, data: {} };

    try {
      const response = await HttpClient.get(`${this.getOpnameBase(type)}/summary`, { params, cache: false });
      return { success: true, data: response?.data || {} };
    } catch (error) {
      return {
        success: false,
        data: {},
        message: error?.data?.message || error?.message || 'Gagal memuat ringkasan opname',
      };
    }
  }

  static async opnameVerify(type, payload) {
    return this.postOpnameAction(type, 'verify', payload);
  }

  static async opnameApprove(type, payload) {
    return this.postOpnameAction(type, 'approve', payload);
  }

  static async opnameCancel(type, payload) {
    return this.postOpnameAction(type, 'cancel', payload);
  }

  static async postOpnameAction(type, action, payload) {
    const endpoint = this.getEndpoint(type);
    if (!endpoint) return { success: false, data: null, message: 'Invalid type' };

    try {
      const response = await HttpClient.post(`${this.getOpnameBase(type)}/${action}`, payload, {
        headers: { 'X-Idempotency-Key': `opname-${type}-${action}-${Date.now()}` },
      });
      return { success: true, data: response?.data, message: response?.message || 'Berhasil' };
    } catch (error) {
      console.error(`PersediaanHasilPotongService.postOpnameAction(${type}, ${action}) error:`, error);
      return {
        success: false,
        data: null,
        message: error?.data?.message || error?.response?.data?.message || error?.message || 'Aksi gagal diproses',
      };
    }
  }

  static async updateKulit(payload) {
    try {
      const response = await HttpClient.post(`${this.API_KULIT}/update`, payload);
      return { success: true, data: response.data, message: response.message || 'Updated successfully' };
    } catch (error) {
      console.error('PersediaanHasilPotongService.updateKulit error:', error);
      let errorMessage = 'Failed to update kulit data';
      if (error?.data?.data) {
        const validationErrors = error.data.data;
        const messages = Object.values(validationErrors).flat();
        errorMessage = messages.join(', ');
      } else if (error?.data?.message) {
        errorMessage = error.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      return { success: false, data: null, message: errorMessage };
    }
  }

  static async delete(type, pid) {
    const endpoint = this.getEndpoint(type);
    if (!endpoint) return { success: false, data: null, message: 'Invalid type' };

    try {
      const response = await HttpClient.post(`${endpoint}/delete`, { pid });
      return { success: true, data: response.data, message: response.message || 'Deleted successfully' };
    } catch (error) {
      console.error(`PersediaanHasilPotongService.delete(${type}) error:`, error);
      return {
        success: false,
        data: null,
        message: error?.data?.message || error?.message || 'Failed to delete data',
      };
    }
  }

  static async getBoningItems() {
    try {
      const response = await HttpClient.get('/api/master/itemboning/data', { cache: true });
      return { success: true, data: response.data || [], message: 'Success' };
    } catch (error) {
      console.error('PersediaanHasilPotongService.getBoningItems error:', error);
      return { success: false, data: [], message: error?.data?.message || error?.message || 'Failed to fetch boning items' };
    }
  }

  static async getKarkasItems() {
    try {
      const response = await HttpClient.get('/api/master/karkas/data', { cache: true });
      return { success: true, data: response.data || [], message: 'Success' };
    } catch (error) {
      console.error('PersediaanHasilPotongService.getKarkasItems error:', error);
      return { success: false, data: [], message: error?.data?.message || error?.message || 'Failed to fetch karkas items' };
    }
  }
}

export default PersediaanHasilPotongService;
