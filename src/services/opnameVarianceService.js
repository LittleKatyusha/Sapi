import httpClient from './httpClient';

const API_BASE = '/api/report/ho/opname-variance';

const buildParams = (filters = {}) => {
  const params = {};

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '' && value !== 'ALL') {
      params[key] = value;
    }
  });

  return params;
};

const emptyPagination = { current_page: 1, last_page: 1, total: 0 };

const opnameVarianceService = {
  getData: async (filters = {}) => {
    try {
      const response = await httpClient.get(API_BASE, { params: buildParams(filters), cache: false });
      const payload = response?.data || {};

      return {
        success: true,
        data: payload.data || [],
        summary: payload.summary || {},
        pagination: payload.pagination || emptyPagination,
      };
    } catch (error) {
      return {
        success: false,
        message: error?.data?.message || error?.message || 'Gagal memuat laporan variance opname',
        data: [],
        summary: {},
        pagination: emptyPagination,
      };
    }
  },

  downloadCsv: async (filters = {}) => {
    const blob = await httpClient.get(API_BASE, {
      params: { ...buildParams(filters), export: 'csv' },
      responseType: 'blob',
      cache: false,
    });

    if (!(blob instanceof Blob) || !blob.size) {
      throw new Error('Respons server bukan berkas CSV yang valid');
    }

    return blob;
  },
};

export default opnameVarianceService;
