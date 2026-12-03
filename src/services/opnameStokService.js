/**
 * Opname Stok Service
 * Service layer untuk opname stok (feedmil & OVK)
 */

import HttpClient from './httpClient';
import { API_ENDPOINTS } from '../config/api';

/**
 * Header idempotency untuk mencegah double-submit (klik ganda / refresh)
 * menciptakan dua dokumen opname dan dua kali potong stok.
 */
const buildIdempotencyHeader = () => ({
  'X-Idempotency-Key': `opname-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
});

class OpnameStokService {
  /**
   * Get daftar opname feedmil
   */
  static async getFeedmilData(params = {}, options = {}) {
    try {
      const response = await HttpClient.get(API_ENDPOINTS.HO.OPNAME_FEEDMIL.DATA, { params, ...options });
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Buat opname feedmil baru
   */
  static async storeFeedmil(data, options = {}) {
    try {
      const response = await HttpClient.post(API_ENDPOINTS.HO.OPNAME_FEEDMIL.STORE, data, {
        ...options,
        // Header dari pemanggil menang agar key tetap sama untuk retry submit.
        headers: { ...buildIdempotencyHeader(), ...(options.headers || {}) },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Hapus opname feedmil
   */
  static async deleteFeedmil(data, options = {}) {
    try {
      const response = await HttpClient.post(API_ENDPOINTS.HO.OPNAME_FEEDMIL.DELETE, data, options);
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get daftar opname OVK
   */
  static async getOvkData(params = {}, options = {}) {
    try {
      const response = await HttpClient.get(API_ENDPOINTS.HO.OPNAME_OVK.DATA, { params, ...options });
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Buat opname OVK baru
   */
  static async storeOvk(data, options = {}) {
    try {
      const response = await HttpClient.post(API_ENDPOINTS.HO.OPNAME_OVK.STORE, data, {
        ...options,
        // Header dari pemanggil menang agar key tetap sama untuk retry submit.
        headers: { ...buildIdempotencyHeader(), ...(options.headers || {}) },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Hapus opname OVK
   */
  static async deleteOvk(data, options = {}) {
    try {
      const response = await HttpClient.post(API_ENDPOINTS.HO.OPNAME_OVK.DELETE, data, options);
      return response;
    } catch (error) {
      throw error;
    }
  }
  /**
   * Verifikasi sesi opname feedmil (pemeriksa).
   */
  static async verifyFeedmil(data, options = {}) {
    return HttpClient.post(API_ENDPOINTS.HO.OPNAME_FEEDMIL.VERIFY, data, {
      ...options,
      headers: { ...buildIdempotencyHeader(), ...(options.headers || {}) },
    });
  }

  /**
   * Setujui sesi opname feedmil — stok & jurnal baru berubah di langkah ini.
   */
  static async approveFeedmil(data, options = {}) {
    return HttpClient.post(API_ENDPOINTS.HO.OPNAME_FEEDMIL.APPROVE, data, {
      ...options,
      headers: { ...buildIdempotencyHeader(), ...(options.headers || {}) },
    });
  }

  /**
   * Verifikasi sesi opname OVK (pemeriksa).
   */
  static async verifyOvk(data, options = {}) {
    return HttpClient.post(API_ENDPOINTS.HO.OPNAME_OVK.VERIFY, data, {
      ...options,
      headers: { ...buildIdempotencyHeader(), ...(options.headers || {}) },
    });
  }

  /**
   * Setujui sesi opname OVK — stok & jurnal baru berubah di langkah ini.
   */
  static async approveOvk(data, options = {}) {
    return HttpClient.post(API_ENDPOINTS.HO.OPNAME_OVK.APPROVE, data, {
      ...options,
      headers: { ...buildIdempotencyHeader(), ...(options.headers || {}) },
    });
  }

  /**
   * Batalkan opname feedmil — stok & jurnal dibalik di backend.
   */
  static async cancelFeedmil(data, options = {}) {
    try {
      const response = await HttpClient.post(API_ENDPOINTS.HO.OPNAME_FEEDMIL.CANCEL, data, {
        ...options,
        headers: { ...(options.headers || {}), ...buildIdempotencyHeader() },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Batalkan opname OVK — stok & jurnal dibalik di backend.
   */
  static async cancelOvk(data, options = {}) {
    try {
      const response = await HttpClient.post(API_ENDPOINTS.HO.OPNAME_OVK.CANCEL, data, {
        ...options,
        headers: { ...(options.headers || {}), ...buildIdempotencyHeader() },
      });
      return response;
    } catch (error) {
      throw error;
    }
  }
}

export default OpnameStokService;
