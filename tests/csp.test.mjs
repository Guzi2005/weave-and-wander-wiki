import {museumImageSources} from '../lib/fu-museum-images.mjs';
import {nationalImageSources} from '../lib/ich-image-sources.mjs';
// GLB embedded texture URLs need both ImageBitmapLoader fetch and img fallback.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildServer } from '../server.mjs';

test('static CSP permits local GLB object URLs without widening script sources', async () => {
  const server = buildServer({});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/`);
    assert.equal(response.status, 200);
    const directives = Object.fromEntries(response.headers.get('content-security-policy')
      .split(';').map(part => part.trim().split(/\s+/)).map(([key, ...values]) => [key, values]));
    assert.deepEqual(directives['img-src'], ["'self'", 'data:', 'blob:',
      'https://www.lnkc.lt/eknygos/lt_kostiumas/Foto/',
      'https://www.lnkc.lt/eknygos/lt_kostiumas/Audiniai/',
      'https://www.lnkc.lt/eknygos/lt_kostiumas/Delmonai/',
      'https://ekgt.lt/media/image/etnografiniai-regionai/Tautinis-kostiumas/',
      'https://ekgt.lt/thumbs/image/naujienos/2025/DSC_0046.JPG',
      'https://artcol.ru/images/g01899/',
      'https://artcol.ru/components/com_jshopping/files/img_products/full_g01899a01.jpg',
      'https://artcol.ru/components/com_jshopping/files/img_products/full_g01899ar.jpg',
      'https://artcol.ru/components/com_jshopping/files/img_products/full_g01899b01.jpg',
      'https://artcol.ru/components/com_jshopping/files/img_products/full_g01899b02.jpg',
      'https://playingcarddecks.com/cdn/shop/products/0cd0790515859cd5f098317d73b52079_original_aab9ecd2-1b6c-42e4-956f-c696c1c74bc0.png',
      'https://www.knotplot.com/deco/t0/', 'https://ich.unesco.org/img/photo/thumb/', ...nationalImageSources, ...museumImageSources, 'https://img.dpm.org.cn/Uploads/Picture/dc/23125%5B1024%5D.jpg', 'https://img.dpm.org.cn/Uploads/Picture/dc/15892%5B1024%5D.jpg', 'https://chat-api.nmkk.lv/file/thumbnail/1312361/592827', 'https://www.limis.lt/api/media/image/190000006889891/190000007173278/false', 'https://www.limis.lt/api/media/image/190000006889891/190000007173280/false', 'https://cdn.shopify.com/s/files/1/0855/7127/3032/files/', 'https://www.limis.lt/api/media/image/336816294/1222051712/false', 'https://www.limis.lt/api/media/image/336816294/1222051725/false', 'https://www.limis.lt/api/media/image/1315702683/1317833469/false', 'https://www.limis.lt/api/media/image/1315702683/1317833491/false']);
    assert.deepEqual(directives['connect-src'], ["'self'", 'blob:']);
    assert.deepEqual(directives['script-src'], ["'self'"]);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
