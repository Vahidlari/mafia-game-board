// QR codes made on the laptop with the npm `qrcode` package: text for the terminal, SVG for the public view.
// The string renderers call back synchronously, so these return plain strings.
import QRCode from 'qrcode';

const render = (url: string, options: QRCode.QRCodeToStringOptions): string => {
  let result: string | null = null;
  let failure: unknown = null;
  QRCode.toString(url, options, (err, text) => {
    if (err) failure = err;
    else result = text;
  });
  if (failure) throw failure;
  if (result === null) throw new Error('qrcode did not render synchronously');
  return result;
};

export function qrTerminal(url: string): string {
  return render(url, { type: 'terminal', small: true, errorCorrectionLevel: 'M' });
}

export function qrSvg(url: string): string {
  return render(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
}
