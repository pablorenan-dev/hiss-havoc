// Abre o jogo num Chromium sem tela (WebGL por software, SwiftShader) pra testes automáticos e fotos.
// No PC com Chrome instalado: CHROME=/caminho/do/chrome node tools/remake/shot.mjs ...
import { chromium as pw } from 'playwright-core';

export async function launch() {
  let exe = process.env.CHROME, args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--no-sandbox'];
  if (!exe) {
    const sp = (await import('@sparticuz/chromium')).default;
    exe = await sp.executablePath();
    args = [...sp.args, '--autoplay-policy=no-user-gesture-required'];
  }
  return pw.launch({ executablePath: exe, args, headless: true });
}
