import httpClient from '../services/httpClient';
import resepKonsentratService from '../services/resepKonsentratService';
import pembelianKonsentratService from '../services/pembelianKonsentratService';

jest.mock('../services/httpClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));

const nestedResponse = {
  status: 'ok',
  data: {
    data: [{ id: 1, kode_sesi: 'OPK-1', selisih: '-2.000' }],
    pagination: { current_page: 1, last_page: 1, total: 1 },
  },
  message: 'ok',
};

describe.each([
  ['resepKonsentratService (HO)', resepKonsentratService],
  ['pembelianKonsentratService (RPH)', pembelianKonsentratService],
])('%s opnameHistory', (_label, service) => {
  test('membuka bungkus { data, pagination } menjadi array + pagination', async () => {
    httpClient.get.mockResolvedValue(nestedResponse);

    const result = await service.opnameHistory({ page: 1, per_page: 15 });

    expect(result.success).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].kode_sesi).toBe('OPK-1');
    expect(result.pagination.total).toBe(1);
  });

  test('tetap mengembalikan array kosong saat request gagal', async () => {
    httpClient.get.mockRejectedValue(new Error('network down'));

    const result = await service.opnameHistory({});

    expect(result.success).toBe(false);
    expect(result.data).toEqual([]);
  });
});
