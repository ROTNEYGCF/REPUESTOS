const fs = require('fs');
const path = require('path');
const http = require('http');

const filePath = 'd:/ANTIGRAVITY/moto-inventario/samples/base_inventario_motorepuestos.xlsx';
const fileName = path.basename(filePath);
const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);

const postData = Buffer.concat([
  Buffer.from('--' + boundary + '\r\n'),
  Buffer.from('Content-Disposition: form-data; name="excel"; filename="' + fileName + '"\r\n'),
  Buffer.from('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\r\n\r\n'),
  fs.readFileSync(filePath),
  Buffer.from('\r\n--' + boundary + '--\r\n')
]);

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/import/excel',
  method: 'POST',
  headers: {
    'Content-Type': 'multipart/form-data; boundary=' + boundary,
    'Content-Length': postData.length
  }
}, (res) => {
  let data = '';
  res.on('data', d => data += d);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Body:', data);
    process.exit(res.statusCode === 200 ? 0 : 1);
  });
});

req.on('error', e => {
  console.error(e);
  process.exit(1);
});

req.write(postData);
req.end();
