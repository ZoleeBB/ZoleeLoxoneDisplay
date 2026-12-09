const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const [page, name] = process.argv.slice(2);
const script = fs.readFileSync(page, 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const blob = new Blob([fs.readFileSync(name)]);
const elements = {};
const context = {TextDecoder, Blob, DataView, fetch: () => new Promise(() => {}),
  document: {getElementById: id => (elements[id] ??= {})}};
vm.runInNewContext(script, context);
(async () => {
  const device = {sku:'31416', silicon:'rev1'};
  const asset = {
    name:'ZoleeLoxoneDisplay-31416-rev1.zld', size:blob.size, state:'uploaded', digest:'sha256:' + '0'.repeat(64),
    browser_download_url:'https://zolee.hu/firmware/loxone-display/releases/v1.10.0/ZoleeLoxoneDisplay-31416-rev1.zld'
  };
  const manifest = {tag_name:'v1.10.0', draft:false, prerelease:false, assets:[asset]};
  assert.equal(context.selectRelease(manifest, device).url, asset.browser_download_url);
  assert.throws(() => context.selectRelease({...manifest, prerelease:true}, device));
  assert.throws(() => context.selectRelease({...manifest, tag_name: 'v1.10.0\n'}, device));
  assert.throws(() => context.selectRelease({...manifest, assets:[asset,asset]}, device));
  assert.throws(() => context.selectRelease({...manifest, assets:[{...asset,browser_download_url:'https://zolee.hu.evil.invalid/a'}]},device));
  assert.throws(() => context.selectRelease({...manifest, assets:[{...asset,digest:'wrong'}]},device));
  assert.throws(() => context.selectRelease(manifest, {...device,silicon:'rev3'}));
  assert.equal(context.compareVersion('v1.10.0','v1.9.9'),1);
  assert.equal(context.compareVersion('v1.9.9','v1.10.0'),-1);
  assert.equal(context.compareVersion('v1.9.9','v1.9.9'),0);
  assert.equal(context.compareVersion('v1.9.9','v1.10.0-dev'),null);
  const pack = await context.openPack(blob, device);
  assert.equal(pack.files.length, 1);
  assert.equal(pack.files[0].name, 'icons/a.png');
  assert.equal(await pack.files[0].blob.text(), 'A');
  assert.equal(new Uint8Array(await pack.firmware.arrayBuffer())[0], 0xe9);
  await assert.rejects(context.openPack(blob.slice(0,blob.size-1), device));
  await assert.rejects(context.openPack(blob, {...device, silicon:'rev3'}));
})().catch(error => {console.error(error); process.exitCode=1;});
