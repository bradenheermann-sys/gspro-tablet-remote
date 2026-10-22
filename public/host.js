const network = document.getElementById('network');
function selectAddress() {
 const url = network.value;
 document.getElementById('qr').src = '/host-qr?url=' + encodeURIComponent(url);
 const link = document.getElementById('address'); link.textContent = url; link.href = url;
}
async function init() {
 try {
  const response = await fetch('/api/host'); const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  document.getElementById('host-code').textContent = data.pin;
  if (!data.addresses.length) throw new Error('No LAN address found. Connect this PC to your home network and refresh.');
  for (const address of data.addresses) { const option = document.createElement('option'); option.value = address.url; option.textContent = address.name + ' · ' + address.url; network.append(option); }
  const preferred = data.addresses.find(a => !/virtual|vpn|vethernet|vmware|bluetooth|loopback/i.test(a.name));
  if (preferred) network.value = preferred.url;
  selectAddress();
 } catch (e) { document.getElementById('host-error').textContent = e.message; document.getElementById('qr').hidden = true; }
}
network.onchange = selectAddress;
document.getElementById('qr').onerror = () => { document.getElementById('host-error').textContent = 'QR unavailable. Open the address above manually, or install dependencies and restart the controller.'; };
init();
