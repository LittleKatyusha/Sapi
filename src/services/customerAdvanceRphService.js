import HttpClient from './httpClient';

const BASE_URL = '/api/rph/payment/customer-advances';

const CustomerAdvanceRphService = {
  async list(params = {}) {
    const response = await HttpClient.get(BASE_URL, { params });
    return {
      success: true,
      data: Array.isArray(response?.data) ? response.data : [],
      message: response?.message || 'Data uang muka pelanggan berhasil dimuat',
    };
  },

  async receive(payload) {
    const response = await HttpClient.post(BASE_URL, payload);
    return {
      success: true,
      data: response?.data,
      message: response?.message || 'Uang muka pelanggan berhasil dicatat',
    };
  },

  async allocate(id, payload) {
    const response = await HttpClient.post(`${BASE_URL}/${id}/allocate`, payload);
    return {
      success: true,
      data: response?.data,
      message: response?.message || 'Uang muka pelanggan berhasil dialokasikan',
    };
  },
};

export default CustomerAdvanceRphService;
