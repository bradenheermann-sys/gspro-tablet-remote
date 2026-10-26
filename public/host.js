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
  for (const app of data.software) {
   const label = document.createElement('label'); label.textContent = app.label;
   const input = document.createElement('input'); input.name = app.id; input.value = app.path;
   input.placeholder = 'Full path to .exe or .lnk'; input.autocomplete = 'off';
   label.append(input); document.getElementById('software-paths').append(label);
  }
  if (!data.addresses.length) throw new Error('No LAN address found. Connect this PC to your home network and refresh.');
  for (const address of data.addresses) { const option = document.createElement('option'); option.value = address.url; option.textContent = address.name + ' · ' + address.url; network.append(option); }
  const preferred = data.addresses.find(a => !/virtual|vpn|vethernet|vmware|bluetooth|loopback/i.test(a.name));
  if (preferred) network.value = preferred.url;
  selectAddress();
 } catch (e) { document.getElementById('host-error').textContent = e.message; document.getElementById('qr').hidden = true; }
}
network.onchange = selectAddress;
document.getElementById('software-path-form').onsubmit = async event => {
 event.preventDefault();
 const button = event.target.querySelector('button'); button.disabled = true;
 try {
  const paths = Object.fromEntries([...document.querySelectorAll('#software-paths input')].map(input => [input.name, input.value.trim().replace(/^"(.*)"$/, '$1')]));
  const response = await fetch('/api/host/software', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paths }) });
  const result = await response.json(); if (!response.ok) throw new Error(result.error);
  document.getElementById('software-message').textContent = 'Launch buttons saved. Refresh BayTap on the tablet.';
 } catch (e) { document.getElementById('software-message').textContent = e.message; }
 finally { button.disabled = false; }
};
document.getElementById('qr').onerror = () => { document.getElementById('host-error').textContent = 'QR unavailable. Open the address above manually, or install dependencies and restart the controller.'; };
init();
