const NGROK_BASE_URL = 'https://ml-model-plant-disease-detection-for.onrender.com';

async function sendImage(uri) {
  if (!uri) throw new Error('No image URI provided');
  const base = NGROK_BASE_URL && NGROK_BASE_URL.trim();
  if (!base || !base.startsWith('https://')) {
    throw new Error('Please set NGROK_BASE_URL to your https ngrok URL');
  }

  // Build multipart/form-data
  const formData = new FormData();
  const filename = uri.split('/').pop() || 'photo.jpg';
  const ext = filename.includes('.') ? filename.split('.').pop() : 'jpg';
  const mime = ext.toLowerCase() === 'png' ? 'image/png' : 'image/jpeg';

  formData.append('file', {
    uri,
    name: filename,
    type: mime,
  });

  const resp = await fetch(`${base}/predict`, {
    method: 'POST',
    body: formData,
    // Do NOT set Content-Type header; fetch will set the correct multipart boundary
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Server error ${resp.status}: ${text}`);
  }

  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  return data; // { predicted_class, confidence }
}

export default {
  NGROK_BASE_URL,
  sendImage,
};