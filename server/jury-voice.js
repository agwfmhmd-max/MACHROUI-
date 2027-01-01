'use strict';
const gateway = require('./gateway');
const voices = {
  finance: 'alloy',
  bank: 'echo',
  investor: 'onyx',
  marketing: 'nova',
  insurance: 'shimmer',
  student: 'fable',
};
const types = new Map([
  ['audio/webm', (b) => b.readUInt32BE(0) === 0x1a45dfa3],
  ['audio/mp4', (b) => b.toString('ascii', 4, 8) === 'ftyp'],
  ['audio/mpeg', (b) => b.toString('ascii', 0, 3) === 'ID3' || (b[0] === 255 && (b[1] & 224) === 224)],
  ['audio/wav', (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WAVE'],
  ['audio/ogg', (b) => b.toString('ascii', 0, 4) === 'OggS'],
]);
function brief(body) {
  const { action, role, lang, text, mediaType, audio } = body;
  if (!['ar', 'fr'].includes(lang)) return null;
  if (action === 'speak') {
    if (
      typeof role !== 'string' ||
      !Object.hasOwn(voices, role) ||
      typeof text !== 'string' ||
      !text.trim() ||
      text.length > 1200 ||
      text.includes('\0')
    )
      return null;
    return { action, text: text.trim(), voice: voices[role] };
  }
  if (
    action !== 'transcribe' ||
    !types.has(mediaType) ||
    typeof audio !== 'string' ||
    audio.length < 44 ||
    audio.length > 4000000 ||
    audio.length % 4 !== 0 ||
    /[^a-zA-Z0-9+/=]/.test(audio)
  )
    return null;
  const bytes = Buffer.from(audio, 'base64');
  if (bytes.length < 32 || bytes.toString('base64') !== audio || !types.get(mediaType)(bytes)) return null;
  return { action, mediaType, audio, lang };
}
async function generate(input, policy) {
  const token = await gateway.token().catch(() => null);
  const speech = input.action === 'speak';
  const kind = speech ? 'speech' : 'transcription';
  const data = speech
    ? { text: input.text, voice: input.voice, outputFormat: 'mp3' }
    : {
        audio: input.audio,
        mediaType: input.mediaType,
        providerOptions: { openai: { language: input.lang } },
      };
  const { authorize, voiceModels } = require('./allowance');
  const model = voiceModels[input.action];
  await authorize(token, model, policy);
  const response = await fetch('https://ai-gateway.vercel.sh/v4/ai/' + kind + '-model', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(37000),
    cache: 'no-store',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      'ai-gateway-protocol-version': '0.0.1',
      ['ai-' + kind + '-model-specification-version']: '4',
      'ai-model-id': model,
    },
    body: JSON.stringify(data),
  });
  if (response.status===402)throw Object.assign(Error('gateway-402'),{code:402,review:await require('./allowance').paymentRequired(policy,model)});
  if (!response.ok) throw Error('gateway-' + response.status);
  const result = await response.json();
  if (speech) {
    if (
      typeof result.audio !== 'string' ||
      result.audio.length > 4000000 ||
      result.audio.length < 100 ||
      !types.get('audio/mpeg')(Buffer.from(result.audio.slice(0, 32), 'base64'))
    )
      throw Error('format');
    return { mediaType: 'audio/mpeg', audio: result.audio };
  }
  if (typeof result.text !== 'string' || !result.text.trim()) return { text: '' };
  return { text: result.text.trim() };
}
module.exports = { brief, generate };
